const express = require('express');
const router = express.Router();
const { addReview, getProductReviews } = require('../controllers/review.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

router.get('/:productId', getProductReviews);
router.post('/:productId', authenticate, authorize('BUYER'), addReview);

module.exports = router;
