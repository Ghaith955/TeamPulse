const router = require('express').Router();

router.use('/auth', require('./auth'));
router.use('/employees', require('./employees'));
router.use('/departments', require('./departments'));
router.use('/leaves', require('./leaves'));
router.use('/attendance', require('./attendance'));
router.use('/dashboard', require('./dashboard'));

module.exports = router;
