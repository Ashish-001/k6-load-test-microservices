import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '30s', target: 10 },  // Ramp up to 10 users
    { duration: '1m', target: 10 },   // Stay at 10 users
    { duration: '30s', target: 20 },  // Ramp up to 20 users
    { duration: '1m', target: 20 },   // Stay at 20 users
    { duration: '30s', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<800'], // 95% of requests should be below 800ms
    http_req_failed: ['rate<0.1'],    // Error rate should be less than 10% (higher due to auth)
    errors: ['rate<0.15'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:9000';

export default function () {
  // Test 1: Get products through API Gateway
  let response = http.get(`${BASE_URL}/api/product`);
  const success1 = check(response, {
    'GET /api/product through gateway': (r) => r.status === 200 || r.status === 401,
  });
  errorRate.add(!success1);
  sleep(1);

  // Test 2: Check inventory through API Gateway
  const skuCode = `SKU-${Math.floor(Math.random() * 1000)}`;
  const quantity = Math.floor(Math.random() * 10) + 1;
  response = http.get(`${BASE_URL}/api/inventory?skuCode=${skuCode}&quantity=${quantity}`);
  const success2 = check(response, {
    'GET /api/inventory through gateway': (r) => r.status === 200 || r.status === 401,
  });
  errorRate.add(!success2);
  sleep(1);

  // Test 3: Create order through API Gateway
  const orderPayload = JSON.stringify({
    orderLineItemsDtoList: [
      {
        skuCode: `SKU-${Math.floor(Math.random() * 1000)}`,
        price: Math.random() * 100 + 10,
        quantity: Math.floor(Math.random() * 5) + 1,
      },
    ],
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  response = http.post(`${BASE_URL}/api/order`, orderPayload, params);
  const success3 = check(response, {
    'POST /api/order through gateway': (r) => r.status === 201 || r.status === 401,
  });
  errorRate.add(!success3);
  sleep(1);
}

