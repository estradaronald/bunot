const router = require('express').Router();
const draw = require('../controller/drawController');
const requireAuth = require('../middleware/authMiddleware');
router.get('/mine', requireAuth, draw.getMyDraw);
router.get('/wishlist', requireAuth, draw.getMyWishlist);
router.put('/wishlist', requireAuth, draw.updateMyWishlist);
router.post('/bunot', requireAuth, draw.draw);
module.exports = router;
