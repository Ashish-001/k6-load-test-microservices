#!/bin/bash

# K6 Load Testing Runner Script
# Usage: ./run-tests.sh [service-name]
# Examples:
#   ./run-tests.sh all          # Run all services test
#   ./run-tests.sh product      # Run product service test
#   ./run-tests.sh order        # Run order service test
#   ./run-tests.sh inventory    # Run inventory service test
#   ./run-tests.sh gateway      # Run API gateway test

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    print_error "Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if microservices are running
print_info "Checking if microservices are running..."
if ! curl -s http://localhost:8080/actuator/health > /dev/null 2>&1; then
    print_warn "Product service (port 8080) is not responding. Make sure services are running."
fi

# Determine which test to run
SERVICE=${1:-all}

case $SERVICE in
    all)
        print_info "Running load test for ALL services..."
        docker-compose run --rm k6 run /scripts/all-services.js
        ;;
    product)
        print_info "Running load test for PRODUCT SERVICE..."
        docker-compose run --rm k6 run /scripts/product-service.js
        ;;
    order)
        print_info "Running load test for ORDER SERVICE..."
        docker-compose run --rm k6 run /scripts/order-service.js
        ;;
    inventory)
        print_info "Running load test for INVENTORY SERVICE..."
        docker-compose run --rm k6 run /scripts/inventory-service.js
        ;;
    gateway)
        print_info "Running load test for API GATEWAY..."
        docker-compose run --rm k6 run /scripts/api-gateway.js
        ;;
    *)
        print_error "Unknown service: $SERVICE"
        echo "Usage: $0 [all|product|order|inventory|gateway]"
        exit 1
        ;;
esac

print_info "Load test completed!"

