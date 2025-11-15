const request = require('supertest');
const app = require('../server');

describe('Health endpoint', () => {
  test('GET /api/health returns status OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('status', 'OK');
    expect(res.body).toHaveProperty('database');
  });
});
