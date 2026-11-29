const stripeKey = process.env.STRIPE_SECRET_KEY || '';
const isStripeConfigured = Boolean(stripeKey && !stripeKey.includes('YOUR_STRIPE'));
const stripe = isStripeConfigured ? require('stripe')(stripeKey) : null;

const { v4: uuidv4 } = require('uuid');
const prisma = require('../utils/prisma');
const { createError } = require('../middlewares/error.middleware');
const { addEmailJob } = require('../jobs/queue');
const logger = require('../utils/logger');

const PLATFORM_FEE_PERCENT = parseFloat(process.env.PLATFORM_FEE_PERCENT || '5') / 100;

/**
 * Shared helper to mark an order as PAID, log transition, record ledger entries, and deduct stock.
 */
async function markOrderPaid(orderId, amountInCents, platformFeeInCents, paymentRef) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== 'PENDING') return null;

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { status: 'PAID' } });

    await tx.orderTransition.create({
      data: {
        orderId,
        fromStatus: 'PENDING',
        toStatus: 'PAID',
        actor: 'system',
        note: paymentRef,
      },
    });

    await tx.transaction.create({
      data: {
        orderId,
        type: 'PAYMENT',
        amountInCents,
        meta: { paymentRef },
      },
    });

    await tx.transaction.create({
      data: {
        orderId,
        type: 'PLATFORM_FEE',
        amountInCents: platformFeeInCents,
        meta: {},
      },
    });

    const items = await tx.orderItem.findMany({
      where: { orderId },
      include: { vendor: { select: { userId: true } } },
    });
    for (const item of items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    // In-app notifications for Buyer and Vendors
    await tx.notification.create({
      data: {
        userId: order.buyerId,
        title: 'Order Confirmed (Escrow Held)',
        message: `Your order #${orderId.slice(0, 8).toUpperCase()} is confirmed. Funds are held safely in escrow.`,
        link: `/orders/${orderId}`,
      },
    });

    const vendorUserIds = [...new Set(items.map((i) => i.vendor?.userId).filter(Boolean))];
    for (const vUserId of vendorUserIds) {
      await tx.notification.create({
        data: {
          userId: vUserId,
          title: 'New Order Received',
          message: `You have a new paid order #${orderId.slice(0, 8).toUpperCase()}. Please ship it soon.`,
          link: `/vendor/orders/${orderId}`,
        },
      });
    }
  });

  try {
    await addEmailJob({ type: 'ORDER_PAID', orderId, buyerId: order.buyerId });
  } catch (e) {
    logger.warn('Email job queue skipped:', e.message);
  }

  return order;
}

// ─── Create Payment Intent (Checkout) ─────────────────────────────────────────
async function createPaymentIntent(req, res, next) {
  try {
    const { items, shippingAddress } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      throw createError('Cart is empty', 400);
    }

    const productIds = [...new Set(items.map((i) => i.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, status: 'ACTIVE' },
      include: { vendor: { select: { id: true, status: true, stripeAccountId: true } } },
    });

    const productMap = Object.fromEntries(products.map((p) => [p.id, p]));

    let totalInCents = 0;
    const orderItems = [];

    for (const item of items) {
      const product = productMap[item.productId];
      if (!product) throw createError(`Product ${item.productId} not found`, 400);
      if (product.vendor.status !== 'APPROVED') throw createError(`Vendor for ${product.name} is not active`, 400);
      if (product.stock < item.quantity) throw createError(`Insufficient stock for ${product.name}`, 400);

      const subtotal = product.priceInCents * item.quantity;
      totalInCents += subtotal;

      orderItems.push({
        productId: product.id,
        vendorId: product.vendorId,
        quantity: item.quantity,
        unitPriceInCents: product.priceInCents,
        subtotalInCents: subtotal,
        variantInfo: item.variantInfo || null,
      });
    }

    const platformFeeInCents = Math.round(totalInCents * PLATFORM_FEE_PERCENT);
    const idempotencyKey = uuidv4();

    const order = await prisma.order.create({
      data: {
        buyerId: req.user.id,
        status: 'PENDING',
        totalAmountInCents: totalInCents,
        platformFeeInCents,
        idempotencyKey,
        shippingAddress: shippingAddress || {},
        items: { create: orderItems },
      },
    });

    await prisma.orderTransition.create({
      data: { orderId: order.id, toStatus: 'PENDING', actor: req.user.id, note: 'Order created' },
    });

    // If Stripe keys are not configured yet, use Local Escrow Sandbox mode
    if (!isStripeConfigured) {
      const sandboxIntentId = `sandbox_pi_${order.id.slice(0, 12)}`;
      await prisma.order.update({
        where: { id: order.id },
        data: { stripePaymentIntentId: sandboxIntentId },
      });

      return res.json({
        sandbox: true,
        clientSecret: `sandbox_secret_${order.id}`,
        orderId: order.id,
        totalInCents,
        platformFeeInCents,
      });
    }

    // Real Stripe Payment Intent in PKR
    const paymentIntent = await stripe.paymentIntents.create(
      {
        amount: totalInCents + platformFeeInCents,
        currency: 'pkr',
        metadata: {
          orderId: order.id,
          buyerId: req.user.id,
          platformFeeInCents: platformFeeInCents.toString(),
        },
        description: `Marketplace Order #${order.id}`,
      },
      { idempotencyKey }
    );

    await prisma.order.update({
      where: { id: order.id },
      data: { stripePaymentIntentId: paymentIntent.id },
    });

    res.json({
      sandbox: false,
      clientSecret: paymentIntent.client_secret,
      orderId: order.id,
      totalInCents,
      platformFeeInCents,
    });
  } catch (err) {
    next(err);
  }
}

// ─── Confirm Local Escrow Sandbox Payment ─────────────────────────────────────
async function confirmSandboxPayment(req, res, next) {
  try {
    if (isStripeConfigured) {
      throw createError('Sandbox endpoint disabled when Stripe is configured', 400);
    }
    const { orderId } = req.params;
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw createError('Order not found', 404);
    if (order.buyerId !== req.user.id) throw createError('Forbidden', 403);

    await markOrderPaid(
      order.id,
      order.totalAmountInCents + order.platformFeeInCents,
      order.platformFeeInCents,
      `Local Escrow Sandbox confirmed (${order.stripePaymentIntentId})`
    );

    res.json({ status: 'PAID', orderId: order.id });
  } catch (err) {
    next(err);
  }
}

// ─── Confirm Stripe Payment (Client Fallback if Webhook Delayed/Missing) ──────
async function confirmStripePayment(req, res, next) {
  try {
    if (!stripe) throw createError('Stripe is not configured', 400);
    const { orderId } = req.params;
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw createError('Order not found', 404);
    if (order.buyerId !== req.user.id) throw createError('Forbidden', 403);

    if (order.status !== 'PENDING') {
      return res.json({ status: order.status, orderId: order.id });
    }

    if (!order.stripePaymentIntentId) {
      throw createError('No payment intent found for this order', 400);
    }

    const pi = await stripe.paymentIntents.retrieve(order.stripePaymentIntentId);
    if (pi.status !== 'succeeded') {
      throw createError(`Payment not succeeded yet (status: ${pi.status})`, 400);
    }

    await markOrderPaid(
      order.id,
      pi.amount,
      parseInt(pi.metadata?.platformFeeInCents || '0'),
      `Stripe payment confirmed: ${pi.id}`
    );

    res.json({ status: 'PAID', orderId: order.id });
  } catch (err) {
    next(err);
  }
}

// ─── Stripe Webhook Handler ───────────────────────────────────────────────────
async function stripeWebhookHandler(req, res) {
  if (!stripe) return res.status(400).send('Stripe not configured');

  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    logger.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  logger.info(`Stripe webhook received: ${event.type}`);

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const pi = event.data.object;
        const orderId = pi.metadata?.orderId;
        if (!orderId) break;

        await markOrderPaid(
          orderId,
          pi.amount,
          parseInt(pi.metadata.platformFeeInCents || '0'),
          `Stripe payment confirmed: ${pi.id}`
        );
        break;
      }

      case 'payment_intent.payment_failed': {
        const pi = event.data.object;
        const orderId = pi.metadata?.orderId;
        if (!orderId) break;

        const order = await prisma.order.findUnique({ where: { id: orderId } });
        if (!order || order.status !== 'PENDING') break;

        await prisma.order.update({ where: { id: orderId }, data: { status: 'CANCELLED' } });
        await prisma.orderTransition.create({
          data: {
            orderId,
            fromStatus: 'PENDING',
            toStatus: 'CANCELLED',
            actor: 'system',
            note: `Payment failed: ${pi.last_payment_error?.message || 'unknown'}`,
          },
        });
        break;
      }

      case 'transfer.created': {
        const transfer = event.data.object;
        if (transfer.metadata?.payoutId) {
          await prisma.payout.update({
            where: { id: transfer.metadata.payoutId },
            data: {
              status: 'COMPLETED',
              stripeTransferId: transfer.id,
              completedAt: new Date(),
            },
          });
        }
        break;
      }
    }

    res.json({ received: true });
  } catch (err) {
    logger.error('Webhook handler error:', err);
    res.json({ received: true, error: err.message });
  }
}

// ─── Get Payment Intent Status ────────────────────────────────────────────────
async function getPaymentStatus(req, res, next) {
  try {
    const { orderId } = req.params;
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw createError('Order not found', 404);
    if (order.buyerId !== req.user.id && req.user.role !== 'ADMIN') throw createError('Forbidden', 403);

    res.json({ status: order.status, orderId: order.id });
  } catch (err) {
    next(err);
  }
}

module.exports = { createPaymentIntent, confirmSandboxPayment, confirmStripePayment, stripeWebhookHandler, getPaymentStatus };
