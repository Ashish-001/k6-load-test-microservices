import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '30s', target: 15 },  // Ramp up to 15 users
    { duration: '1m', target: 15 },   // Stay at 15 users
    { duration: '30s', target: 30 }, // Ramp up to 30 users
    { duration: '1m', target: 30 },   // Stay at 30 users
    { duration: '30s', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'], // 95% of requests should be below 300ms
    http_req_failed: ['rate<0.05'],   // Error rate should be less than 5%
    errors: ['rate<0.1'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8082';
const API_PATH = '/api/inventory';

export default function () {
  // Check inventory with random SKU codes
  const skuCode = `SKU-${Math.floor(Math.random() * 1000)}`;
  const quantity = Math.floor(Math.random() * 10) + 1;
  
  const url = `${BASE_URL}${API_PATH}?skuCode=${skuCode}&quantity=${quantity}`;
  const response = http.get(url);
  
  const success = check(response, {
    'GET /api/inventory status is 200': (r) => r.status === 200,
    'GET /api/inventory returns data': (r) => r.json() !== undefined,
  });
  
  errorRate.add(!success);
  sleep(0.5);
}

