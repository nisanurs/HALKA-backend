const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const userRoutes = require('./routes/userRoutes');
const Message = require('./models/Message'); // <-- Message modelini ekledik

dotenv.config();
connectDB();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Rotalar
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/events/:eventId/reviews', reviewRoutes);
app.use('/api/users', userRoutes);

app.get('/', (req, res) => {
    res.json({ message: 'EventMeet API çalışıyor 🚀' });
});

// --- SOCKET.IO & DB ENTEGRELİ SOHBET ---
io.on('connection', (socket) => {
    console.log('Bir kullanıcı bağlandı:', socket.id);

    // Kullanıcı odaya girdiğinde MongoDB'den geçmiş mesajları yükle ve gönder
    socket.on('join_room', async (eventId) => {
        socket.join(eventId);
        console.log(`Kullanıcı ${eventId} nolu etkinlik odasına katıldı.`);

        try {
            const oldMessages = await Message.find({ event: eventId })
                .populate('sender', 'username avatar')
                .sort({ createdAt: 1 })
                .limit(50);
            socket.emit('load_old_messages', oldMessages);
        } catch (err) {
            console.error('Geçmiş mesajlar yüklenemedi:', err);
        }
    });

    // Mesaj gönderildiğinde MongoDB'ye kaydet ve odadakilere anında ilet
    socket.on('send_message', async (data) => {
        try {
            const newMessage = await Message.create({
                event: data.eventId,
                sender: data.sender._id,
                text: data.text,
            });

            // Gönderen kullanıcının adı ve avatarı görünsün diye populate ediyoruz
            const populatedMessage = await Message.findById(newMessage._id).populate('sender', 'username avatar');

            io.to(data.eventId).emit('receive_message', populatedMessage);
        } catch (err) {
            console.error('Mesaj veritabanına kaydedilemedi:', err);
        }
    });

    socket.on('disconnect', () => {
        console.log('Kullanıcı ayrıldı:', socket.id);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Sunucu ${PORT} portunda ayaklandı!`);
});