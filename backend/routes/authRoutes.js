const router = require('express').Router();
const auth = require('../controller/authController');
const requireAuth = require('../middleware/authMiddleware');
router.post('/login', auth.login);
router.get('/me', requireAuth, auth.me);
router.post('/logout', requireAuth, auth.logout);
module.exports = router;
