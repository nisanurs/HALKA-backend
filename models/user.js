const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "Kullanıcı adı giriniz"],
      unique: true,
      trim: true,
      match: [/^[a-zA-Z0-9_.]+$/, "Kullanıcı adı sadece harf, rakam, alt çizgi ve nokta içerebilir."],
    },
    email: {
      type: String,
      required: [true, "Lütfen geçerli bir mail giriniz"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Şifre giriniz"],
      minlength: [6, "Şifre en az 6 karakter olmalıdır"],
    },
    avatar: { type: String, default: "" },
    bio: { type: String, maxlength: [200], default: "" },
    interests: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },

    // --- YENİ EKLENEN DOĞRULAMA ALANLARI ---
    isVerified: {
      type: Boolean,
      default: false, // İlk kayıt olduğunda false olacak
    },
    verificationCode: {
      type: String,
    },
    verificationCodeExpire: {
      type: Date,
    },
  },
  { timestamps: true }
);
module.exports = mongoose.models.User || mongoose.model('User', userSchema);