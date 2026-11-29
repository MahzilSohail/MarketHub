const express = require('express');
const router = express.Router();
const { createPaymentIntent, confirmSandboxPayment, getPaymentStatus } = require('../controllers/payment.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

// Note: webhook route is registered in app.js (needs raw body)
router.use(authenticate);
router.post('/create-intent', authorize('BUYER'), createPaymentIntent);
router.post('/confirm-sandbox/:orderId', authorize('BUYER'), confirmSandboxPayment);
router.get('/status/:orderId', getPaymentStatus);

module.exports = router;
