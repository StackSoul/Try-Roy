#!/bin/bash
echo "🚀 Building Docker image with fixes..."

# Create deployment package for manual Docker build
rm -rf deployment-package
mkdir -p deployment-package

# Copy application files
cp -r server client shared package*.json deployment-package/
cp Dockerfile deployment-package/
cp drizzle.config.ts components.json vite.config.ts tailwind.config.ts tsconfig.json deployment-package/

# Copy production configuration files
if [ -f "vite.config.production.ts" ]; then
    cp vite.config.production.ts deployment-package/
fi

# Remove development-only files
rm -rf deployment-package/server/vite.ts
rm -rf deployment-package/.git
rm -rf deployment-package/node_modules

echo "📦 Deployment package created in ./deployment-package/"
echo "📋 Build instructions:"
echo "1. Copy deployment-package contents to a system with Docker"
echo "2. Run: docker build -t tryroy-app:latest ."
echo "3. Tag: docker tag tryroy-app:latest 589956757941.dkr.ecr.us-east-1.amazonaws.com/tryroy-app:latest"
echo "4. Push: docker push 589956757941.dkr.ecr.us-east-1.amazonaws.com/tryroy-app:latest"

# Create deployment instructions
cat > deployment-package/DEPLOY_INSTRUCTIONS.md << 'EOF'
# Docker Deployment Instructions

## Prerequisites
- Docker installed and running
- AWS CLI configured with ECR access

## Build and Deploy Commands

```bash
# Build the Docker image
docker build -t tryroy-app:latest .

# Login to AWS ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin 589956757941.dkr.ecr.us-east-1.amazonaws.com

# Tag the image
docker tag tryroy-app:latest 589956757941.dkr.ecr.us-east-1.amazonaws.com/tryroy-app:latest

# Push to ECR
docker push 589956757941.dkr.ecr.us-east-1.amazonaws.com/tryroy-app:latest

# Update ECS service
aws ecs update-service --cluster tryroy-fargate-cluster --service tryroy-direct-service --force-new-deployment --region us-east-1
```

## Fixed Issues
- ✅ Redis connection graceful fallback
- ✅ Database URL configuration for Secrets Manager
- ✅ Docker build path corrections
- ✅ TypeScript compilation fixes
- ✅ Production environment configuration

## Application URL
http://tryroy-fargate-alb-458658949.us-east-1.elb.amazonaws.com
EOF

echo "✅ Build package ready for deployment!"