const prisma = require('../utils/prisma');
const { createError } = require('../middlewares/error.middleware');

async function addReview(req, res, next) {
  try {
    const { productId } = req.params;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) throw createError('Rating must be between 1 and 5', 400);

    // Verify buyer purchased this product
    const purchased = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: { buyerId: req.user.id, status: 'DELIVERED' },
      },
    });
    if (!purchased) throw createError('You can only review products you have purchased and received', 403);

    const review = await prisma.review.upsert({
      where: { productId_userId: { productId, userId: req.user.id } },
      create: { productId, userId: req.user.id, rating: parseInt(rating), comment },
      update: { rating: parseInt(rating), comment },
    });

    // Recalculate product rating
    const agg = await prisma.review.aggregate({
      where: { productId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.product.update({
      where: { id: productId },
      data: { rating: agg._avg.rating || 0, ratingCount: agg._count.rating },
    });

    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
}

async function getProductReviews(req, res, next) {
  try {
    const { productId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { productId },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true, avatar: true } } },
      }),
      prisma.review.count({ where: { productId } }),
    ]);

    res.json({ reviews, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

module.exports = { addReview, getProductReviews };
