const prisma = require('../utils/prisma');
const { createError } = require('../middlewares/error.middleware');

async function getCategories(req, res, next) {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const { name, slug } = req.body;
    if (!name || !slug) throw createError('name and slug are required', 400);

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        image: req.file ? `/uploads/${req.user.id}/${req.file.filename}` : null,
      },
    });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getCategories, createCategory, deleteCategory };
