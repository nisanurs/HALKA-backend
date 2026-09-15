const express = require('express');
const {
    addReview,
    getEventReviews,
    updateReview,
    deleteReview
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router({ mergeParams: true });

router.get('/', getEventReviews);
router.post('/', protect, addReview);

// Yeni eklenenler (:reviewId parametresi ile)
router.put('/:reviewId', protect, updateReview);
router.delete('/:reviewId', protect, deleteReview);


module.exports = router;