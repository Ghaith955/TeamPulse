const router = require('express').Router();
const wrap = require('../utils/wrap');
const { auth } = require('../middleware/auth');
const c = require('../controllers/attendanceController');

router.use(auth);
router.get('/', wrap(c.list));
router.post('/check-in', wrap(c.checkIn));
router.post('/check-out', wrap(c.checkOut));

module.exports = router;
