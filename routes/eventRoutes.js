const express = require('express');
const {getEvents, createEvent,getEventById, deleteEvent, updateEvent} = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Herkesin erişebildiği rotalar
router.get('/', getEvents);
router.get('/:id', getEventById);

// Sadece giriş yapmış (korumalı) kullanıcıların erişebildiği rotalar
router.post('/', protect, createEvent);
router.delete('/:id', protect, deleteEvent);
router.put('/:id', protect, updateEvent);

module.exports = router;