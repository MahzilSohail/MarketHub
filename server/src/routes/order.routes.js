const express = require('express');
const router = express.Router();
const { getBuyerOrders, getOrder, confirmDelivery, requestRefund, cancelOrder } = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

router.use(authenticate);
router.get('/', authorize('BUYER', 'ADMIN'), getBuyerOrders);
router.get('/:id', getOrder);
router.patch('/:id/confirm-delivery', authorize('BUYER'), confirmDelivery);
router.post('/:id/refund', authorize('BUYER'), requestRefund);
router.patch('/:id/cancel', authorize('BUYER'), cancelOrder);

module.exports = router;
