#!/bin/bash
set -e

echo "Building Try Roy Docker image..."

# Clean previous builds
echo "Cleaning previous builds..."
rm -rf dist public 2>/dev/null || true

# Build the Docker image
echo "Building Docker image..."
docker build -t tryroy-app:latest .

# Test the image locally
echo "Testing image locally..."
docker run --rm -d -p 5000:5000 --name tryroy-test tryroy-app:latest

# Wait for container to start
sleep 10

# Test health endpoint
if curl -f http://localhost:5000/api/health; then
    echo "✅ Health check passed!"
else
    echo "❌ Health check failed!"
    docker logs tryroy-test
fi

# Clean up test container
docker stop tryroy-test 2>/dev/null || true

echo "✅ Docker build completed successfully!"
echo "Image: tryroy-app:latest"