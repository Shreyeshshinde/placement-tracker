const { app, request, useTestDb, registerUser } = require('./helpers');

useTestDb();

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (n) => new Date(Date.now() + n * DAY).toISOString();

let a;
let b;
beforeEach(async () => {
  a = await registerUser();
  b = await registerUser();
});

const create = (u, body) =>
  u.auth(request(app).post('/api/applications')).send({ appliedDate: daysFromNow(-10), ...body });
const dashboard = (u) => u.auth(request(app).get('/api/dashboard'));

describe('GET /api/dashboard', () => {
  it('returns zeros for every status when there are no applications', async () => {
    const res = await dashboard(a);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      total: 0,
      statusCounts: { Applied: 0, OA: 0, Interview: 0, Offer: 0, Rejected: 0 },
      upcomingDeadlines: [],
    });
  });

  it("counts by status, only for the caller's applications", async () => {
    await create(a, { company: 'A1', role: 'R', status: 'Applied' });
    await create(a, { company: 'A2', role: 'R', status: 'OA' });
    await create(a, { company: 'A3', role: 'R', status: 'OA' });
    await create(a, { company: 'A4', role: 'R', status: 'Offer' });
    await create(b, { company: 'B1', role: 'R', status: 'Rejected' });

    const res = await dashboard(a);
    expect(res.body.data.total).toBe(4);
    expect(res.body.data.statusCounts).toEqual({ Applied: 1, OA: 2, Interview: 0, Offer: 1, Rejected: 0 });
  });

  it('lists only open deadlines within the next 7 days, soonest first', async () => {
    await create(a, { company: 'Soon', role: 'R', deadline: daysFromNow(2) });
    await create(a, { company: 'Sooner', role: 'R', deadline: daysFromNow(1) });
    await create(a, { company: 'Later', role: 'R', deadline: daysFromNow(10) });
    await create(a, { company: 'Past', role: 'R', deadline: daysFromNow(-1) });
    await create(a, { company: 'Closed', role: 'R', deadline: daysFromNow(3), status: 'Rejected' });
    await create(b, { company: 'Other', role: 'R', deadline: daysFromNow(1) });

    const res = await dashboard(a);
    expect(res.body.data.upcomingDeadlines.map((x) => x.company)).toEqual(['Sooner', 'Soon']);
  });

  it('requires a token', async () => {
    expect((await request(app).get('/api/dashboard')).status).toBe(401);
  });
});
