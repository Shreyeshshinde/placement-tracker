const { app, request, useTestDb } = require('./helpers');

useTestDb();

const user = { name: 'Asha', email: 'asha@example.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  it('registers and returns token + user without password', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe(user.email);
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/register').send({ ...user, email: 'ASHA@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('returns 422 with field errors for invalid input', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: '', email: 'nope', password: '1' });
    expect(res.status).toBe(422);
    expect(res.body.errors.map((e) => e.field).sort()).toEqual(['email', 'name', 'password']);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => request(app).post('/api/auth/register').send(user));

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('returns 401 for a wrong password or unknown email', async () => {
    const bad = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrongpass' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'secret123' });
    expect(bad.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(bad.body.message).toBe(unknown.body.message);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user with a valid token', async () => {
    const { body } = await request(app).post('/api/auth/register').send(user);
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.data.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(user.email);
  });

  it('returns 401 without or with a bad token', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer bad')).status).toBe(401);
  });
});
