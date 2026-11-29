const { verifyAccessToken } = require('../utils/jwt');
const prisma = require('../utils/prisma');
const { createError } = require('./error.middleware');

/**
 * Authenticate the request via Bearer token.
 * Attaches req.user = { id, email, role, vendorProfile }
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw createError('No token provided', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { vendorProfile: true },
    });

    if (!user) throw createError('User not found', 401);

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Authorize specific roles.
 * Usage: authorize('ADMIN', 'VENDOR')
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(createError('Not authenticated', 401));
    if (!roles.includes(req.user.role)) {
      return next(createError('Forbidden: insufficient permissions', 403));
    }
    next();
  };
}

/**
 * Ensure the vendor is approved.
 */
function requireApprovedVendor(req, res, next) {
  const vendor = req.user?.vendorProfile;
  if (!vendor) return next(createError('Vendor profile not found', 403));
  if (vendor.status !== 'APPROVED') {
    return next(createError('Vendor account is not yet approved', 403));
  }
  next();
}

module.exports = { authenticate, authorize, requireApprovedVendor };
