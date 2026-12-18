const express = require('express');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParam } = require('../validators/commonValidators');
const { createRules, updateRules, listRules } = require('../validators/applicationValidators');
const { roundCreateRules } = require('../validators/roundValidators');
const ctrl = require('../controllers/applicationController');
const rounds = require('../controllers/roundController');

const router = express.Router();
router.use(auth);

router.get('/', listRules, validate, ctrl.list);
router.post('/', createRules, validate, ctrl.create);
router.get('/:id', idParam, validate, ctrl.getOne);
router.patch('/:id', idParam, updateRules, validate, ctrl.update);
router.delete('/:id', idParam, validate, ctrl.remove);

// Rounds nested under their application
router.get('/:id/rounds', idParam, validate, rounds.listForApplication);
router.post('/:id/rounds', idParam, roundCreateRules, validate, rounds.createForApplication);

module.exports = router;
