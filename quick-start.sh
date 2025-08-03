#!/bin/bash
set -e

echo "🚀 Try Roy - Quick Start with Docker"
echo "====================================="

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    echo "Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

echo "✅ Docker is ready"

# Build the image
echo "📦 Building Try Roy Docker image..."
docker build -t tryroy-app:latest . || {
    echo "❌ Build failed. Check the output above for errors."
    exit 1
}

echo "✅ Build completed successfully!"

# Run the container
echo "🚀 Starting Try Roy application..."
echo "   Access at: http://localhost:5000"
echo "   Press Ctrl+C to stop"
echo ""

docker run --rm -p 5000:5000 \
    -e NODE_ENV=production \
    -e SESSION_SECRET="quick-start-secret-$(date +%s)" \
    --name tryroy-quick-start \
    tryroy-app:latest