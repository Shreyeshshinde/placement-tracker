// Smoke tests for the scaffold, middleware and models. The full suites
// (auth, applications, rounds, dashboard) come in a later task.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const express = require('express');

const app = require('../src/app');
const env = require('../src/config/env');
const auth = require('../src/middleware/auth');
const errorHandler = require('../src/middleware/errorHandler');
const User = require('../src/models/User');
const Application = require('../src/models/Application');
const Round = require('../src/models/Round');

let mongo;
beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await mongoose.syncIndexes();
});
afterEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('app scaffold', () => {
  it('health check uses the standard shape and helmet headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, message: 'OK', data: { status: 'up' } });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('unknown routes return 404 in the standard shape', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('malformed JSON returns 400', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
  });
});

describe('auth middleware', () => {
  const protectedApp = express();
  protectedApp.get('/p', auth, (req, res) => res.json({ id: req.user.id }));
  protectedApp.use(errorHandler);

  it('rejects missing token', async () => {
    expect((await request(protectedApp).get('/p')).status).toBe(401);
  });
  it('rejects bad token', async () => {
    const res = await request(protectedApp).get('/p').set('Authorization', 'Bearer junk');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, message: 'Invalid token' });
  });
  it('accepts valid token', async () => {
    const token = jwt.sign({ id: 'abc' }, env.JWT_SECRET);
    const res = await request(protectedApp).get('/p').set('Authorization', `Bearer ${token}`);
    expect(res.body.id).toBe('abc');
  });
});

describe('models', () => {
  it('hashes passwords and hides them from JSON', async () => {
    const u = await User.create({ name: 'A', email: 'A@x.com', password: 'secret1' });
    const stored = await User.findById(u._id).select('+password');
    expect(stored.password).not.toBe('secret1');
    expect(await stored.comparePassword('secret1')).toBe(true);
    expect(u.toJSON().password).toBeUndefined();
    expect(u.email).toBe('a@x.com');
  });

  it('enforces deadline >= appliedDate on create and update', async () => {
    const user = new mongoose.Types.ObjectId();
    await expect(
      Application.create({ user, company: 'C', role: 'R', appliedDate: '2026-05-10', deadline: '2026-05-01' })
    ).rejects.toBeInstanceOf(mongoose.Error.ValidationError);

    const a = await Application.create({ user, company: 'C', role: 'R', appliedDate: '2026-05-10', deadline: '2026-05-20' });
    await expect(
      Application.findOneAndUpdate({ _id: a._id }, { deadline: '2026-05-01' }, { runValidators: true })
    ).rejects.toBeInstanceOf(mongoose.Error.ValidationError);
  });

  it('rejects an invalid status', async () => {
    await expect(
      Application.create({ user: new mongoose.Types.ObjectId(), company: 'C', role: 'R', status: 'Ghosted' })
    ).rejects.toBeInstanceOf(mongoose.Error.ValidationError);
  });

  it('unique (user, company, role), but allowed across users', async () => {
    const u1 = new mongoose.Types.ObjectId();
    await Application.create({ user: u1, company: 'C', role: 'R' });
    await expect(Application.create({ user: u1, company: 'C', role: 'R' })).rejects.toMatchObject({ code: 11000 });
    await expect(Application.create({ user: new mongoose.Types.ObjectId(), company: 'C', role: 'R' })).resolves.toBeTruthy();
  });

  it('deleting an application deletes its rounds', async () => {
    const a = await Application.create({ user: new mongoose.Types.ObjectId(), company: 'C', role: 'R' });
    await Round.create({ application: a._id, date: new Date(), type: 'OA' });
    await Application.findOneAndDelete({ _id: a._id });
    expect(await Round.countDocuments({ application: a._id })).toBe(0);
  });
});
