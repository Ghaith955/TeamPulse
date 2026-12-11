const router = require('express').Router();
const wrap = require('../utils/wrap');
const { auth } = require('../middleware/auth');
const c = require('../controllers/leaveController');

router.use(auth);
router.get('/', wrap(c.list));
router.post('/', wrap(c.create));
router.patch('/:id/status', wrap(c.setStatus));
router.delete('/:id', wrap(c.remove));

module.exports = router;
