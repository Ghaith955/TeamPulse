const router = require('express').Router();
const wrap = require('../utils/wrap');
const { auth } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimit');
const c = require('../controllers/authController');

router.post('/login', loginLimiter, wrap(c.login));
router.post('/logout', c.logout);
router.get('/me', auth, wrap(c.me));

module.exports = router;
