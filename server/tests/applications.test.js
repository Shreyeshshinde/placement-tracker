const { app, request, useTestDb, registerUser } = require('./helpers');

useTestDb();

const base = {
  company: 'Acme',
  role: 'SDE Intern',
  location: 'Pune',
  ctc: 12,
  appliedDate: '2026-06-01',
  deadline: '2026-06-10',
  jobLink: 'https://acme.example/jobs/1',
  notes: 'Referral',
};

let a; // user A
let b; // user B
beforeEach(async () => {
  a = await registerUser();
  b = await registerUser();
});

const create = (u, body = base) => u.auth(request(app).post('/api/applications')).send(body);

describe('applications CRUD', () => {
  it('creates with default status Applied and owner = caller', async () => {
    const res = await create(a, { ...base, user: b.user._id }); // client-sent user is ignored
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ company: 'Acme', status: 'Applied', user: a.user._id });
  });

  it('gets, updates and deletes own application', async () => {
    const id = (await create(a)).body.data._id;

    const got = await a.auth(request(app).get(`/api/applications/${id}`));
    expect(got.status).toBe(200);

    const upd = await a.auth(request(app).patch(`/api/applications/${id}`)).send({ status: 'Interview' });
    expect(upd.status).toBe(200);
    expect(upd.body.data.status).toBe('Interview');

    const del = await a.auth(request(app).delete(`/api/applications/${id}`));
    expect(del.status).toBe(200);
    expect((await a.auth(request(app).get(`/api/applications/${id}`))).status).toBe(404);
  });

  it('lists only own applications with filter, search and pagination', async () => {
    await create(a, { ...base, company: 'Acme', status: 'OA' });
    await create(a, { ...base, company: 'Globex' });
    await create(a, { ...base, company: 'Initech' });
    await create(b, { ...base, company: 'Acme' });

    const all = await a.auth(request(app).get('/api/applications'));
    expect(all.body.data.pagination.total).toBe(3);

    const oa = await a.auth(request(app).get('/api/applications?status=OA'));
    expect(oa.body.data.items.map((x) => x.company)).toEqual(['Acme']);

    const search = await a.auth(request(app).get('/api/applications?q=glob'));
    expect(search.body.data.items.map((x) => x.company)).toEqual(['Globex']);

    const page = await a.auth(request(app).get('/api/applications?sort=company&limit=2&page=2'));
    expect(page.body.data.items.map((x) => x.company)).toEqual(['Initech']);
    expect(page.body.data.pagination).toMatchObject({ page: 2, limit: 2, total: 3, pages: 2 });
  });
});

describe('clearing optional fields on update', () => {
  it("removes optional fields sent as '' or null", async () => {
    const id = (await create(a)).body.data._id;

    const res = await a.auth(request(app).patch(`/api/applications/${id}`))
      .send({ deadline: '', location: '', ctc: null, jobLink: '', notes: '' });
    expect(res.status).toBe(200);
    for (const f of ['deadline', 'location', 'ctc', 'jobLink', 'notes']) {
      expect(res.body.data).not.toHaveProperty(f);
    }

    // Check the stored document too, not just the response.
    const got = await a.auth(request(app).get(`/api/applications/${id}`));
    expect(got.body.data).not.toHaveProperty('deadline');
    expect(got.body.data).not.toHaveProperty('ctc');
    expect(got.body.data.company).toBe('Acme');
  });

  it('allows moving appliedDate past the old deadline while clearing the deadline', async () => {
    const id = (await create(a)).body.data._id;
    const res = await a.auth(request(app).patch(`/api/applications/${id}`))
      .send({ appliedDate: '2026-07-01', deadline: '' });
    expect(res.status).toBe(200);
    expect(res.body.data).not.toHaveProperty('deadline');
  });

  it('still rejects emptying a required field with 422', async () => {
    const id = (await create(a)).body.data._id;
    const res = await a.auth(request(app).patch(`/api/applications/${id}`)).send({ company: '' });
    expect(res.status).toBe(422);
  });
});

describe('applications validation', () => {
  it('422 for missing fields, bad status, bad URL', async () => {
    const res = await create(a, { status: 'Ghosted', jobLink: 'not a url' });
    expect(res.status).toBe(422);
    expect(res.body.errors.map((e) => e.field).sort()).toEqual(['company', 'jobLink', 'role', 'status']);
  });

  it('422 when deadline < appliedDate on create', async () => {
    const res = await create(a, { ...base, deadline: '2026-05-01' });
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe('deadline');
  });

  it('400 when an update moves deadline before the stored appliedDate', async () => {
    const id = (await create(a)).body.data._id;
    const res = await a.auth(request(app).patch(`/api/applications/${id}`)).send({ deadline: '2026-05-01' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('deadline');
  });

  it('422 for an invalid id', async () => {
    expect((await a.auth(request(app).get('/api/applications/123'))).status).toBe(422);
  });

  it('409 for duplicate (company, role) for the same user, allowed for another user', async () => {
    await create(a);
    const dup = await create(a);
    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
    expect((await create(b)).status).toBe(201);
  });
});

describe('applications ownership', () => {
  it("returns 404 when B reads, updates or deletes A's application", async () => {
    const id = (await create(a)).body.data._id;
    expect((await b.auth(request(app).get(`/api/applications/${id}`))).status).toBe(404);
    expect((await b.auth(request(app).patch(`/api/applications/${id}`)).send({ status: 'Offer' })).status).toBe(404);
    expect((await b.auth(request(app).delete(`/api/applications/${id}`))).status).toBe(404);
    // still intact for A
    const got = await a.auth(request(app).get(`/api/applications/${id}`));
    expect(got.body.data.status).toBe('Applied');
  });

  it('requires a token', async () => {
    expect((await request(app).get('/api/applications')).status).toBe(401);
  });
});
