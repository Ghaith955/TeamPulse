const router = require('express').Router();
const wrap = require('../utils/wrap');
const { auth } = require('../middleware/auth');
const c = require('../controllers/dashboardController');

router.get('/', auth, wrap(c.stats));

module.exports = router;
