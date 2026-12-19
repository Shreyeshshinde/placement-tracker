const { matchedData } = require('express-validator');
const Application = require('../models/Application');
const { ApiError, success } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

// Only fields that passed validation are written, so a client can never set `user`.
const bodyData = (req) => matchedData(req, { locations: ['body'] });
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Every lookup is scoped to the logged-in user: someone else's record is a 404.
async function findOwned(id, userId) {
  const app = await Application.findOne({ _id: id, user: userId });
  if (!app) throw new ApiError(404, 'Application not found');
  return app;
}

// GET /api/applications?status=&q=&sort=&page=&limit=
const list = asyncHandler(async (req, res) => {
  const { status, q, sort = '-createdAt', page = 1, limit = 20 } = matchedData(req, { locations: ['query'] });

  const filter = { user: req.user.id };
  if (status) filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ company: rx }, { role: rx }, { location: rx }];
  }

  const [items, total] = await Promise.all([
    Application.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Application.countDocuments(filter),
  ]);

  return success(res, 200, 'Applications fetched', {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

// POST /api/applications
const create = asyncHandler(async (req, res) => {
  const app = await Application.create({ ...bodyData(req), user: req.user.id });
  return success(res, 201, 'Application created', app);
});

// GET /api/applications/:id
const getOne = asyncHandler(async (req, res) => {
  const app = await findOwned(req.params.id, req.user.id);
  return success(res, 200, 'Application fetched', app);
});

// Optional fields a client may clear by sending '' or null.
const CLEARABLE = ['location', 'ctc', 'deadline', 'jobLink', 'notes'];

// PATCH /api/applications/:id
// Validated values go to $set; cleared optional fields go to $unset, so they
// are removed rather than ignored (validation skips empty optional values).
const update = asyncHandler(async (req, res) => {
  const $set = bodyData(req);
  const $unset = {};
  for (const field of CLEARABLE) {
    const raw = req.body?.[field];
    if (raw === '' || raw === null) {
      $unset[field] = '';
      delete $set[field];
    }
  }
  const changes = { $set };
  if (Object.keys($unset).length) changes.$unset = $unset;

  const app = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    changes,
    { new: true, runValidators: true }
  );
  if (!app) throw new ApiError(404, 'Application not found');
  return success(res, 200, 'Application updated', app);
});

// DELETE /api/applications/:id  (model hook removes its rounds)
const remove = asyncHandler(async (req, res) => {
  const app = await Application.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!app) throw new ApiError(404, 'Application not found');
  return success(res, 200, 'Application deleted', { id: app._id });
});

module.exports = { list, create, getOne, update, remove, findOwned };
