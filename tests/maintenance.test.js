const request = require('supertest');
const createApp = require('../src/app');

describe('maintenanceMode', () => {
  const originalMaintenance = process.env.MAINTENANCE;

  afterEach(() => {
    if (originalMaintenance === undefined) {
      delete process.env.MAINTENANCE;
    } else {
      process.env.MAINTENANCE = originalMaintenance;
    }
  });

  it('returns 503 with Retry-After and allows only GET /health', async () => {
    process.env.MAINTENANCE = 'true';
    const app = createApp({ retryAfter: 300 });

    const blocked = await request(app).get('/api/books');
    expect(blocked.status).toBe(503);
    expect(blocked.headers['retry-after']).toBe('300');

    const postHealth = await request(app).post('/health');
    expect(postHealth.status).toBe(503);

    const health = await request(app).get('/health?verbose=true');
    expect(health.status).toBe(200);
  });
});
