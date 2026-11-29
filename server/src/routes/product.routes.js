const express = require('express');
const router = express.Router();
const {
  createProduct,
  updateProduct,
  deleteProduct,
  getMyProducts,
  listProducts,
  getProduct,
  getFeaturedProducts,
} = require('../controllers/product.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

// Public routes
router.get('/', listProducts);
router.get('/featured', getFeaturedProducts);
router.get('/:id', getProduct);

// Vendor routes
router.use(authenticate);
router.get('/vendor/mine', authorize('VENDOR'), getMyProducts);
router.post('/', authorize('VENDOR'), upload.array('images', 5), createProduct);
router.put('/:id', authorize('VENDOR', 'ADMIN'), upload.array('images', 5), updateProduct);
router.delete('/:id', authorize('VENDOR', 'ADMIN'), deleteProduct);

module.exports = router;
