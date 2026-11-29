const prisma = require('../utils/prisma');
const { createError } = require('../middlewares/error.middleware');
const { addEmailJob, addPayoutJob } = require('../jobs/queue');

// Valid state machine transitions
const VALID_TRANSITIONS = {
  PENDING: ['PAID', 'CANCELLED'],
  PAID: ['SHIPPED', 'REFUNDED', 'DISPUTED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'DISPUTED'],
  DELIVERED: ['REFUNDED', 'DISPUTED'],
  REFUNDED: [],
  DISPUTED: ['REFUNDED', 'DELIVERED'],
  CANCELLED: [],
};

function canTransition(from, to) {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

// ─── Get Buyer Orders ─────────────────────────────────────────────────────────
async function getBuyerOrders(req, res, next) {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { buyerId: req.user.id };
    if (status) where.status = status;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            include: {
              product: { select: { id: true, name: true, images: true } },
              vendor: { select: { businessName: true } },
            },
          },
          transitions: { orderBy: { createdAt: 'desc' } },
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

// ─── Get Single Order ─────────────────────────────────────────────────────────
async function getOrder(req, res, next) {
  try {
    const { id } = req.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, images: true } },
            vendor: { select: { id: true, businessName: true } },
          },
        },
        transitions: { orderBy: { createdAt: 'asc' } },
        dispute: true,
        transactions: true,
      },
    });

    if (!order) throw createError('Order not found', 404);

    // Only allow buyer, the vendor, or admin to see
    const isVendor = order.items.some((i) => i.vendor.id === req.user.vendorProfile?.id);
    if (order.buyerId !== req.user.id && !isVendor && req.user.role !== 'ADMIN') {
      throw createError('Forbidden', 403);
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
}

// ─── Confirm Delivery (Buyer) ─────────────────────────────────────────────────
async function confirmDelivery(req, res, next) {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw createError('Order not found', 404);
    if (order.buyerId !== req.user.id) throw createError('Forbidden', 403);
    if (!canTransition(order.status, 'DELIVERED')) {
      throw createError(`Cannot mark as delivered from ${order.status}`, 400);
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status: 'DELIVERED' },
    });

    await prisma.orderTransition.create({
      data: {
        orderId: id,
        fromStatus: order.status,
        toStatus: 'DELIVERED',
        actor: req.user.id,
        note: 'Buyer confirmed delivery',
      },
    });

    // Schedule payouts for each vendor
    const items = await prisma.orderItem.findMany({
      where: { orderId: id },
      include: { vendor: true },
    });

    // Group by vendor
    const vendorTotals = {};
    for (const item of items) {
      if (!vendorTotals[item.vendorId]) vendorTotals[item.vendorId] = 0;
      vendorTotals[item.vendorId] += item.subtotalInCents;
    }

    const platformFeePercent = parseFloat(process.env.PLATFORM_FEE_PERCENT || '5') / 100;

    for (const [vendorId, total] of Object.entries(vendorTotals)) {
      const fee = Math.round(total * platformFeePercent);
      const payoutAmount = total - fee;

      await prisma.payout.create({
        data: {
          vendorId,
          orderId: id,
          amountInCents: payoutAmount,
          status: 'SCHEDULED',
          scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours hold
        },
      });

      // Queue payout job
      try {
        await addPayoutJob({ vendorId, orderId: id, amountInCents: payoutAmount });
      } catch {}

      const vendorItem = items.find((i) => i.vendorId === vendorId);
      if (vendorItem?.vendor?.userId) {
        await prisma.notification.create({
          data: {
            userId: vendorItem.vendor.userId,
            title: 'Delivery Confirmed & Payout Scheduled',
            message: `Buyer confirmed delivery for #${id.slice(0, 8).toUpperCase()}. PKR ${(payoutAmount / 100).toLocaleString()} payout scheduled.`,
            link: `/vendor/payouts`,
          },
        });
      }
    }

    // Queue notification email to buyer
    try {
      await addEmailJob({
        type: 'ORDER_DELIVERED',
        orderId: id,
        buyerId: order.buyerId,
      });
    } catch {}

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
}

// ─── Request Refund (Buyer) ───────────────────────────────────────────────────
async function requestRefund(req, res, next) {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw createError('Order not found', 404);
    if (order.buyerId !== req.user.id) throw createError('Forbidden', 403);
    if (!canTransition(order.status, 'DISPUTED')) {
      throw createError(`Cannot open dispute from ${order.status}`, 400);
    }

    const items = await prisma.orderItem.findFirst({ where: { orderId: id } });

    await prisma.$transaction([
      prisma.order.update({ where: { id }, data: { status: 'DISPUTED' } }),
      prisma.orderTransition.create({
        data: {
          orderId: id,
          fromStatus: order.status,
          toStatus: 'DISPUTED',
          actor: req.user.id,
          note: reason || 'Buyer requested refund',
        },
      }),
      prisma.dispute.create({
        data: {
          orderId: id,
          vendorId: items?.vendorId || '',
          reason: reason || 'Buyer requested refund',
          status: 'OPEN',
        },
      }),
    ]);

    res.json({ message: 'Dispute opened. Admin will review your request.' });
  } catch (err) {
    next(err);
  }
}

// ─── Cancel Order (Buyer, before PAID) ───────────────────────────────────────
async function cancelOrder(req, res, next) {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) throw createError('Order not found', 404);
    if (order.buyerId !== req.user.id) throw createError('Forbidden', 403);
    if (!canTransition(order.status, 'CANCELLED')) {
      throw createError(`Cannot cancel from ${order.status}`, 400);
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    await prisma.orderTransition.create({
      data: {
        orderId: id,
        fromStatus: order.status,
        toStatus: 'CANCELLED',
        actor: req.user.id,
        note: 'Buyer cancelled order',
      },
    });

    // Restore stock
    const items = await prisma.orderItem.findMany({ where: { orderId: id } });
    for (const item of items) {
      await prisma.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = { getBuyerOrders, getOrder, confirmDelivery, requestRefund, cancelOrder };
