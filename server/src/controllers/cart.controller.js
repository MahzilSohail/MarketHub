/**
 * Cart is managed client-side (localStorage) for speed.
 * This route validates items (stock, price) on the server before checkout.
 */
const prisma = require('../utils/prisma');
const { createError } = require('../middlewares/error.middleware');

async function validateCart(req, res, next) {
  try {
    const { items } = req.body;
    // items: [{ productId, quantity, variantId? }]
    if (!items || !Array.isArray(items) || items.length === 0) {
      throw createError('Cart is empty', 400);
    }

    const results = await Promise.all(
      items.map(async (item) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          include: { vendor: { select: { id: true, businessName: true, status: true } } },
        });

        if (!product || product.status !== 'ACTIVE') {
          return { ...item, error: 'Product not available' };
        }
        if (product.vendor.status !== 'APPROVED') {
          return { ...item, error: 'Vendor not active' };
        }
        if (product.stock < item.quantity) {
          return { ...item, error: `Only ${product.stock} in stock`, maxStock: product.stock };
        }

        return {
          productId: product.id,
          quantity: item.quantity,
          name: product.name,
          priceInCents: product.priceInCents,
          images: product.images,
          vendorId: product.vendorId,
          vendorName: product.vendor.businessName,
          stock: product.stock,
        };
      })
    );

    const hasErrors = results.some((r) => r.error);
    res.json({ valid: !hasErrors, items: results });
  } catch (err) {
    next(err);
  }
}

module.exports = { validateCart };
