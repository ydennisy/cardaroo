import { test, expect } from '@playwright/test';

test.describe('API Endpoints', () => {
  test('should have backend server running', async ({ request }) => {
    // Test that the backend server is accessible
    const response = await request.post('http://localhost:5555/generate-card', {
      data: {
        // Send an empty request to check if endpoint exists
        // (it should return an error about missing image, which confirms it's working)
      },
      failOnStatusCode: false,
    });

    // Should return 400 because image is required, but this confirms the endpoint exists
    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body.error).toBe('image is required');
  });

  test('should handle OPTIONS request for CORS', async ({ request }) => {
    // Test CORS preflight request
    const response = await request.fetch(
      'http://localhost:5555/generate-card',
      {
        method: 'OPTIONS',
      }
    );

    // Should return success status for OPTIONS request
    expect(response.status()).toBeLessThan(400);
  });
});
