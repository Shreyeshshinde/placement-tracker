const mongoose = require('mongoose');
require('./Round'); // registered so the cascade hooks can resolve it

const STATUSES = ['Applied', 'OA', 'Interview', 'Offer', 'Rejected'];
const DEADLINE_MESSAGE = 'Deadline must be on or after the applied date';

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    company: { type: String, required: [true, 'Company is required'], trim: true, maxlength: 100 },
    role: { type: String, required: [true, 'Role is required'], trim: true, maxlength: 100 },
    location: { type: String, trim: true, maxlength: 100 },
    ctc: { type: Number, min: [0, 'CTC cannot be negative'] },
    appliedDate: { type: Date, default: Date.now },
    deadline: { type: Date },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
      default: 'Applied',
    },
    jobLink: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

// One application per (user, company, role).
applicationSchema.index({ user: 1, company: 1, role: 1 }, { unique: true });
// Supports the dashboard's upcoming-deadline query.
applicationSchema.index({ user: 1, deadline: 1 });

function deadlineOk(appliedDate, deadline) {
  if (!appliedDate || !deadline) return true;
  return new Date(deadline).getTime() >= new Date(appliedDate).getTime();
}

// Create / save path.
applicationSchema.pre('validate', function checkDeadline() {
  if (!deadlineOk(this.appliedDate, this.deadline)) {
    this.invalidate('deadline', DEADLINE_MESSAGE, this.deadline);
  }
});

// Update path: the update may change only one of the two dates, so merge with
// the stored document before comparing.
applicationSchema.pre('findOneAndUpdate', async function checkDeadlineOnUpdate() {
  const update = this.getUpdate() || {};
  // Plain fields can sit at the top level while $set also exists (timestamps
  // add $set.updatedAt), so read both.
  const set = { ...update, ...(update.$set || {}) };
  // A deadline being removed counts as "no deadline", which is always valid.
  if (update.$unset && 'deadline' in update.$unset) set.deadline = null;
  if (!('appliedDate' in set) && !('deadline' in set)) return;

  const current = await this.model.findOne(this.getQuery()).select('appliedDate deadline').lean();
  if (!current) return; // controller turns "not found" into 404

  const appliedDate = 'appliedDate' in set ? set.appliedDate : current.appliedDate;
  const deadline = 'deadline' in set ? set.deadline : current.deadline;
  if (!deadlineOk(appliedDate, deadline)) {
    const err = new mongoose.Error.ValidationError();
    err.addError('deadline', new mongoose.Error.ValidatorError({
      path: 'deadline',
      message: DEADLINE_MESSAGE,
      value: deadline,
    }));
    throw err;
  }
});

// Cascade: deleting an application deletes its rounds.
applicationSchema.pre('findOneAndDelete', async function cascadeRounds() {
  const doc = await this.model.findOne(this.getQuery()).select('_id').lean();
  if (doc) await mongoose.model('Round').deleteMany({ application: doc._id });
});
applicationSchema.pre('deleteOne', { document: true, query: false }, async function cascadeRoundsDoc() {
  await mongoose.model('Round').deleteMany({ application: this._id });
});

const Application = mongoose.model('Application', applicationSchema);
Application.STATUSES = STATUSES;

module.exports = Application;
