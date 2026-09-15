const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Etkinlik başlığı zorunludur'],
            trim: true,
        },
        description: {
            type: String,
            required: [true, 'Etkinlik açıklaması zorunludur'],
        },
        date: {
            type: Date,
            required: [true, 'Etkinlik tarihi zorunludur'],
        },
        time: {
            type: String,
            required: true, // veya isteğe bağlı yapabilirsin
        },
        location: {
            type: String,
            required: [true, 'Konum zorunludur'],
        },
        // Hangi kullanıcının oluşturduğunu User modeline bağlayarak tutuyoruz
        user: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);