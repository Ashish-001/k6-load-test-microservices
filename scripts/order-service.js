import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '30s', target: 5 },   // Ramp up to 5 users
    { duration: '1m', target: 5 },    // Stay at 5 users
    { duration: '30s', target: 10 },  // Ramp up to 10 users
    { duration: '1m', target: 10 },   // Stay at 10 users
    { duration: '30s', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests should be below 1s
    http_req_failed: ['rate<0.05'],    // Error rate should be less than 5%
    errors: ['rate<0.1'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';
const API_PATH = '/api/order';

export default function () {
  // Create an order with random line items
  const orderPayload = JSON.stringify({
    orderLineItemsDtoList: [
      {
        skuCode: `SKU-${Math.floor(Math.random() * 1000)}`,
        price: Math.random() * 100 + 10,
        quantity: Math.floor(Math.random() * 5) + 1,
      },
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

  const response = http.post(`${BASE_URL}${API_PATH}`, orderPayload, params);
  
  const success = check(response, {
    'POST /api/order status is 201': (r) => r.status === 201,
    'POST /api/order returns order': (r) => r.json().orderNumber !== undefined,
    'POST /api/order has order items': (r) => r.json().orderLineItemsList !== undefined,
  });
  
  errorRate.add(!success);
  sleep(2);
}

