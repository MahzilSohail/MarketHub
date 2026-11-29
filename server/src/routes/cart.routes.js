const express = require('express');
const router = express.Router();
const { validateCart } = require('../controllers/cart.controller');
const { authenticate } = require('../middlewares/auth.middleware');

// Validate cart items before checkout (authenticated)
router.post('/validate', authenticate, validateCart);

module.exports = router;
