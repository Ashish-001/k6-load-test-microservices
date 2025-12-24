import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

export const options = {
  stages: [
    { duration: '1m', target: 10 },   // Ramp up to 10 users
    { duration: '2m', target: 10 },   // Stay at 10 users
    { duration: '1m', target: 20 },   // Ramp up to 20 users
    { duration: '2m', target: 20 },   // Stay at 20 users
    { duration: '1m', target: 0 },    // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests should be below 1s
    http_req_failed: ['rate<0.1'],     // Error rate should be less than 10%
    errors: ['rate<0.15'],
  },
};

const PRODUCT_URL = __ENV.PRODUCT_URL || 'http://localhost:8080';
const ORDER_URL = __ENV.ORDER_URL || 'http://localhost:8081';
const INVENTORY_URL = __ENV.INVENTORY_URL || 'http://localhost:8082';
const GATEWAY_URL = __ENV.GATEWAY_URL || 'http://localhost:9000';

export default function () {
  // Test Product Service
  let response = http.get(`${PRODUCT_URL}/api/product`);
  const productSuccess = check(response, {
    'Product Service - GET /api/product': (r) => r.status === 200,
  });
  errorRate.add(!productSuccess);
  sleep(0.5);

  // Test Inventory Service
  const skuCode = `SKU-${Math.floor(Math.random() * 1000)}`;
  const quantity = Math.floor(Math.random() * 10) + 1;
  response = http.get(`${INVENTORY_URL}/api/inventory?skuCode=${skuCode}&quantity=${quantity}`);
  const inventorySuccess = check(response, {
    'Inventory Service - GET /api/inventory': (r) => r.status === 200,
  });
  errorRate.add(!inventorySuccess);
  sleep(0.5);

  // Test Order Service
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

  response = http.post(`${ORDER_URL}/api/order`, orderPayload, params);
  const orderSuccess = check(response, {
    'Order Service - POST /api/order': (r) => r.status === 201,
  });
  errorRate.add(!orderSuccess);
  sleep(1);

  // Test API Gateway (may fail due to auth, that's expected)
  response = http.get(`${GATEWAY_URL}/api/product`);
  check(response, {
    'API Gateway - GET /api/product': (r) => r.status === 200 || r.status === 401,
  });
  sleep(1);
}

