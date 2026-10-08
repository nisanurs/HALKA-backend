const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
    {
        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Event',
            required: true,
        },
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        text: {
            type: String,
            required: [true, 'Mesaj boş olamaz'],
            trim: true,
            maxlength: [500, 'Mesaj en fazla 500 karakter olabilir'],
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Message', messageSchema);