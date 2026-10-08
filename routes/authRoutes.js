const express = require('express');

const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
const { registerUser, verifyEmail, resendVerificationCode, loginUser } = require('../controllers/authController');


//POST istegi geldiginde calistirilacak fonksiyonlar
router.post('/register', registerUser);
router.post('/verify-email', verifyEmail);
router.post('/login', loginUser);
router.get('/me', protect, (req, res) => {
  res.json({
    message: 'VIP kartın onaylandı.',
    user: req.user // Token'ın içinden çıkan kullanıcı bilgileri
  });
});

router.post('/resend-code', resendVerificationCode); // <-- yeni



module.exports = router;