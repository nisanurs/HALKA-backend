const express = require('express');
const { getEvents, createEvent, getEventById, deleteEvent, updateEvent, toggleRsvp } = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

// Herkesin erişebildiği rotalar
router.get('/', getEvents);
router.get('/:id', getEventById);

// Sadece giriş yapmış (korumalı) kullanıcıların erişebildiği rotalar
router.post('/', protect, createEvent);
router.delete('/:id', protect, deleteEvent);
router.put('/:id', protect, updateEvent);

// Burayı router.put yapıp sonunu /rsvp olarak güncelliyoruz
router.put('/:id/rsvp', protect, toggleRsvp);

module.exports = router;