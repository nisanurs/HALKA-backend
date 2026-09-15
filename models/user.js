const mongoose = require('mongoose');

// Doğru Yerleşim:
const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "kullanıcı adı giriniz"],
      unique: true,
    },
    email: {
      type: String,
      required: [true, "lütfen gecerli bir mail giriniz"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "şifre giriniz"],
      minlength: [6, "şifre en az 6 karakter olmalıdır"],
    },
  },
  {
    timestamps: true, 
  }
);


// Eğer model daha önce oluşturulduysa onu kullan, yoksa yeniden oluştur
module.exports = mongoose.models.User || mongoose.model('User', userSchema);