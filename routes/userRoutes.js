const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
    getProfile,
    updateProfile,
    freezeAccount,
    deleteAccount,
    getAllUsers,
    adminUpdateUser,
    searchUsers,
    getUserProfileById
} = require('../controllers/userController');

const router = express.Router();

// Özel ve Arama Rotaları (Dinamik ID'den önce olmalı)
router.get('/search', protect, searchUsers);
router.get('/all', protect, getAllUsers);

// Bireysel Profil Rotaları
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.put('/freeze', protect, freezeAccount);
router.delete('/delete', protect, deleteAccount);

// Dinamik ID Rotaları
router.get('/:id/profile', protect, getUserProfileById);
router.put('/:id', protect, adminUpdateUser);

module.exports = router;