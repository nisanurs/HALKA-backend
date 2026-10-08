const Event = require('../models/Event');
const User = require('../models/User');

// Tüm etkinlikleri getir (Sıralama filtresi destekli: upcoming, newest, popular)
const getEvents = async (req, res) => {
    try {
        const { sort } = req.query; // Örn: ?sort=upcoming, ?sort=newest, ?sort=popular

        if (sort === 'popular') {
            // En popüler (Katılımcı sayısı en çok olan)
            const events = await Event.aggregate([
                {
                    $addFields: {
                        attendeeCount: { $size: { $ifNull: ["$attendees", []] } }
                    }
                },
                { $sort: { attendeeCount: -1 } },
                {
                    $lookup: {
                        from: "users",
                        localField: "user",
                        foreignField: "_id",
                        as: "user"
                    }
                },
                { $unwind: "$user" },
                {
                    $project: {
                        "user.password": 0,
                        "user.verificationCode": 0,
                        "user.verificationCodeExpire": 0
                    }
                }
            ]);
            return res.status(200).json(events);
        }

        let query = Event.find().populate('user', 'username email avatar');

        if (sort === 'newest') {
            // En yeni oluşturulanlar
            query = query.sort({ createdAt: -1 });
        } else {
            // Varsayılan ve 'upcoming': En yakın tarihli etkinlikler
            query = query.sort({ date: 1 });
        }

        const events = await query;
        res.status(200).json(events);
    } catch (error) {
        res.status(500).json({ message: 'Sunucu hatası', error: error.message });
    }
};

// Yeni etkinlik oluştur (Sadece korumalı rotalarda çalışacak)
const createEvent = async (req, res) => {
    try {
        const { title, description, date, time, location } = req.body;

        // --- TARİH VE SAAT KONTROLÜ ---
        if (date && time) {
            const [hours, minutes] = time.split(':');
            const eventDateTime = new Date(date);
            eventDateTime.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);

            const now = new Date();

            if (eventDateTime < now) {
                return res.status(400).json({ message: 'Geçmiş bir tarihe veya saate etkinlik oluşturamazsın.' });
            }
        }

        const event = await Event.create({
            title,
            description,
            date,
            time,
            location,
            user: req.user.id,
        });

        res.status(201).json({
            message: 'Etkinlik başarıyla oluşturuldu!',
            event,
        });
    } catch (error) {
        res.status(500).json({ message: 'Etkinlik oluşturulamadı', error: error.message });
    }
};

// 1. Belirli bir etkinliği ID'sine göre getir (Avatar destekli)
const getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id)
            .populate('user', 'username email avatar')
            .populate('attendees', 'username email avatar');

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

        if (event.user.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Bu etkinliği silmeye yetkiniz yok!' });
        }

        await event.deleteOne();

        res.status(200).json({ message: 'Etkinlik başarıyla silindi.' });
    } catch (error) {
        res.status(500).json({ message: 'Etkinlik silinemedi', error: error.message });
    }
};

// Etkinliği güncelle
const updateEvent = async (req, res) => {
    try {
        let event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({ message: 'Etkinlik bulunamadı!' });
        }

        if (event.user.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Bu etkinliği güncellemeye yetkiniz yok!' });
        }

        if (req.body.date && req.body.time) {
            const [hours, minutes] = req.body.time.split(':');
            const eventDateTime = new Date(req.body.date);
            eventDateTime.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);

            const now = new Date();

            if (eventDateTime < now) {
                return res.status(400).json({ message: 'Geçmiş bir tarihe etkinlik güncelleyemezsin.' });
            }
        }

        event = await Event.findByIdAndUpdate(req.params.id, req.body, {
            returnDocument: 'after',
            runValidators: true,
        });

        res.status(200).json({
            message: 'Etkinlik başarıyla güncellendi!',
            event,
        });
    } catch (error) {
        res.status(500).json({ message: 'Etkinlik güncellenemedi', error: error.message });
    }
};

// Katıl / Katılmaktan Vazgeç (Toggle RSVP)
const toggleRsvp = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({ message: 'Etkinlik bulunamadı!' });
        }

        if (event.date) {
            const eventDate = new Date(event.date);
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            if (eventDate < today) {
                return res.status(400).json({ message: 'Geçmiş etkinliklere katılamazsın.' });
            }
        }

        if (!event.attendees) {
            event.attendees = [];
        }

        const userId = req.user.id;
        const isAttending = event.attendees.some(
            (attendeeId) => attendeeId.toString() === userId
        );

        let updatedEvent;

        if (isAttending) {
            updatedEvent = await Event.findByIdAndUpdate(
                req.params.id,
                { $pull: { attendees: userId } },
                { returnDocument: 'after' }
            )
                .populate('user', 'username email avatar')
                .populate('attendees', 'username email avatar');
        } else {
            updatedEvent = await Event.findByIdAndUpdate(
                req.params.id,
                { $addToSet: { attendees: userId } },
                { returnDocument: 'after' }
            )
                .populate('user', 'username email avatar')
                .populate('attendees', 'username email avatar');
        }

        res.status(200).json({
            message: isAttending ? 'Etkinlikten katılımınız kaldırıldı.' : 'Etkinliğe başarıyla katıldınız!',
            event: updatedEvent,
        });
    } catch (error) {
        console.error('RSVP Controller Hatası:', error);
        res.status(500).json({ message: 'İşlem gerçekleştirilemedi', error: error.message });
    }
};

module.exports = { getEvents, createEvent, getEventById, deleteEvent, updateEvent, toggleRsvp };