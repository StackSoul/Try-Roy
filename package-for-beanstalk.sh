#!/bin/bash

# Package Try Roy application for Elastic Beanstalk deployment
echo "📦 Packaging Try Roy for Elastic Beanstalk..."

# Create deployment directory
mkdir -p beanstalk-deployment
cd beanstalk-deployment

# Copy application files (exclude development files)
cp -r ../server .
cp -r ../client .
cp -r ../shared .
cp ../package.json .
cp ../package-lock.json .

# Create .ebextensions for advanced configuration
mkdir -p .ebextensions

# Create Node.js configuration
cat > .ebextensions/nodejs.config << 'EOF'
option_settings:
  aws:elasticbeanstalk:container:nodejs:
    NodeCommand: "npm start"
    NodeVersion: 20.x
  aws:elasticbeanstalk:application:environment:
    NODE_ENV: production
    NPM_USE_PRODUCTION: false
EOF

# Create health check configuration
cat > .ebextensions/health.config << 'EOF'
option_settings:
  aws:elasticbeanstalk:healthreporting:system:
    SystemType: enhanced
  aws:elasticbeanstalk:application:
    Application Healthcheck URL: /api/health
EOF

# Create secrets configuration for API keys
cat > .ebextensions/secrets.config << 'EOF'
option_settings:
  aws:elasticbeanstalk:application:environment:
    OPENAI_API_KEY: '{{resolve:secretsmanager:tryroy/production/api-keys:SecretString:OPENAI_API_KEY}}'
    GEMINI_API_KEY: '{{resolve:secretsmanager:tryroy/production/api-keys:SecretString:GEMINI_API_KEY}}'
    DEEPGRAM_API_KEY: '{{resolve:secretsmanager:tryroy/production/api-keys:SecretString:DEEPGRAM_API_KEY}}'
    SENDGRID_API_KEY: '{{resolve:secretsmanager:tryroy/production/api-keys:SecretString:SENDGRID_API_KEY}}'
    ASSEMBLYAI_API_KEY: '{{resolve:secretsmanager:tryroy/production/api-keys:SecretString:ASSEMBLYAI_API_KEY}}'
    STRIPE_SECRET_KEY: '{{resolve:secretsmanager:tryroy/production/api-keys:SecretString:STRIPE_SECRET_KEY}}'
    SESSION_SECRET: '{{resolve:secretsmanager:tryroy/production/api-keys:SecretString:SESSION_SECRET}}'
    WEBHOOK_AUTH_SECRET: '{{resolve:secretsmanager:tryroy/production/api-keys:SecretString:WEBHOOK_AUTH_SECRET}}'
EOF

# Update package.json for Beanstalk
cat > package.json << 'EOF'
{
  "name": "tryroy-app",
  "version": "1.0.0",
  "description": "Try Roy AI Learning Platform",
  "main": "server/index.ts",
  "scripts": {
    "start": "node server/index.js",
    "build": "tsc && npm run build:client",
    "build:client": "cd client && npm run build",
    "dev": "tsx server/index.ts"
  },
  "engines": {
    "node": "20.x",
    "npm": ">=10.0.0"
  }
}
EOF

# Create deployment ZIP
zip -r ../tryroy-app-v1.0.0.zip . -x "*.git*" "node_modules/*" "*.log"

echo "✅ Deployment package created: tryroy-app-v1.0.0.zip"
echo "📤 Upload to S3 bucket: tryroy-deployments-1754034797"

# Upload to S3 for Beanstalk deployment
aws s3 cp ../tryroy-app-v1.0.0.zip s3://tryroy-deployments-1754034797/tryroy-app-v1.0.0.zip --region us-east-1

echo "🚀 Ready for Elastic Beanstalk deployment!"