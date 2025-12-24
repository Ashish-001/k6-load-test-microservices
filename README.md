# K6 Load Testing for Microservices

This project contains k6 load testing scripts for all microservices in the microservices-project.

## 📋 Prerequisites

- Docker and Docker Compose installed
- Microservices running (via docker-compose in the main project)

## 🚀 Quick Start

### Option 1: Using Docker (Recommended)

1. **Run all services test:**
   ```bash
   docker-compose run --rm k6 run /scripts/all-services.js
   ```

2. **Run individual service tests:**
   ```bash
   # Product Service
   docker-compose run --rm k6 run /scripts/product-service.js
   
   # Order Service
   docker-compose run --rm k6 run /scripts/order-service.js
   
   # Inventory Service
   docker-compose run --rm k6 run /scripts/inventory-service.js
   
   # API Gateway
   docker-compose run --rm k6 run /scripts/api-gateway.js
   ```

### Option 2: Using k6 CLI (Local Installation)

1. **Install k6:**
   ```bash
   # macOS
   brew install k6
   
   # Linux
   sudo gpg -k
   sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D9B
   echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
   sudo apt-get update
   sudo apt-get install k6
   ```

2. **Run tests:**
   ```bash
   # All services
   k6 run scripts/all-services.js
   
   # Individual services
   k6 run scripts/product-service.js
   k6 run scripts/order-service.js
   k6 run scripts/inventory-service.js
   k6 run scripts/api-gateway.js
   ```

## 📊 Test Scripts

### 1. `all-services.js`
- Tests all microservices together
- Simulates realistic load across the entire system
- Duration: ~7 minutes
- Peak: 20 concurrent users

### 2. `product-service.js`
- Tests Product Service endpoints:
  - GET `/api/product` - Get all products
  - GET `/api/product/{id}` - Get product by ID
  - POST `/api/product` - Create new product
- Duration: ~3.5 minutes
- Peak: 20 concurrent users

### 3. `order-service.js`
- Tests Order Service endpoint:
  - POST `/api/order` - Create new order
- Duration: ~3.5 minutes
- Peak: 10 concurrent users

### 4. `inventory-service.js`
- Tests Inventory Service endpoint:
  - GET `/api/inventory?skuCode=...&quantity=...` - Check inventory
- Duration: ~3.5 minutes
- Peak: 30 concurrent users

### 5. `api-gateway.js`
- Tests API Gateway routes:
  - GET `/api/product` through gateway
  - GET `/api/inventory` through gateway
  - POST `/api/order` through gateway
- Duration: ~3.5 minutes
- Peak: 20 concurrent users
- Note: May return 401 (Unauthorized) if authentication is required

## ⚙️ Configuration

### Environment Variables

You can customize the base URLs using environment variables:

```bash
# For Docker
export BASE_URL=http://host.docker.internal:8080
export PRODUCT_URL=http://host.docker.internal:8080
export ORDER_URL=http://host.docker.internal:8081
export INVENTORY_URL=http://host.docker.internal:8082
export GATEWAY_URL=http://host.docker.internal:9000

docker-compose run --rm k6 run /scripts/all-services.js
```

### Custom Test Scenarios

Edit the `options` object in any script to customize:
- **stages**: Load ramp-up/down pattern
- **thresholds**: Performance requirements
- **duration**: Test duration
- **target**: Number of virtual users

Example:
```javascript
export const options = {
  stages: [
    { duration: '1m', target: 50 },  // Ramp to 50 users over 1 minute
    { duration: '3m', target: 50 },  // Stay at 50 users for 3 minutes
    { duration: '1m', target: 0 },   // Ramp down to 0 over 1 minute
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% under 500ms
    http_req_failed: ['rate<0.01'],    // Less than 1% errors
  },
};
```

## 📈 Understanding Results

k6 provides detailed metrics:

- **http_req_duration**: Request duration statistics
- **http_req_failed**: Failed request rate
- **iterations**: Total test iterations
- **vus**: Virtual users (concurrent)
- **data_received/sent**: Network throughput

### Key Metrics to Monitor:

1. **Response Time (p95)**: 95% of requests should complete within threshold
2. **Error Rate**: Should be below 5% for most services
3. **Throughput**: Requests per second
4. **Virtual Users**: Concurrent load

## 🎯 Performance Targets

Default thresholds are set for:
- **Product Service**: p95 < 500ms, error rate < 5%
- **Order Service**: p95 < 1000ms, error rate < 5%
- **Inventory Service**: p95 < 300ms, error rate < 5%
- **API Gateway**: p95 < 800ms, error rate < 10% (higher due to auth)

## 📝 Running Tests with Output

Save results to a file:

```bash
# Using Docker
docker-compose run --rm k6 run --out json=results/results.json /scripts/all-services.js

# Using k6 CLI
k6 run --out json=results/results.json scripts/all-services.js
```

## 🔍 Troubleshooting

### Connection Refused
- Ensure microservices are running
- Check if ports are correct (8080, 8081, 8082, 9000)
- For Docker, use `host.docker.internal` instead of `localhost`

### High Error Rates
- Check service logs: `docker logs <service-name>`
- Verify database connections
- Check if services are healthy: `docker-compose ps`

### Slow Response Times
- Monitor resource usage: `docker stats`
- Check Prometheus metrics in Grafana
- Review service logs for bottlenecks

## 📚 Resources

- [k6 Documentation](https://k6.io/docs/)
- [k6 JavaScript API](https://k6.io/docs/javascript-api/)
- [k6 Metrics](https://k6.io/docs/using-k6/metrics/)

## 🏗️ Project Structure

```
k6-load-tests/
├── scripts/
│   ├── all-services.js      # Test all services together
│   ├── product-service.js   # Product service tests
│   ├── order-service.js     # Order service tests
│   ├── inventory-service.js # Inventory service tests
│   └── api-gateway.js       # API Gateway tests
├── config/                   # Configuration files
├── results/                  # Test results (JSON, CSV, etc.)
├── docker-compose.yml        # Docker setup for k6
└── README.md                # This file
```

