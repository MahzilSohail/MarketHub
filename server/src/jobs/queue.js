const { Queue } = require('bullmq');
const { getRedisClient } = require('../utils/redis');

let emailQueue;
let payoutQueue;
let webhookQueue;

function getQueues() {
  if (!emailQueue) {
    const connection = getRedisClient();
    emailQueue = new Queue('emails', { connection });
    payoutQueue = new Queue('payouts', { connection });
    webhookQueue = new Queue('webhooks', { connection });
  }
  return { emailQueue, payoutQueue, webhookQueue };
}

async function addEmailJob(data, opts = {}) {
  const { emailQueue } = getQueues();
  return emailQueue.add('send-email', data, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    ...opts,
  });
}

async function addPayoutJob(data, opts = {}) {
  const { payoutQueue } = getQueues();
  return payoutQueue.add('process-payout', data, {
    delay: 24 * 60 * 60 * 1000, // 24h escrow hold
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    ...opts,
  });
}

async function addWebhookJob(data, opts = {}) {
  const { webhookQueue } = getQueues();
  return webhookQueue.add('process-webhook', data, {
    attempts: 5,
    backoff: { type: 'exponential', delay: 1000 },
    ...opts,
  });
}

module.exports = { getQueues, addEmailJob, addPayoutJob, addWebhookJob };
