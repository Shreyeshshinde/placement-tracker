const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../src/app');

// Call at the top of a test file: in-memory DB per file, wiped between tests.
function useTestDb() {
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
}

let counter = 0;
// Registers a fresh user; returns { token, user, auth } where auth sets the header.
async function registerUser(overrides = {}) {
  counter += 1;
  const res = await request(app).post('/api/auth/register').send({
    name: `User ${counter}`,
    email: `user${counter}@example.com`,
    password: 'secret123',
    ...overrides,
  });
  const { token, user } = res.body.data;
  return { token, user, auth: (req) => req.set('Authorization', `Bearer ${token}`) };
}

module.exports = { app, request, useTestDb, registerUser };
