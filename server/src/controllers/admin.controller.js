const prisma = require('../utils/prisma');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { createError } = require('../middlewares/error.middleware');
const { addEmailJob } = require('../jobs/queue');

// ─── Dashboard Overview ───────────────────────────────────────────────────────
async function getDashboard(req, res, next) {
  try {
    const [
      totalUsers,
      totalVendors,
      totalProducts,
      totalOrders,
      pendingVendors,
      openDisputes,
      revenueResult,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.vendorProfile.count(),
      prisma.product.count({ where: { status: 'ACTIVE' } }),
      prisma.order.count(),
      prisma.vendorProfile.count({ where: { status: 'PENDING' } }),
      prisma.dispute.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
      prisma.transaction.aggregate({
        where: { type: 'PLATFORM_FEE' },
        _sum: { amountInCents: true },
      }),
    ]);

    // Orders per day (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentOrders = await prisma.order.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      select: { createdAt: true, totalAmountInCents: true, status: true },
      orderBy: { createdAt: 'asc' },
    });

    // Revenue per vendor (top vendors)
    const vendorItems = await prisma.orderItem.groupBy({
      by: ['vendorId'],
      _sum: { subtotalInCents: true },
      _count: { id: true },
    });
    const vendorProfiles = await prisma.vendorProfile.findMany({
      where: { id: { in: vendorItems.map((v) => v.vendorId) } },
      select: { id: true, businessName: true },
    });
    const vendorNameMap = Object.fromEntries(vendorProfiles.map((v) => [v.id, v.businessName]));
    const revenuePerVendor = vendorItems
      .map((v) => ({
        vendorId: v.vendorId,
        businessName: vendorNameMap[v.vendorId] || 'Unknown',
        revenueCents: v._sum.subtotalInCents || 0,
        orderCount: v._count.id,
      }))
      .sort((a, b) => b.revenueCents - a.revenueCents);

    res.json({
      totalUsers,
      totalVendors,
      totalProducts,
      totalOrders,
      pendingVendors,
      openDisputes,
      platformRevenueCents: revenueResult._sum.amountInCents || 0,
      recentOrders,
      revenuePerVendor,
    });
  } catch (err) {
    next(err);
  }
}

// ─── Get All Users ────────────────────────────────────────────────────────────
async function getUsers(req, res, next) {
  try {
    const { page = 1, limit = 20, role, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};
    if (role) where.role = role;
    if (search) where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          role: true,
          isEmailVerified: true,
          createdAt: true,
          updatedAt: true,
          vendorProfile: { select: { status: true, businessName: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

// ─── Approve / Reject Vendor ──────────────────────────────────────────────────
async function updateVendorStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, note } = req.body;
    const allowed = ['APPROVED', 'REJECTED', 'SUSPENDED'];
    if (!allowed.includes(status)) throw createError('Invalid status', 400);

    const vendor = await prisma.vendorProfile.update({
      where: { id },
      data: { status },
      include: { user: { select: { email: true, name: true } } },
    });

    // Notify vendor
    await addEmailJob({
      type: 'VENDOR_STATUS_CHANGE',
      vendorId: id,
      status,
      note,
      email: vendor.user.email,
      name: vendor.user.name,
    });

    res.json({ vendor });
  } catch (err) {
    next(err);
  }
}

// ─── Get All Vendors ──────────────────────────────────────────────────────────
async function getVendors(req, res, next) {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};
    if (status) where.status = status;

    const [vendors, total] = await Promise.all([
      prisma.vendorProfile.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          _count: { select: { products: true, orderItems: true } },
        },
      }),
      prisma.vendorProfile.count({ where }),
    ]);

    res.json({ vendors, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

// ─── Get All Orders ───────────────────────────────────────────────────────────
async function getAllOrders(req, res, next) {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};
    if (status) where.status = status;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          buyer: { select: { name: true, email: true } },
          items: { include: { vendor: { select: { businessName: true } } } },
          dispute: true,
        },
      }),
      prisma.order.count({ where }),
    ]);

    res.json({ orders, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

// ─── Get All Disputes ─────────────────────────────────────────────────────────
async function getDisputes(req, res, next) {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};
    if (status) where.status = status;

    const [disputes, total] = await Promise.all([
      prisma.dispute.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          order: { include: { buyer: { select: { name: true, email: true } } } },
          vendor: { select: { businessName: true } },
        },
      }),
      prisma.dispute.count({ where }),
    ]);

    res.json({ disputes, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

// ─── Resolve Dispute (Admin) ──────────────────────────────────────────────────
async function resolveDispute(req, res, next) {
  try {
    const { id } = req.params;
    const { resolution, action } = req.body;
    // action: 'REFUND' | 'RELEASE'

    const dispute = await prisma.dispute.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!dispute) throw createError('Dispute not found', 404);

    const newDisputeStatus = action === 'REFUND' ? 'RESOLVED_REFUND' : 'RESOLVED_RELEASE';
    const newOrderStatus = action === 'REFUND' ? 'REFUNDED' : 'DELIVERED';

    await prisma.$transaction(async (tx) => {
      await tx.dispute.update({
        where: { id },
        data: { status: newDisputeStatus, resolution },
      });

      await tx.order.update({
        where: { id: dispute.orderId },
        data: { status: newOrderStatus },
      });

      await tx.orderTransition.create({
        data: {
          orderId: dispute.orderId,
          fromStatus: 'DISPUTED',
          toStatus: newOrderStatus,
          actor: req.user.id,
          note: `Admin resolved: ${resolution}`,
        },
      });
    });

    if (action === 'REFUND') {
      // Issue Stripe refund
      try {
        const order = dispute.order;
        if (order.stripePaymentIntentId) {
          await stripe.refunds.create({
            payment_intent: order.stripePaymentIntentId,
          });
        }

        await prisma.transaction.create({
          data: {
            orderId: dispute.orderId,
            type: 'REFUND',
            amountInCents: dispute.order.totalAmountInCents,
            meta: { resolution },
          },
        });
      } catch (stripeErr) {
        // Log but don't fail the resolution
        console.error('Stripe refund error:', stripeErr);
      }

      await addEmailJob({ type: 'REFUND_APPROVED', orderId: dispute.orderId });
    }

    res.json({ message: 'Dispute resolved successfully' });
  } catch (err) {
    next(err);
  }
}

// ─── Get All Products (Admin) ─────────────────────────────────────────────────
async function getAllProducts(req, res, next) {
  try {
    const { page = 1, limit = 20, status, vendorId } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};
    if (status) where.status = status;
    if (vendorId) where.vendorId = vendorId;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          vendor: { select: { businessName: true } },
          category: { select: { name: true } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({ products, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

// ─── Flag / Unflag Product ────────────────────────────────────────────────────
async function updateProductStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['ACTIVE', 'FLAGGED', 'ARCHIVED'].includes(status)) throw createError('Invalid status', 400);

    const product = await prisma.product.update({ where: { id }, data: { status } });
    res.json({ product });
  } catch (err) {
    next(err);
  }
}

// ─── Get Payouts (Admin) ──────────────────────────────────────────────────────
async function getPayouts(req, res, next) {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};
    if (status) where.status = status;

    const [payouts, total] = await Promise.all([
      prisma.payout.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: { vendor: { select: { businessName: true, stripeAccountId: true } } },
      }),
      prisma.payout.count({ where }),
    ]);

    res.json({ payouts, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

// ─── Approve Payout (Admin manually approves) ─────────────────────────────────
async function approvePayout(req, res, next) {
  try {
    const { id } = req.params;
    const payout = await prisma.payout.findUnique({
      where: { id },
      include: { vendor: true },
    });
    if (!payout) throw createError('Payout not found', 404);
    if (payout.status !== 'PENDING' && payout.status !== 'SCHEDULED') {
      throw createError(`Cannot approve payout in ${payout.status} status`, 400);
    }

    // Transfer via Stripe if vendor has a Connect account
    let stripeTransferId = null;
    if (payout.vendor.stripeAccountId) {
      try {
        const transfer = await stripe.transfers.create({
          amount: payout.amountInCents,
          currency: 'pkr',
          destination: payout.vendor.stripeAccountId,
          metadata: { payoutId: payout.id },
        });
        stripeTransferId = transfer.id;
      } catch (stripeErr) {
        throw createError(`Stripe transfer failed: ${stripeErr.message}`, 500);
      }
    }

    const updated = await prisma.payout.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        stripeTransferId: stripeTransferId || `manual_release_${id.slice(0, 8)}`,
        completedAt: new Date(),
      },
    });

    if (payout.orderId) {
      await prisma.transaction.create({
        data: {
          orderId: payout.orderId,
          type: 'PAYOUT',
          amountInCents: payout.amountInCents,
          meta: { vendorId: payout.vendorId, payoutId: payout.id },
        },
      });
    }

    await prisma.notification.create({
      data: {
        userId: payout.vendor.userId,
        title: 'Payout Released!',
        message: `PKR ${(payout.amountInCents / 100).toLocaleString()} has been released to your account.`,
        link: `/vendor/payouts`,
      },
    });

    res.json({ payout: updated });
  } catch (err) {
    next(err);
  }
}

// ─── Get Transaction Ledger ───────────────────────────────────────────────────
async function getTransactions(req, res, next) {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = {};
    if (type) where.type = type;

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: { order: { select: { id: true, status: true, buyer: { select: { name: true } } } } },
      }),
      prisma.transaction.count({ where }),
    ]);

    res.json({ transactions, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  getUsers,
  updateVendorStatus,
  getVendors,
  getAllOrders,
  getDisputes,
  resolveDispute,
  getAllProducts,
  updateProductStatus,
  getPayouts,
  approvePayout,
  getTransactions,
};
