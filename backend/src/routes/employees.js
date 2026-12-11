const router = require('express').Router();
const wrap = require('../utils/wrap');
const { auth } = require('../middleware/auth');
const c = require('../controllers/employeeController');

router.use(auth); // every employee route needs the HR session
router.get('/', wrap(c.list));
router.get('/:id', wrap(c.getOne));
router.post('/', wrap(c.create));
router.put('/:id', wrap(c.update));
router.delete('/:id', wrap(c.remove));

module.exports = router;
