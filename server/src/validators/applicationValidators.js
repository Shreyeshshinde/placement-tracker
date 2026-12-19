const { body, query } = require('express-validator');
const { STATUSES } = require('../models/Application');

const SORT_FIELDS = ['createdAt', 'appliedDate', 'deadline', 'company', 'status', 'ctc'];

// deadline >= appliedDate when both arrive in the same request. On update,
// the model hook also compares against the stored value.
const deadlineAfterApplied = body('deadline').custom((deadline, { req }) => {
  const applied = req.body.appliedDate;
  if (deadline && applied && new Date(deadline) < new Date(applied)) {
    throw new Error('Deadline must be on or after the applied date');
  }
  return true;
});

function fieldRules({ partial }) {
  // On update a required field may be omitted, but if it is sent it must not be empty.
  const required = (chain, msg) => (partial ? chain.optional() : chain).notEmpty().withMessage(msg);
  const opt = { values: 'falsy' };
  return [
    required(body('company').trim(), 'Company is required')
      .isLength({ max: 100 }).withMessage('Company must be at most 100 characters'),
    required(body('role').trim(), 'Role is required')
      .isLength({ max: 100 }).withMessage('Role must be at most 100 characters'),
    body('location').optional(opt).trim().isLength({ max: 100 }).withMessage('Location must be at most 100 characters'),
    body('ctc').optional(opt).isFloat({ min: 0 }).withMessage('CTC must be a non-negative number').toFloat(),
    body('appliedDate').optional(opt).isISO8601().withMessage('Applied date must be a valid date').toDate(),
    body('deadline').optional(opt).isISO8601().withMessage('Deadline must be a valid date').toDate(),
    deadlineAfterApplied,
    body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
    body('jobLink').optional(opt).trim()
      .isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('Job link must be a valid http(s) URL'),
    body('notes').optional(opt).trim().isLength({ max: 2000 }).withMessage('Notes must be at most 2000 characters'),
  ];
}

const createRules = fieldRules({ partial: false });
const updateRules = fieldRules({ partial: true });

const listRules = [
  query('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
  query('q').optional().trim().isLength({ max: 100 }),
  query('sort').optional().matches(new RegExp(`^-?(${SORT_FIELDS.join('|')})$`))
    .withMessage(`Sort must be one of: ${SORT_FIELDS.join(', ')} (prefix - for descending)`),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be >= 1').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100').toInt(),
];

module.exports = { createRules, updateRules, listRules };
