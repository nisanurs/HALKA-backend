const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
    // Gmail veya başka bir SMTP sağlayıcısı (örn. Mailtrap, Sendgrid vb.)
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER, // Senin mail adresin (.env içine yazacağız)
            pass: process.env.EMAIL_PASS, // Google Uygulama Şifresi (App Password)
        },
    });

    const mailOptions = {
        from: `"Halka Etkinlik" <${process.env.EMAIL_USER}>`,
        to: options.email,
        subject: options.subject,
        html: options.html,
    };

    await transporter.sendMail(mailOptions);
};

module.exports = sendEmail;