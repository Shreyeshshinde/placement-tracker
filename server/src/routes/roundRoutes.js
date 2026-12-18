const express = require('express');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/commonValidators');
const { roundUpdateRules } = require('../validators/roundValidators');
const ctrl = require('../controllers/roundController');

const router = express.Router();
router.use(auth);

router.get('/:id', idParam, validate, ctrl.getOne);
router.patch('/:id', idParam, roundUpdateRules, validate, ctrl.update);
router.delete('/:id', idParam, validate, ctrl.remove);

module.exports = router;
