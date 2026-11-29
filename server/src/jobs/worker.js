const { Worker } = require('bullmq');
const { getRedisClient } = require('../utils/redis');
const { sendEmail } = require('../utils/email');
const prisma = require('../utils/prisma');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const logger = require('../utils/logger');

function startWorkers() {
  const connection = getRedisClient();

  // ─── Email Worker ───────────────────────────────────────────────────────────
  const emailWorker = new Worker(
    'emails',
    async (job) => {
      const data = job.data;
      logger.info(`Processing email job: ${data.type}`);

      switch (data.type) {
        case 'ORDER_PAID': {
          const order = await prisma.order.findUnique({
            where: { id: data.orderId },
            include: { buyer: true },
          });
          if (!order) break;
          await sendEmail({
            to: order.buyer.email,
            subject: `Order Confirmed #${order.id.slice(0, 8).toUpperCase()}`,
            html: `<h2>Thank you for your order, ${order.buyer.name}!</h2>
                   <p>Order ID: <strong>${order.id}</strong></p>
                   <p>Total: <strong>$${(order.totalAmountInCents / 100).toFixed(2)}</strong></p>
                   <p>Your payment is securely held in escrow. We'll notify you when it ships!</p>
                   <a href="${process.env.CLIENT_URL}/orders/${order.id}">View Order</a>`,
          });
          await prisma.notification.create({
            data: {
              userId: order.buyerId,
              title: 'Order Confirmed',
              message: `Your order #${order.id.slice(0, 8)} has been confirmed!`,
              link: `/orders/${order.id}`,
            },
          });
          break;
        }

        case 'ORDER_SHIPPED': {
          const order = await prisma.order.findUnique({
            where: { id: data.orderId },
            include: { buyer: true },
          });
          if (!order) break;
          await sendEmail({
            to: order.buyer.email,
            subject: `Order Shipped #${order.id.slice(0, 8).toUpperCase()}`,
            html: `<h2>Your order is on the way, ${order.buyer.name}!</h2>
                   <p>Please confirm delivery once you receive your items to release payment to the vendor.</p>
                   <a href="${process.env.CLIENT_URL}/orders/${order.id}">Track Order</a>`,
          });
          await prisma.notification.create({
            data: {
              userId: order.buyerId,
              title: 'Order Shipped',
              message: `Your order #${order.id.slice(0, 8)} has been shipped!`,
              link: `/orders/${order.id}`,
            },
          });
          break;
        }

        case 'ORDER_DELIVERED': {
          const order = await prisma.order.findUnique({
            where: { id: data.orderId },
            include: {
              items: { include: { vendor: { include: { user: true } } } },
            },
          });
          if (!order) break;

          // Notify all vendors
          const vendorUsers = [...new Set(order.items.map((i) => i.vendor.user))];
          for (const vendorUser of vendorUsers) {
            await sendEmail({
              to: vendorUser.email,
              subject: 'Payout Scheduled',
              html: `<h2>Great news, ${vendorUser.name}!</h2>
                     <p>The buyer has confirmed delivery for order #${order.id.slice(0, 8)}. 
                     Your payout will be processed within 24 hours.</p>`,
            });
            await prisma.notification.create({
              data: {
                userId: vendorUser.id,
                title: 'Payout Scheduled',
                message: `Buyer confirmed delivery. Payout incoming for order #${order.id.slice(0, 8)}.`,
                link: `/vendor/orders`,
              },
            });
          }
          break;
        }

        case 'REFUND_APPROVED': {
          const order = await prisma.order.findUnique({
            where: { id: data.orderId },
            include: { buyer: true },
          });
          if (!order) break;
          await sendEmail({
            to: order.buyer.email,
            subject: `Refund Approved #${order.id.slice(0, 8).toUpperCase()}`,
            html: `<h2>Your refund has been approved, ${order.buyer.name}!</h2>
                   <p>Amount: <strong>$${(order.totalAmountInCents / 100).toFixed(2)}</strong></p>
                   <p>The refund will appear on your original payment method within 5-10 business days.</p>`,
          });
          await prisma.notification.create({
            data: {
              userId: order.buyerId,
              title: 'Refund Approved',
              message: `Your refund for order #${order.id.slice(0, 8)} has been approved.`,
              link: `/orders/${order.id}`,
            },
          });
          break;
        }

        case 'VENDOR_STATUS_CHANGE': {
          await sendEmail({
            to: data.email,
            subject: `Vendor Account ${data.status}`,
            html: `<h2>Hello ${data.name},</h2>
                   <p>Your vendor account status has been updated to: <strong>${data.status}</strong></p>
                   ${data.note ? `<p>Note: ${data.note}</p>` : ''}
                   <a href="${process.env.CLIENT_URL}/vendor/dashboard">Go to Dashboard</a>`,
          });
          break;
        }

        default:
          logger.warn(`Unknown email job type: ${data.type}`);
      }
    },
    {
      connection,
      concurrency: 5,
    }
  );

  // ─── Payout Worker ──────────────────────────────────────────────────────────
  const payoutWorker = new Worker(
    'payouts',
    async (job) => {
      const { vendorId, orderId, amountInCents } = job.data;
      logger.info(`Processing payout for vendor ${vendorId}, amount: ${amountInCents}`);

      const vendor = await prisma.vendorProfile.findUnique({ where: { id: vendorId } });
      if (!vendor) {
        logger.warn(`Vendor ${vendorId} not found for payout`);
        return;
      }

      const payout = await prisma.payout.findFirst({
        where: { vendorId, orderId, status: 'SCHEDULED' },
      });

      if (!payout) {
        logger.warn('Payout already processed or not found');
        return;
      }

      // If vendor has Stripe Connect, transfer
      if (vendor.stripeAccountId) {
        try {
          const transfer = await stripe.transfers.create({
            amount: amountInCents,
            currency: 'pkr',
            destination: vendor.stripeAccountId,
            metadata: { payoutId: payout.id, orderId },
          });

          await prisma.payout.update({
            where: { id: payout.id },
            data: {
              status: 'COMPLETED',
              stripeTransferId: transfer.id,
              completedAt: new Date(),
            },
          });

          logger.info(`Payout completed: ${transfer.id}`);
        } catch (err) {
          await prisma.payout.update({
            where: { id: payout.id },
            data: { status: 'FAILED' },
          });
          throw err; // Let BullMQ retry
        }
      } else {
        // No Stripe account - mark as pending for admin review
        await prisma.payout.update({
          where: { id: payout.id },
          data: { status: 'PENDING' },
        });
        logger.info(`Vendor ${vendorId} has no Stripe account, payout queued for manual review`);
      }
    },
    {
      connection,
      concurrency: 2,
    }
  );

  emailWorker.on('completed', (job) => logger.info(`Email job ${job.id} completed`));
  emailWorker.on('failed', (job, err) => logger.error(`Email job ${job?.id} failed:`, err));
  payoutWorker.on('completed', (job) => logger.info(`Payout job ${job.id} completed`));
  payoutWorker.on('failed', (job, err) => logger.error(`Payout job ${job?.id} failed:`, err));

  logger.info('BullMQ workers started');
  return { emailWorker, payoutWorker };
}

module.exports = { startWorkers };
