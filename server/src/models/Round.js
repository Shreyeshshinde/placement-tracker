const mongoose = require('mongoose');

const roundSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Application is required'],
      index: true,
    },
    date: { type: Date, required: [true, 'Date is required'] },
    type: { type: String, required: [true, 'Type is required'], trim: true, maxlength: 100 },
    outcome: { type: String, trim: true, maxlength: 200, default: 'Pending' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Round', roundSchema);
