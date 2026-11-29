import api from './api';

export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  getMe: () => api.get('/auth/me'),
};

export const userService = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.patch('/users/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: (data) => api.patch('/users/change-password', data),
};

export const vendorService = {
  upsertProfile: (data) => api.post('/vendors/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getProfile: () => api.get('/vendors/profile'),
  getStats: () => api.get('/vendors/stats'),
  getOrders: (params) => api.get('/vendors/orders', { params }),
  getPayouts: () => api.get('/vendors/payouts'),
  markShipped: (orderId) => api.patch(`/vendors/orders/${orderId}/ship`),
  getPublicProfile: (id) => api.get(`/vendors/${id}/public`),
};

export const productService = {
  list: (params) => api.get('/products', { params }),
  getFeatured: () => api.get('/products/featured'),
  getOne: (id) => api.get(`/products/${id}`),
  getMyProducts: (params) => api.get('/products/vendor/mine', { params }),
  create: (data) => api.post('/products', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/products/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/products/${id}`),
};

export const categoryService = {
  list: () => api.get('/categories'),
};

export const cartService = {
  validate: (items) => api.post('/cart/validate', { items }),
};

export const orderService = {
  getAll: (params) => api.get('/orders', { params }),
  getOne: (id) => api.get(`/orders/${id}`),
  confirmDelivery: (id) => api.patch(`/orders/${id}/confirm-delivery`),
  requestRefund: (id, reason) => api.post(`/orders/${id}/refund`, { reason }),
  cancel: (id) => api.patch(`/orders/${id}/cancel`),
};

export const paymentService = {
  createIntent: (data) => api.post('/payments/create-intent', data),
  confirm: (orderId) => api.post(`/payments/confirm/${orderId}`),
  confirmSandbox: (orderId) => api.post(`/payments/confirm-sandbox/${orderId}`),
  getStatus: (orderId) => api.get(`/payments/status/${orderId}`),
};

export const reviewService = {
  add: (productId, data) => api.post(`/reviews/${productId}`, data),
  list: (productId, params) => api.get(`/reviews/${productId}`, { params }),
};

export const notificationService = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getVendors: (params) => api.get('/admin/vendors', { params }),
  updateVendorStatus: (id, data) => api.patch(`/admin/vendors/${id}/status`, data),
  getOrders: (params) => api.get('/admin/orders', { params }),
  getDisputes: (params) => api.get('/admin/disputes', { params }),
  resolveDispute: (id, data) => api.patch(`/admin/disputes/${id}/resolve`, data),
  getProducts: (params) => api.get('/admin/products', { params }),
  updateProductStatus: (id, data) => api.patch(`/admin/products/${id}/status`, data),
  getPayouts: (params) => api.get('/admin/payouts', { params }),
  approvePayout: (id) => api.patch(`/admin/payouts/${id}/approve`),
  getTransactions: (params) => api.get('/admin/transactions', { params }),
};
