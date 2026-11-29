const express = require('express');
const router = express.Router();
const {
  upsertVendorProfile,
  getMyVendorProfile,
  getVendorStats,
  getMyPayouts,
  getMyOrders,
  markShipped,
  getPublicVendor,
} = require('../controllers/vendor.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

// Public
router.get('/:id/public', getPublicVendor);

// Authenticated vendor routes
router.use(authenticate);
router.post('/profile', authorize('VENDOR', 'BUYER', 'ADMIN'), upload.single('logo'), upsertVendorProfile);
router.get('/profile', authorize('VENDOR', 'ADMIN'), getMyVendorProfile);
router.get('/stats', authorize('VENDOR'), getVendorStats);
router.get('/payouts', authorize('VENDOR'), getMyPayouts);
router.get('/orders', authorize('VENDOR'), getMyOrders);
router.patch('/orders/:orderId/ship', authorize('VENDOR'), markShipped);

module.exports = router;
