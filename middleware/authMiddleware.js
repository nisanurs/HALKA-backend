const jwt = require('jsonwebtoken');

const protect = (req, res, next) => {
  let token;

  // İstek başlığında 'Authorization' var mı ve 'Bearer ' ile mi başlıyor diye bakıyoruz
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // "Bearer <token>" formatından sadece token kısmını alıyoruz
      token = req.headers.authorization.split(' ')[1];

      // Token'ı gizli anahtarımızla çözerken doğruluyoruz
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'gizli-anahtar-gecici');

      // Kullanıcı bilgilerini isteğin içine ekliyoruz ki sonraki adımlarda kullanalım
      req.user = decoded;
      
      next(); // Her şey yolunda, kapı açık, sıradaki fonksiyona geçebilirsin!
    } catch (error) {
      return res.status(401).json({ message: 'Yetkisiz erişim, token geçersiz!' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Yetkisiz erişim, token bulunamadı!' });
  }
};

module.exports = { protect };