#!/bin/bash
set -e

echo "Creating updated download package for Try Roy..."

# Remove old package
rm -rf tryroy-docker-package tryroy-docker-complete.zip 2>/dev/null || true

# Create package directory
mkdir -p tryroy-docker-package

# Essential application files
echo "Copying core application files..."
cp -r client tryroy-docker-package/
cp -r server tryroy-docker-package/
cp -r shared tryroy-docker-package/

# Configuration files
echo "Copying configuration files..."
cp package*.json tryroy-docker-package/
cp tsconfig.json tryroy-docker-package/
cp vite.config.ts tryroy-docker-package/
cp vite.config.production.ts tryroy-docker-package/
cp tailwind.config.ts tryroy-docker-package/
cp components.json tryroy-docker-package/
cp drizzle.config.ts tryroy-docker-package/
cp postcss.config.js tryroy-docker-package/ 2>/dev/null || true

# Docker files (updated with fixes)
echo "Copying updated Docker configuration..."
cp Dockerfile tryroy-docker-package/
cp .dockerignore tryroy-docker-package/
cp docker-build.sh tryroy-docker-package/
cp docker-build-fixed.sh tryroy-docker-package/
cp quick-start.sh tryroy-docker-package/
cp docker-compose.yml tryroy-docker-package/
cp deploy-to-aws.sh tryroy-docker-package/

# AWS configuration
echo "Copying AWS configuration..."
cp aws-task-definition.json tryroy-docker-package/
cp aws-codebuild-deploy.sh tryroy-docker-package/ 2>/dev/null || true

# Documentation files
echo "Copying documentation..."
cp RUN_INSTRUCTIONS.md tryroy-docker-package/
cp replit.md tryroy-docker-package/ 2>/dev/null || true

# Essential assets (small ones only)
echo "Copying essential assets..."
mkdir -p tryroy-docker-package/attached_assets
find attached_assets -name "*.html" -o -name "*.md" -o -name "*.txt" | head -10 | xargs -I {} cp {} tryroy-docker-package/attached_assets/ 2>/dev/null || true

# Create updated README for Docker deployment
cat > tryroy-docker-package/DOCKER_DEPLOYMENT.md << 'EOF'
# Try Roy - Docker Deployment Package

This package contains everything needed to build and deploy Try Roy using Docker.

## Prerequisites
- Docker installed and running
- AWS CLI configured (for AWS deployment)

## Quick Start

1. **Build Docker Image (Fixed Version):**
   ```bash
   chmod +x docker-build-fixed.sh
   ./docker-build-fixed.sh
   ```
   
   Or use the original script:
   ```bash
   chmod +x docker-build.sh
   ./docker-build.sh
   ```

2. **Run Locally (Multiple Options):**
   
   **Option A - Quick Start:**
   ```bash
   chmod +x quick-start.sh
   ./quick-start.sh
   ```
   
   **Option B - Docker Compose:**
   ```bash
   docker-compose up --build
   ```
   
   **Option C - Manual:**
   ```bash
   docker run -p 5000:5000 tryroy-app:latest
   ```

3. **Deploy to AWS ECS:**
   ```bash
   chmod +x deploy-to-aws.sh
   ./deploy-to-aws.sh
   ```

## Environment Variables Required

Set these in your AWS ECS task definition or local environment:

- `DATABASE_URL` - PostgreSQL connection string
- `OPENAI_API_KEY` - OpenAI API key
- `DEEPGRAM_API_KEY` - Deepgram API key  
- `GEMINI_API_KEY` - Google Gemini API key
- `STRIPE_SECRET_KEY` - Stripe secret key
- `SESSION_SECRET` - Session encryption secret
- `AWS_ACCESS_KEY_ID` - AWS access key
- `AWS_SECRET_ACCESS_KEY` - AWS secret key
- `AWS_S3_DOCUMENTS_BUCKET` - S3 bucket name
- `AWS_CLOUDFRONT_DOMAIN` - CloudFront distribution domain

## File Structure

### Docker Files
- `Dockerfile` - Multi-stage production Docker build (FIXED)
- `docker-build-fixed.sh` - Fixed build script (recommended)
- `docker-build.sh` - Original build script
- `quick-start.sh` - One-command startup script
- `docker-compose.yml` - Docker Compose configuration

### Application
- `client/` - React frontend application
- `server/` - Express.js backend API (includes server/tsconfig.json)
- `shared/` - Shared TypeScript types and schemas

### Configuration
- `vite.config.production.ts` - Production Vite configuration
- `RUN_INSTRUCTIONS.md` - Detailed setup instructions

### AWS Deployment
- `deploy-to-aws.sh` - AWS ECS deployment script
- `aws-task-definition.json` - ECS task configuration

## Troubleshooting

### Build Issues
1. **esbuild/Babel errors:** Use `docker-build-fixed.sh` instead
2. **Dependencies fail:** Run `docker system prune -a` and rebuild
3. **TypeScript errors:** Check `server/tsconfig.json` is present

### Runtime Issues
1. **Container won't start:** Check environment variables
2. **Health check fails:** Ensure port 5000 is accessible
3. **Database errors:** Verify DATABASE_URL is correct

### Commands for Debugging
```bash
# View container logs
docker logs <container-name>

# Run interactive shell
docker run -it tryroy-app:latest /bin/sh

# Clean Docker cache
docker system prune -a
```

## Recent Fixes (v2.0)
- Fixed esbuild bundling errors with Babel and Lightningcss
- Added TypeScript compiler fallback
- Updated externals configuration
- Added multiple deployment options
- Improved error handling and documentation
EOF

# Create ZIP package
echo "Creating ZIP package..."
cd tryroy-docker-package
zip -r ../tryroy-docker-complete.zip . -x "*.git*" "node_modules/*"
cd ..

# Clean up
rm -rf tryroy-docker-package dockerignore-updated

echo "✅ Package created: tryroy-docker-complete.zip"
echo "📦 Size: $(du -h tryroy-docker-complete.zip | cut -f1)"
echo ""
echo "Download instructions:"
echo "1. Download tryroy-docker-complete.zip"
echo "2. Extract the ZIP file"
echo "3. Run: chmod +x docker-build.sh && ./docker-build.sh"