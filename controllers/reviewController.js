const Review = require('../models/Review');
const Event = require('../models/Event');

// 1. Belirli bir etkinliğe yorum ve puan ekle (Korumalı rota)
const addReview = async (req, res) => {
    try {
        const { text, rating } = req.body;
        const eventId = req.params.eventId;

        // Etkinlik gerçekten var mı kontrol et
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ message: 'Etkinlik bulunamadı!' });
        }

        // Aynı kullanıcı bu etkinliğe daha önce yorum yapmış mı kontrol edebiliriz (İsteğe bağlı ama şık olur)
        const existingReview = await Review.findOne({ event: eventId, user: req.user.id });
        if (existingReview) {
            return res.status(400).json({ message: 'Bu etkinliğe zaten bir yorum yaptınız.' });
        }

        const review = await Review.create({
            text,
            rating,
            event: eventId,
            user: req.user.id, // Middleware'den gelen giriş yapmış kullanıcının ID'si
        });

        res.status(201).json({
            message: 'Yorumunuz başarıyla eklendi!',
            review,
        });
    } catch (error) {
        res.status(500).json({ message: 'Yorum eklenemedi', error: error.message });
    }
};

// 2. Belirli bir etkinliğin tüm yorumlarını getir (Herkese açık)
const getEventReviews = async (req, res) => {
    try {
        const eventId = req.params.eventId;

        const reviews = await Review.find({ event: eventId })
            .populate('user', 'username') // Yorumu yapan kullanıcının sadece adı gelsin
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

    review = await Review.findByIdAndUpdate(req.params.reviewId, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      message: 'Yorum başarıyla güncellendi!',
      review,
    });
  } catch (error) {
    res.status(500).json({ message: 'Yorum güncellenemedi', error: error.message });
  }
};

// 4. Yorumu Sil (Sadece yorumu yazan kullanıcı veya etkinliğin sahibi)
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