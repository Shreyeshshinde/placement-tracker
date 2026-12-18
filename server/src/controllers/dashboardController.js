const mongoose = require('mongoose');
const Application = require('../models/Application');
const { success } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

const DAY_MS = 24 * 60 * 60 * 1000;
const UPCOMING_DAYS = 7;

// GET /api/dashboard
// One aggregation ($facet): counts by status, total, and deadlines in the next 7 days.
const getDashboard = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const now = new Date();
  const until = new Date(now.getTime() + UPCOMING_DAYS * DAY_MS);

  const [result] = await Application.aggregate([
    { $match: { user: userId } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        total: [{ $count: 'count' }],
        upcomingDeadlines: [
          {
            $match: {
              deadline: { $gte: now, $lte: until },
              status: { $nin: ['Offer', 'Rejected'] },
            },
          },
          { $sort: { deadline: 1 } },
          { $project: { company: 1, role: 1, status: 1, deadline: 1, jobLink: 1 } },
        ],
      },
    },
  ]);

  // Every status appears, with 0 where there are none.
  const statusCounts = Object.fromEntries(Application.STATUSES.map((s) => [s, 0]));
  result.byStatus.forEach(({ _id, count }) => {
    statusCounts[_id] = count;
  });

  return success(res, 200, 'Dashboard fetched', {
    total: result.total[0] ? result.total[0].count : 0,
    statusCounts,
    upcomingDeadlines: result.upcomingDeadlines,
    window: { from: now, to: until, days: UPCOMING_DAYS },
  });
});

module.exports = { getDashboard };
