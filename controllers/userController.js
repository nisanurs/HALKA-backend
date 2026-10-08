const User = require('../models/User');
const Event = require('../models/Event');

// 1. Hesabı Dondur (Freeze)
const freezeAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    await User.findByIdAndUpdate(userId, { isActive: false });
    res.status(200).json({ message: 'Hesabınız donduruldu. Tekrar giriş yaparak aktifleştirebilirsiniz.' });
  } catch (error) {
    res.status(500).json({ message: 'Hesap dondurulamadı.', error: error.message });
  }
};

// 2. Hesabı ve Oluşturduğu Etkinlikleri Tamamen Sil (Cascade Delete)
const deleteAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    await Event.deleteMany({ user: userId });
    await User.findByIdAndDelete(userId);
    res.status(200).json({ message: 'Hesabınız ve tüm verileriniz kalıcı olarak silindi.' });
  } catch (error) {
    res.status(500).json({ message: 'Hesap silinirken bir hata oluştu.', error: error.message });
  }
};

// 3. Kullanıcı profilini getir
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: 'Profil bilgileri alınamadı', error: error.message });
  }
};

// 4. Profil Güncelle
const updateProfile = async (req, res) => {
  try {
    const { username, bio, avatar, interests } = req.body;
    const userId = req.user.id;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        ...(username && { username }),
        ...(bio !== undefined && { bio }),
        ...(avatar !== undefined && { avatar }),
        ...(interests !== undefined && { interests })
      },
      { returnDocument: 'after', runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }

    res.status(200).json({
      message: 'Profiliniz başarıyla güncellendi!',
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({ message: 'Profil güncellenemedi', error: error.message });
  }
};

// 5. Tüm kullanıcıları listele
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: 'Kullanıcılar getirilemedi', error: error.message });
  }
};

// 6. Belirli bir kullanıcıyı düzenle
const adminUpdateUser = async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    }).select('-password');

    if (!updatedUser) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }

    res.status(200).json({ message: 'Kullanıcı başarıyla güncellendi', user: updatedUser });
  } catch (error) {
    res.status(500).json({ message: 'Kullanıcı güncellenemedi', error: error.message });
  }
};

// 7. Kullanıcıları ara (İsme veya biyografiye göre)
const searchUsers = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(200).json([]);
    }

    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { bio: { $regex: query, $options: 'i' } }
      ]
    }).select('-password');

    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: 'Kullanıcı aranamadı', error: error.message });
  }
};

// 8. Belirli bir kullanıcının profilini ve etkinliklerini getir
const getUserProfileById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'Kullanıcı bulunamadı.' });
    }

    const events = await Event.find({ user: user._id }).sort({ date: 1 });

    res.status(200).json({
      user,
      events,
      eventCount: events.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Kullanıcı profili getirilemedi', error: error.message });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  freezeAccount,
  deleteAccount,
  getAllUsers,
  adminUpdateUser,
  searchUsers,
  getUserProfileById
};