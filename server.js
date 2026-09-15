const express = require('express');
const cors = require('cors');

const dotenv = require('dotenv');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const reviewRoutes = require('./routes/reviewRoutes');


dotenv.config();
connectDB();

// 1. Önce app'i oluşturuyoruz (Express uygulamasını başlatıyoruz)
const app = express();
app.use(cors());
// 2. Sonrasında middleware ve rotaları ekliyoruz
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/events/:eventId/reviews', reviewRoutes);

app.get('/', (req, res) => {
    res.json({ message: 'EventMeet API çalışıyor 🚀' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Sunucu ${PORT} portunda ayaklandı!`);
});

