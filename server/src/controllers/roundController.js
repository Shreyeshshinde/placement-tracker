const { matchedData } = require('express-validator');
const Round = require('../models/Round');
const Application = require('../models/Application');
const { ApiError, success } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { findOwned } = require('./applicationController');

const bodyData = (req) => matchedData(req, { locations: ['body'] });

// A round belongs to the user who owns its application. Anything else is a 404.
async function findOwnedRound(roundId, userId) {
  const round = await Round.findById(roundId);
  if (!round) throw new ApiError(404, 'Round not found');
  const owns = await Application.exists({ _id: round.application, user: userId });
  if (!owns) throw new ApiError(404, 'Round not found');
  return round;
}

// GET /api/applications/:id/rounds
const listForApplication = asyncHandler(async (req, res) => {
  const app = await findOwned(req.params.id, req.user.id);
  const rounds = await Round.find({ application: app._id }).sort('date');
  return success(res, 200, 'Rounds fetched', rounds);
});

// POST /api/applications/:id/rounds
const createForApplication = asyncHandler(async (req, res) => {
  const app = await findOwned(req.params.id, req.user.id);
  const round = await Round.create({ ...bodyData(req), application: app._id });
  return success(res, 201, 'Round created', round);
});

// GET /api/rounds/:id
const getOne = asyncHandler(async (req, res) => {
  const round = await findOwnedRound(req.params.id, req.user.id);
  return success(res, 200, 'Round fetched', round);
});

// PATCH /api/rounds/:id
const update = asyncHandler(async (req, res) => {
  const round = await findOwnedRound(req.params.id, req.user.id);
  round.set(bodyData(req));
  await round.save();
  return success(res, 200, 'Round updated', round);
});

// DELETE /api/rounds/:id
const remove = asyncHandler(async (req, res) => {
  const round = await findOwnedRound(req.params.id, req.user.id);
  await round.deleteOne();
  return success(res, 200, 'Round deleted', { id: round._id });
});

module.exports = { listForApplication, createForApplication, getOne, update, remove };
