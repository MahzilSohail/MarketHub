const nodemailer = require('nodemailer');
const logger = require('./logger');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT || '587'),
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send an email
 * @param {Object} opts - { to, subject, html, text }
 */
async function sendEmail({ to, subject, html, text }) {
  try {
    await transporter.sendMail({
      from: `"Marketplace" <${process.env.EMAIL_FROM}>`,
      to,
      subject,
      html,
      text,
    });
    logger.info(`Email sent to ${to}: ${subject}`);
  } catch (err) {
    logger.error('Email send failed:', err);
    throw err;
  }
}

// Email templates
function orderPlacedTemplate(order, buyer) {
  return {
    subject: `Order Confirmed #${order.id.slice(0, 8).toUpperCase()}`,
    html: `<h2>Thank you for your order, ${buyer.name}!</h2>
           <p>Order ID: <strong>${order.id}</strong></p>
           <p>Total: <strong>$${(order.totalAmountInCents / 100).toFixed(2)}</strong></p>
           <p>Your payment is held in escrow and will be released to the vendor after you confirm delivery.</p>`,
  };
}

function orderShippedTemplate(order, buyer) {
  return {
    subject: `Your Order #${order.id.slice(0, 8).toUpperCase()} has been Shipped!`,
    html: `<h2>Your order is on the way, ${buyer.name}!</h2>
           <p>Please confirm delivery once you receive your items.</p>`,
  };
}

function orderDeliveredTemplate(order, vendor) {
  return {
    subject: `Payout Scheduled for Order #${order.id.slice(0, 8).toUpperCase()}`,
    html: `<h2>Great news, ${vendor.name}!</h2>
           <p>The buyer has confirmed delivery. Your payout will be processed soon.</p>`,
  };
}

function refundTemplate(order, buyer) {
  return {
    subject: `Refund Processed for Order #${order.id.slice(0, 8).toUpperCase()}`,
    html: `<h2>Your refund is on its way, ${buyer.name}!</h2>
           <p>Amount: <strong>$${(order.totalAmountInCents / 100).toFixed(2)}</strong></p>`,
  };
}

module.exports = {
  sendEmail,
  orderPlacedTemplate,
  orderShippedTemplate,
  orderDeliveredTemplate,
  refundTemplate,
};
