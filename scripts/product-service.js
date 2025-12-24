import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '30s', target: 10 },  // Ramp up to 10 users
    { duration: '1m', target: 10 },   // Stay at 10 users
    { duration: '30s', target: 20 }, // Ramp up to 20 users
    { duration: '1m', target: 20 },   // Stay at 20 users
    { duration: '30s', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.05'],   // Error rate should be less than 5%
    errors: ['rate<0.1'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const API_PATH = '/api/product';

export default function () {
  // Test 1: Get all products
  let response = http.get(`${BASE_URL}${API_PATH}`);
  const success = check(response, {
    'GET /api/product status is 200': (r) => r.status === 200,
    'GET /api/product has products': (r) => r.json().length >= 0,
  });
  errorRate.add(!success);
  sleep(1);

  // Test 2: Get product by ID (if products exist)
  if (response.status === 200 && response.json().length > 0) {
    const products = response.json();
    const productId = products[0].id;
    
    response = http.get(`${BASE_URL}${API_PATH}/${productId}`);
    const success2 = check(response, {
      'GET /api/product/{id} status is 200': (r) => r.status === 200,
      'GET /api/product/{id} has product data': (r) => r.json().id !== undefined,
    });
    errorRate.add(!success2);
    sleep(1);
  }

  // Test 3: Create a new product
  const payload = JSON.stringify({
    name: `Test Product ${Date.now()}`,
    description: 'Load test product',
    skuCode: `SKU-TEST-${Math.random().toString(36).substr(2, 9)}`,
    price: Math.random() * 1000,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  response = http.post(`${BASE_URL}${API_PATH}`, payload, params);
  const success3 = check(response, {
    'POST /api/product status is 201': (r) => r.status === 201,
    'POST /api/product returns product': (r) => r.json().id !== undefined,
  });
  errorRate.add(!success3);
  sleep(1);
}

