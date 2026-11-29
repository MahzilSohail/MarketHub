const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, changePassword } = require('../controllers/user.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

router.get('/profile', authenticate, getProfile);
router.patch('/profile', authenticate, upload.single('avatar'), updateProfile);
router.patch('/change-password', authenticate, changePassword);

module.exports = router;
