const { app, request, useTestDb, registerUser } = require('./helpers');
const Round = require('../src/models/Round');

useTestDb();

let a;
let b;
let appId;
beforeEach(async () => {
  a = await registerUser();
  b = await registerUser();
  const res = await a.auth(request(app).post('/api/applications')).send({ company: 'Acme', role: 'SDE' });
  appId = res.body.data._id;
});

const addRound = (u, body = { date: '2026-06-05', type: 'OA' }) =>
  u.auth(request(app).post(`/api/applications/${appId}/rounds`)).send(body);

describe('rounds CRUD', () => {
  it('creates, lists, gets, updates and deletes a round', async () => {
    const created = await addRound(a);
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ type: 'OA', outcome: 'Pending', application: appId });
    const id = created.body.data._id;

    await addRound(a, { date: '2026-06-01', type: 'Screening' });
    const list = await a.auth(request(app).get(`/api/applications/${appId}/rounds`));
    expect(list.body.data.map((r) => r.type)).toEqual(['Screening', 'OA']); // sorted by date

    expect((await a.auth(request(app).get(`/api/rounds/${id}`))).status).toBe(200);

    const upd = await a.auth(request(app).patch(`/api/rounds/${id}`)).send({ outcome: 'Cleared' });
    expect(upd.status).toBe(200);
    expect(upd.body.data.outcome).toBe('Cleared');

    expect((await a.auth(request(app).delete(`/api/rounds/${id}`))).status).toBe(200);
    expect((await a.auth(request(app).get(`/api/rounds/${id}`))).status).toBe(404);
  });

  it('422 for missing date/type', async () => {
    const res = await addRound(a, {});
    expect(res.status).toBe(422);
    expect(res.body.errors.map((e) => e.field).sort()).toEqual(['date', 'type']);
  });
});

describe('rounds ownership', () => {
  it("B cannot list, add, read, update or delete A's rounds", async () => {
    const id = (await addRound(a)).body.data._id;

    expect((await b.auth(request(app).get(`/api/applications/${appId}/rounds`))).status).toBe(404);
    expect((await addRound(b)).status).toBe(404);
    expect((await b.auth(request(app).get(`/api/rounds/${id}`))).status).toBe(404);
    expect((await b.auth(request(app).patch(`/api/rounds/${id}`)).send({ outcome: 'x' })).status).toBe(404);
    expect((await b.auth(request(app).delete(`/api/rounds/${id}`))).status).toBe(404);
    expect(await Round.countDocuments({ _id: id })).toBe(1);
  });

  it('deleting an application deletes its rounds', async () => {
    await addRound(a);
    await addRound(a, { date: '2026-06-07', type: 'Interview' });
    await a.auth(request(app).delete(`/api/applications/${appId}`));
    expect(await Round.countDocuments({ application: appId })).toBe(0);
  });
});
