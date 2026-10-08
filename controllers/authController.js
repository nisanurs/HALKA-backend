const bcrypt = require('bcrypt');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const sendEmail = require('../config/sendEmail');

const CODE_EXPIRE_MS = 5 * 60 * 1000;   // 5 dakika
const RESEND_COOLDOWN_MS = 60 * 1000;    // 60 saniye

const generateCode = () => Math.floor(100000 + Math.random() * 900000).toString();

const verificationEmailHtml = (username, code, title = 'Hesap Doğrulama Kodun') => `
  <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #fdfbf7; color: #3b203a; border-radius: 10px;">
    <h2 style="color: #d9777f;">Merhaba, ${username}!</h2>
    <p>Hesabını aktif hale getirmek için doğrulama kodun:</p>
    <div style="background: #fff; padding: 15px; font-size: 24px; font-weight: bold; text-align: center; letter-spacing: 5px; border-radius: 8px; border: 1px solid #e2d9d2; margin: 20px 0;">
      ${code}
    </div>
    <p style="font-size: 12px; color: #777;">Bu kod 5 dakika süreyle geçerlidir.</p>
  </div>
`;

// 1. Kayıt Ol
const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const usernameRegex = /^[a-zA-Z0-9_.]+$/;
    if (!usernameRegex.test(username)) {
      return res.status(400).json({
        message: 'Kullanıcı adı sadece harf, rakam, alt çizgi (_) ve nokta (.) içerebilir, boşluk olamaz.'
      });
    }

    const existingMail = await User.findOne({ email });
    if (existingMail) {
      if (!existingMail.isVerified) {
        if (username !== existingMail.username) {
          const nameTakenByOther = await User.findOne({
            username,
            _id: { $ne: existingMail._id },
          });
          if (nameTakenByOther) {
            return res.status(400).json({ message: 'Bu kullanıcı adı zaten kullanımda.' });
          }
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const verificationCode = generateCode();
        const verificationCodeExpire = Date.now() + CODE_EXPIRE_MS;

        existingMail.username = username;
        existingMail.password = hashedPassword;
        existingMail.verificationCode = verificationCode;
        existingMail.verificationCodeExpire = verificationCodeExpire;
        await existingMail.save();

        await sendEmail({
          email: existingMail.email,
          subject: 'Halka - Yeni Hesap Doğrulama Kodun 🌸',
          html: verificationEmailHtml(username, verificationCode),
        });

        return res.status(200).json({
          message: 'Hesabın zaten mevcuttu ancak doğrulanmamıştı. Yeni bir doğrulama kodu gönderildi.',
          email: existingMail.email,
          needsVerification: true,
        });
      } else {
        return res.status(400).json({ message: 'Bu e-posta adresi zaten kullanımda.' });
      }
    }

    const existingNickname = await User.findOne({ username });
    if (existingNickname) {
      return res.status(400).json({ message: 'Bu kullanıcı adı zaten kullanımda.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const verificationCode = generateCode();
    const verificationCodeExpire = Date.now() + CODE_EXPIRE_MS;

    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
      isVerified: false,
      verificationCode,
      verificationCodeExpire,
    });

    await sendEmail({
      email: newUser.email,
      subject: 'Halka - Hesap Doğrulama Kodun 🌸',
      html: verificationEmailHtml(username, verificationCode, 'Aramıza Hoş Geldin'),
    });

    res.status(201).json({
      message: 'Kayıt başarılı! Lütfen e-postana gelen doğrulama kodunu gir.',
      email: newUser.email,
    });
  } catch (error) {
    res.status(500).json({ message: 'Hata oluştu', error: error.message });
  }
};

// 2. Kodu Onayla
const verifyEmail = async (req, res) => {
  try {
    const { email, code } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Bu hesap zaten doğrulanmış.' });
    }

    if (!user.verificationCode || !user.verificationCodeExpire) {
      return res.status(400).json({ message: 'Aktif bir doğrulama kodun yok. Lütfen yeni bir kod iste.' });
    }

    console.log('[DEBUG] DB kod:', user.verificationCode, '| Gelen kod:', code, '| Expire:', user.verificationCodeExpire, '| Şimdi:', new Date());
    const isCodeMatch = String(user.verificationCode).trim() === String(code).trim();
    const isExpired = user.verificationCodeExpire < Date.now();

    if (isExpired) {
      return res.status(400).json({
        message: 'Doğrulama kodunun süresi dolmuş. Lütfen yeni bir kod iste.',
        expired: true,
      });
    }

    if (!isCodeMatch) {
      return res.status(400).json({ message: 'Girdiğin kod hatalı. Lütfen tekrar kontrol et.' });
    }

    user.isVerified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpire = undefined;
    await user.save();

    const token = jwt.sign(
      { id: user._id, username: user.username },
      process.env.JWT_SECRET || 'gizli-anahtar-gecici',
      { expiresIn: '1d' }
    );

    res.status(200).json({
      message: 'Hesabın başarıyla doğrulandı!',
      token,
      user: { id: user._id, username: user.username, email: user.email }
    });
  } catch (error) {
    res.status(500).json({ message: 'Doğrulama sırasında hata oluştu', error: error.message });
  }
};

// 2b. Kodu Yeniden Gönder
const resendVerificationCode = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'E-posta adresi gerekli.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Bu hesap zaten doğrulanmış. Giriş yapabilirsin.' });
    }

    if (user.verificationCodeExpire) {
      const lastSentAt = user.verificationCodeExpire - CODE_EXPIRE_MS;
      const elapsed = Date.now() - lastSentAt;

      if (elapsed < RESEND_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({
          message: `Yeni kod istemek için lütfen ${waitSeconds} saniye bekle.`,
          waitSeconds,
        });
      }
    }

    const verificationCode = generateCode();
    const verificationCodeExpire = Date.now() + CODE_EXPIRE_MS;

    user.verificationCode = verificationCode;
    user.verificationCodeExpire = verificationCodeExpire;
    await user.save();

    await sendEmail({
      email: user.email,
      subject: 'Halka - Yeni Doğrulama Kodun 🌸',
      html: verificationEmailHtml(user.username, verificationCode),
    });

    res.status(200).json({
      message: 'Yeni doğrulama kodu e-postana gönderildi.',
      email: user.email,
      expiresInSeconds: CODE_EXPIRE_MS / 1000,
    });
  } catch (error) {
    res.status(500).json({ message: 'Kod gönderilirken hata oluştu', error: error.message });
  }
};

// 3. Giriş Yap
const loginUser = async (req, res) => {
  try {
    const { username, password } = req.body;

    const foundUser = await User.findOne({ username });
    if (!foundUser) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }

    if (!foundUser.isVerified) {
      return res.status(403).json({
        message: 'Lütfen önce e-posta adresini doğrula.',
        needsVerification: true,
        email: foundUser.email,
      });
    }

    const isMatch = await bcrypt.compare(password, foundUser.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Hatalı şifre.' });
    }

    if (!foundUser.isActive) {
      foundUser.isActive = true;
      await foundUser.save();
    }

    const token = jwt.sign(
      { id: foundUser._id, username: foundUser.username },
      process.env.JWT_SECRET || 'gizli-anahtar-gecici',
      { expiresIn: '1d' }
    );

    res.status(200).json({
      message: 'Giriş başarılı!',
      token,
      user: { id: foundUser._id, username: foundUser.username, email: foundUser.email }
    });
  } catch (error) {
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

module.exports = { registerUser, verifyEmail, resendVerificationCode, loginUser };