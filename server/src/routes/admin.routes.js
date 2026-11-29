const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.get('/vendors', getVendors);
router.patch('/vendors/:id/status', updateVendorStatus);
router.get('/orders', getAllOrders);
router.get('/disputes', getDisputes);
router.patch('/disputes/:id/resolve', resolveDispute);
router.get('/products', getAllProducts);
router.patch('/products/:id/status', updateProductStatus);
router.get('/payouts', getPayouts);
router.patch('/payouts/:id/approve', approvePayout);
router.get('/transactions', getTransactions);

module.exports = router;
