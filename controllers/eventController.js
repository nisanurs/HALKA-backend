const Event = require('../models/Event');
const User = require('../models/User');

// Tüm etkinlikleri getir (Herkese açık)
const getEvents = async (req, res) => {
    try {
        const events = await Event.find().populate('user', 'username email');
        res.status(200).json(events);
    } catch (error) {
        res.status(500).json({ message: 'Sunucu hatası', error: error.message });
    }
};

// Yeni etkinlik oluştur (Sadece korumalı rotalarda çalışacak)
const createEvent = async (req, res) => {
    try {
        const { title, description, date, time, location } = req.body;

        // --- TARİH KONTROLÜ ---
        if (date) {
            const eventDate = new Date(date);
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            if (eventDate < today) {
                return res.status(400).json({ message: 'Geçmiş bir tarihe etkinlik oluşturamazsın.' });
            }
        }
        // -----------------------------

        const event = await Event.create({
            title,
            description,
            date,
            time, // <-- Etkinlik saati kaydediliyor
            location,
            user: req.user.id, // Middleware'den gelen giriş yapmış kullanıcının ID'si
        });

        res.status(201).json({
            message: 'Etkinlik başarıyla oluşturuldu!',
            event,
        });
    } catch (error) {
        res.status(500).json({ message: 'Etkinlik oluşturulamadı', error: error.message });
    }
};

// 1. Belirli bir etkinliği ID'sine göre getir (Herkese açık)
const getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id).populate('user', 'username email');

        if (!event) {
            return res.status(404).json({ message: 'Etkinlik bulunamadı!' });
        }

        res.status(200).json(event);
    } catch (error) {
        res.status(500).json({ message: 'Sunucu hatası', error: error.message });
    }
};

// 2. Etkinliği sil (Sadece giriş yapmış ve o etkinliğin sahibi olan kullanıcı silebilir)
const deleteEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({ message: 'Etkinlik bulunamadı!' });
        }

        // Etkinliği oluşturan kullanıcı ile şu an istek atan kullanıcı aynı mı diye kontrol ediyoruz
        if (event.user.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Bu etkinliği silmeye yetkiniz yok!' });
        }

        await event.deleteOne();

        res.status(200).json({ message: 'Etkinlik başarıyla silindi.' });
    } catch (error) {
        res.status(500).json({ message: 'Etkinlik silinemedi', error: error.message });
    }
};

// Etkinliği güncelle (Sadece giriş yapmış ve o etkinliğin sahibi olan kullanıcı güncelleyebilir)
const updateEvent = async (req, res) => {
    try {
        let event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({ message: 'Etkinlik bulunamadı!' });
        }

        // Sahibi mi kontrolü
        if (event.user.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Bu etkinliği güncellemeye yetkiniz yok!' });
        }

        // Eğer güncelleme sırasında tarih gönderiliyorsa onu da kontrol edelim
        if (req.body.date) {
            const eventDate = new Date(req.body.date);
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            if (eventDate < today) {
                return res.status(400).json({ message: 'Geçmiş bir tarihe etkinlik güncelleyemezsin.' });
            }
        }

        // Etkinliği güncelle ve güncel halini geri döndür (new: true)
        event = await Event.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true, // Şema kurallarını güncelleme sırasında da kontrol et
        });

        res.status(200).json({
            message: 'Etkinlik başarıyla güncellendi!',
            event,
        });
    } catch (error) {
        res.status(500).json({ message: 'Etkinlik güncellenemedi', error: error.message });
    }
};

module.exports = { getEvents, createEvent, getEventById, deleteEvent, updateEvent };