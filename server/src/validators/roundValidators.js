const { body } = require('express-validator');

function rules({ partial }) {
  const req = (chain, msg) => (partial ? chain.optional() : chain.notEmpty().withMessage(msg));
  return [
    req(body('date'), 'Date is required').isISO8601().withMessage('Date must be a valid date').toDate(),
    req(body('type').trim(), 'Type is required')
      .isLength({ max: 100 }).withMessage('Type must be at most 100 characters'),
    body('outcome').optional({ values: 'falsy' }).trim()
      .isLength({ max: 200 }).withMessage('Outcome must be at most 200 characters'),
  ];
}

module.exports = {
  roundCreateRules: rules({ partial: false }),
  roundUpdateRules: rules({ partial: true }),
};
