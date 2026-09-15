const express = require('express');
const { registerUser } = require('../controllers/authController');
const { loginUser } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

//POST istegi geldiginde calistirilacak fonksiyonlar
router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, (req, res) => {
  res.json({
    message: 'VIP kartın onaylandı.',
    user: req.user // Token'ın içinden çıkan kullanıcı bilgileri
  });
});

module.exports = router;