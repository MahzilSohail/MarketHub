const prisma = require('../utils/prisma');
const { createError } = require('../middlewares/error.middleware');
const { addEmailJob } = require('../jobs/queue');

// ─── Create / Update Vendor Profile (Onboarding) ──────────────────────────────
async function upsertVendorProfile(req, res, next) {
  try {
    const { businessName, taxId, bankAccountInfo, description } = req.body;

    if (!businessName) throw createError('Business name is required', 400);

    const existing = await prisma.vendorProfile.findUnique({
      where: { userId: req.user.id },
    });

    const data = { businessName, taxId, bankAccountInfo, description };
    if (req.file) data.logo = `/uploads/${req.user.id}/${req.file.filename}`;

    let vendor;
    if (existing) {
      vendor = await prisma.vendorProfile.update({
        where: { userId: req.user.id },
        data,
      });
    } else {
      // Ensure user role is VENDOR
      await prisma.user.update({
        where: { id: req.user.id },
        data: { role: 'VENDOR' },
      });
      vendor = await prisma.vendorProfile.create({
        data: { ...data, userId: req.user.id },
      });
    }

    res.json({ vendor });
  } catch (err) {
    next(err);
  }
}

// ─── Get Own Vendor Profile ───────────────────────────────────────────────────
async function getMyVendorProfile(req, res, next) {
  try {
    const vendor = await prisma.vendorProfile.findUnique({
      where: { userId: req.user.id },
      include: {
        _count: { select: { products: true, orderItems: true } },
      },
    });
    if (!vendor) throw createError('Vendor profile not found', 404);
    res.json({ vendor });
  } catch (err) {
    next(err);
  }
}

// ─── Get Vendor Dashboard Stats ───────────────────────────────────────────────
async function getVendorStats(req, res, next) {
  try {
    const vendorId = req.user.vendorProfile?.id;
    if (!vendorId) throw createError('Vendor profile not found', 404);

    const [totalProducts, totalOrders, pendingPayouts, recentOrders] = await Promise.all([
      prisma.product.count({ where: { vendorId } }),
      prisma.orderItem.count({ where: { vendorId } }),
      prisma.payout.aggregate({
        where: { vendorId, status: { in: ['PENDING', 'SCHEDULED'] } },
        _sum: { amountInCents: true },
      }),
      prisma.orderItem.findMany({
        where: { vendorId },
        take: 5,
        orderBy: { order: { createdAt: 'desc' } },
        include: {
          order: { select: { id: true, status: true, createdAt: true, buyer: { select: { name: true } } } },
          product: { select: { name: true } },
        },
      }),
    ]);

    // Revenue: sum of items for delivered orders
    const revenueResult = await prisma.orderItem.aggregate({
      where: {
        vendorId,
        order: { status: 'DELIVERED' },
      },
      _sum: { subtotalInCents: true },
    });

    res.json({
      totalProducts,
      totalOrders,
      pendingPayoutAmount: pendingPayouts._sum.amountInCents || 0,
      totalRevenueCents: revenueResult._sum.subtotalInCents || 0,
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
}

// ─── Get Vendor Payouts ───────────────────────────────────────────────────────
async function getMyPayouts(req, res, next) {
  try {
    const vendorId = req.user.vendorProfile?.id;
    if (!vendorId) throw createError('Vendor profile not found', 404);

    const payouts = await prisma.payout.findMany({
      where: { vendorId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ payouts });
  } catch (err) {
    next(err);
  }
}

// ─── Get Vendor Orders (items for this vendor) ────────────────────────────────
async function getMyOrders(req, res, next) {
  try {
    const vendorId = req.user.vendorProfile?.id;
    if (!vendorId) throw createError('Vendor profile not found', 404);

    const { status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { vendorId };
    if (status) where.order = { status };

    const items = await prisma.orderItem.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { order: { createdAt: 'desc' } },
      include: {
        order: {
          include: {
            buyer: { select: { id: true, name: true, email: true } },
            transitions: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        },
        product: { select: { id: true, name: true, images: true } },
      },
    });

    const total = await prisma.orderItem.count({ where });

    res.json({ items, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

// ─── Ship an Order Item (Vendor marks as shipped) ─────────────────────────────
async function markShipped(req, res, next) {
  try {
    const { orderId } = req.params;
    const vendorId = req.user.vendorProfile?.id;
    if (!vendorId) throw createError('Vendor profile not found', 404);

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw createError('Order not found', 404);
    if (order.status !== 'PAID') throw createError('Order must be in PAID status to ship', 400);

    // Verify vendor has items in this order
    const hasItems = await prisma.orderItem.count({ where: { orderId, vendorId } });
    if (!hasItems) throw createError('No items for this vendor in this order', 403);

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status: 'SHIPPED' },
    });

    await prisma.orderTransition.create({
      data: {
        orderId,
        fromStatus: 'PAID',
        toStatus: 'SHIPPED',
        actor: req.user.id,
        note: 'Vendor marked as shipped',
      },
    });

    await prisma.notification.create({
      data: {
        userId: order.buyerId,
        title: 'Order Shipped',
        message: `Order #${orderId.slice(0, 8).toUpperCase()} has been shipped! Confirm delivery once received to release escrow.`,
        link: `/orders/${orderId}`,
      },
    });

    try {
      await addEmailJob({ type: 'ORDER_SHIPPED', orderId });
    } catch {}

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
}

// ─── Public: Get a vendor's public profile ────────────────────────────────────
async function getPublicVendor(req, res, next) {
  try {
    const { id } = req.params;
    const vendor = await prisma.vendorProfile.findUnique({
      where: { id },
      select: {
        id: true,
        businessName: true,
        description: true,
        logo: true,
        status: true,
        createdAt: true,
        _count: { select: { products: true } },
      },
    });
    if (!vendor || vendor.status !== 'APPROVED') throw createError('Vendor not found', 404);
    res.json({ vendor });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  upsertVendorProfile,
  getMyVendorProfile,
  getVendorStats,
  getMyPayouts,
  getMyOrders,
  markShipped,
  getPublicVendor,
};
