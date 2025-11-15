const request = require('supertest');
const app = require('./server');

(async () => {
  try {
    const res = await request(app).get('/api/health');
    console.log('Status:', res.status);
    console.log('Body:', res.body);
    if (res.status === 200 && res.body && res.body.status === 'OK') {
      console.log('Health check passed');
      process.exit(0);
    } else {
      console.error('Health check failed');
      process.exit(1);
    }
  } catch (err) {
    console.error('Error running health check:', err);
    process.exit(1);
  }
})();
