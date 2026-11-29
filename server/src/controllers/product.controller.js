const prisma = require('../utils/prisma');
const { createError } = require('../middlewares/error.middleware');

// ─── Create Product ───────────────────────────────────────────────────────────
async function createProduct(req, res, next) {
  try {
    const vendor = req.user.vendorProfile;
    if (!vendor || vendor.status !== 'APPROVED') {
      throw createError('Only approved vendors can create products', 403);
    }

    const { name, description, price, categoryId, stock, tags } = req.body;
    if (!name || !description || !price) throw createError('name, description, and price are required', 400);

    // Convert price (dollars) to cents
    const priceInCents = Math.round(parseFloat(price) * 100);
    if (priceInCents <= 0) throw createError('Price must be positive', 400);

    const images = req.files ? req.files.map((f) => `/uploads/${req.user.id}/${f.filename}`) : [];

    const product = await prisma.product.create({
      data: {
        vendorId: vendor.id,
        name,
        description,
        priceInCents,
        categoryId: categoryId || null,
        stock: parseInt(stock) || 0,
        images,
        tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map((t) => t.trim())) : [],
      },
      include: { category: true, vendor: { select: { businessName: true } } },
    });

    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
}

// ─── Update Product ───────────────────────────────────────────────────────────
async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const vendor = req.user.vendorProfile;

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw createError('Product not found', 404);
    if (product.vendorId !== vendor?.id && req.user.role !== 'ADMIN') {
      throw createError('Forbidden', 403);
    }

    const { name, description, price, categoryId, stock, tags, status } = req.body;
    const updateData = {};

    if (name) updateData.name = name;
    if (description) updateData.description = description;
    if (price) updateData.priceInCents = Math.round(parseFloat(price) * 100);
    if (categoryId !== undefined) updateData.categoryId = categoryId;
    if (stock !== undefined) updateData.stock = parseInt(stock);
    if (tags) updateData.tags = Array.isArray(tags) ? tags : tags.split(',').map((t) => t.trim());
    if (status && ['ACTIVE', 'ARCHIVED'].includes(status)) updateData.status = status;

    if (req.files?.length) {
      updateData.images = req.files.map((f) => `/uploads/${req.user.id}/${f.filename}`);
    }

    const updated = await prisma.product.update({
      where: { id },
      data: updateData,
      include: { category: true },
    });

    res.json({ product: updated });
  } catch (err) {
    next(err);
  }
}

// ─── Delete / Archive Product ─────────────────────────────────────────────────
async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const vendor = req.user.vendorProfile;

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw createError('Product not found', 404);
    if (product.vendorId !== vendor?.id && req.user.role !== 'ADMIN') {
      throw createError('Forbidden', 403);
    }

    // Soft delete - archive
    await prisma.product.update({ where: { id }, data: { status: 'ARCHIVED' } });
    res.json({ message: 'Product archived successfully' });
  } catch (err) {
    next(err);
  }
}

// ─── Get Own Products (Vendor) ────────────────────────────────────────────────
async function getMyProducts(req, res, next) {
  try {
    const vendorId = req.user.vendorProfile?.id;
    if (!vendorId) throw createError('Vendor profile not found', 404);

    const { page = 1, limit = 20, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const where = { vendorId };
    if (status) where.status = status;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: { category: true },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({ products, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

// ─── Public: List Products (Buyer Storefront) ─────────────────────────────────
async function listProducts(req, res, next) {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      categoryId,
      minPrice,
      maxPrice,
      minRating,
      sort = 'newest',
      inStock,
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { status: 'ACTIVE', vendor: { status: 'APPROVED' } };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { tags: { has: search } },
      ];
    }
    if (categoryId) where.categoryId = categoryId;
    if (minPrice || maxPrice) {
      where.priceInCents = {};
      if (minPrice) where.priceInCents.gte = Math.round(parseFloat(minPrice) * 100);
      if (maxPrice) where.priceInCents.lte = Math.round(parseFloat(maxPrice) * 100);
    }
    if (minRating) where.rating = { gte: parseFloat(minRating) };
    if (inStock === 'true') where.stock = { gt: 0 };

    let orderBy = {};
    switch (sort) {
      case 'price_asc': orderBy = { priceInCents: 'asc' }; break;
      case 'price_desc': orderBy = { priceInCents: 'desc' }; break;
      case 'popular': orderBy = { ratingCount: 'desc' }; break;
      default: orderBy = { createdAt: 'desc' };
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy,
        include: {
          category: { select: { id: true, name: true } },
          vendor: { select: { id: true, businessName: true } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({ products, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
  } catch (err) {
    next(err);
  }
}

// ─── Public: Get Single Product ───────────────────────────────────────────────
async function getProduct(req, res, next) {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        vendor: {
          select: {
            id: true,
            businessName: true,
            description: true,
            logo: true,
            _count: { select: { products: true } },
          },
        },
        reviews: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { id: true, name: true, avatar: true } } },
        },
        variants: true,
      },
    });

    if (!product || product.status === 'ARCHIVED') throw createError('Product not found', 404);
    res.json({ product });
  } catch (err) {
    next(err);
  }
}

// ─── Get Featured Products ────────────────────────────────────────────────────
async function getFeaturedProducts(req, res, next) {
  try {
    const products = await prisma.product.findMany({
      where: { status: 'ACTIVE', vendor: { status: 'APPROVED' }, stock: { gt: 0 } },
      orderBy: [{ rating: 'desc' }, { ratingCount: 'desc' }],
      take: 8,
      include: {
        category: { select: { id: true, name: true } },
        vendor: { select: { id: true, businessName: true } },
      },
    });
    res.json({ products });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createProduct,
  updateProduct,
  deleteProduct,
  getMyProducts,
  listProducts,
  getProduct,
  getFeaturedProducts,
};
