const Review = require('../models/Review');
const Event = require('../models/Event');

// 1. Belirli bir etkinliğe puan ve opsiyonel yorum ekle/güncelle (Katılım ve Tarih Korumalı)
const addReview = async (req, res) => {
  try {
    const { text, rating } = req.body;
    const eventId = req.params.eventId;
    const userId = req.user.id;

    if (!rating) {
      return res.status(400).json({ message: 'Lütfen en azından bir yıldız (rating) verin!' });
    }

    // Etkinlik var mı kontrol et
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Etkinlik bulunamadı!' });
    }

    // --- 1. KURAL: Etkinliğe katılmamış biri değerlendirme yapamaz! ---
    const isAttending = event.attendees.some(
      (attendeeId) => attendeeId.toString() === userId
    );

    if (!isAttending) {
      return res.status(403).json({
        message: 'Bu etkinliği değerlendirmek için önce etkinliğe katılmalısın!'
      });
    }

    // --- 2. KURAL: Etkinlik tarihi henüz gelmediyse değerlendirme yapılamaz! ---
    if (event.date) {
      const eventDate = new Date(event.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (eventDate > today) {
        return res.status(400).json({
          message: 'Henüz gerçekleşmemiş bir etkinlik için değerlendirme yapamazsın.'
        });
      }
    }

    // Kullanıcı daha önce puan/yorum verdiyse günceller, vermediyse yeni oluşturur (Upsert mantığı)
    const review = await Review.findOneAndUpdate(
      { event: eventId, user: userId },
      {
        rating,
        text: text || '' // Yorum zorunlu değil, boş bırakılabilir
      },
      {
        returnDocument: 'after',
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    ).populate('user', 'username avatar');

    res.status(200).json({
      message: 'Değerlendirmeniz başarıyla kaydedildi!',
      review,
    });
  } catch (error) {
    console.error('Review Hatası:', error);
    res.status(500).json({ message: 'Yorum eklenemedi', error: error.message });
  }
};

// 2. Belirli bir etkinliğin tüm yorumlarını getir (Avatar destekli)
const getEventReviews = async (req, res) => {
  try {
    const eventId = req.params.eventId;

    const reviews = await Review.find({ event: eventId })
      .populate('user', 'username avatar') // <-- Kullanıcı adı ve avatarı birlikte getiriyoruz!
      .sort({ createdAt: -1 }); // En yeni yorum en üstte çıksın

    res.status(200).json({
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    res.status(500).json({ message: 'Yorumlar getirilemedi', error: error.message });
  }
};

// 3. Yorumu Güncelle (Sadece yorumu yazan kullanıcı)
const updateReview = async (req, res) => {
  try {
    let review = await Review.findById(req.params.reviewId);

    if (!review) {
      return res.status(404).json({ message: 'Yorum bulunamadı!' });
    }

    // Yorumun sahibi mi kontrolü
    if (review.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Bu yorumu güncellemeye yetkiniz yok!' });
    }

    review = await Review.findByIdAndUpdate(
      req.params.reviewId,
      req.body,
      {
        returnDocument: 'after',
        runValidators: true,
      }
    ).populate('user', 'username avatar');

    res.status(200).json({
      message: 'Yorum başarıyla güncellendi!',
      review,
    });
  } catch (error) {
    res.status(500).json({ message: 'Yorum güncellenemedi', error: error.message });
  }
};

// 4. Yorumu Sil (Sadece yorumu yazan kullanıcı)
const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.reviewId);

    if (!review) {
      return res.status(404).json({ message: 'Yorum bulunamadı!' });
    }

    // Yorumun sahibi mi kontrolü
    if (review.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Bu yorumu silmeye yetkiniz yok!' });
    }

    await review.deleteOne();

    res.status(200).json({ message: 'Yorum başarıyla silindi.' });
  } catch (error) {
    res.status(500).json({ message: 'Yorum silinemedi', error: error.message });
  }
};

module.exports = { addReview, getEventReviews, updateReview, deleteReview };