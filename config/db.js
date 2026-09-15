const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Bağlantısı Başarılı: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Veritabanı bağlantı hatası: ${error.message}`);
    process.exit(1); // Hata olursa sunucuyu durdur
  }
};

module.exports = connectDB;