const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
    {
        text: {
            type: String,
            required: [true, 'Yorum metni boş olamaz'],
            trim: true,
        },
        rating: {
            type: Number,
            required: [true, 'Lütfen bir puan verin'],
            min: 1,
            max: 5,
        },
        event: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'Event',
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            ref: 'User',
        },
    },
    { timestamps: true }
);

module.exports = mongoose.models.Review || mongoose.model('Review', reviewSchema);