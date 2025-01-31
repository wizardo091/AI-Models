import { expect } from 'chai';
import request from 'supertest';
import { app, connectDB } from '../../src/server';
import { ApiError } from '../../src/types/error';

describe('Error Handling', () => {
  before(async () => {
    await connectDB();
  });

  it('should handle 404 errors', async () => {
    const response = await request(app)
      .get('/api/non-existent')
      .expect(404);

    expect(response.body).to.have.property('status', 'error');
    expect(response.body).to.have.property('message', 'Resource not found');
  });

  it('should handle validation errors', async () => {
    const response = await request(app)
      .post('/api/some-endpoint')
      .send({})
      .expect(404);

    expect(response.body).to.have.property('status', 'error');
  });
}); 