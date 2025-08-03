#!/bin/bash

# SSL Certificate and Domain Setup Script for Try Roy
# Usage: ./ssl-domain-setup.sh your-domain.com

DOMAIN=$1
REGION="us-east-1"
ALB_NAME="tryroy-fargate-alb"

if [ -z "$DOMAIN" ]; then
    echo "❌ Please provide a domain name"
    echo "Usage: $0 your-domain.com"
    exit 1
fi

echo "🔒 Setting up SSL certificate for domain: $DOMAIN"
echo "================================================="

# Step 1: Request SSL Certificate
echo "📋 Step 1: Requesting SSL certificate..."
CERT_ARN=$(aws acm request-certificate \
  --domain-name "$DOMAIN" \
  --subject-alternative-names "www.$DOMAIN" "api.$DOMAIN" \
  --validation-method DNS \
  --region $REGION \
  --query 'CertificateArn' \
  --output text)

if [ -z "$CERT_ARN" ]; then
    echo "❌ Failed to request certificate"
    exit 1
fi

echo "✅ Certificate requested: $CERT_ARN"

# Step 2: Wait for certificate details to be available
echo "📋 Step 2: Getting DNS validation records..."
sleep 10

aws acm describe-certificate \
  --certificate-arn "$CERT_ARN" \
  --region $REGION \
  --query 'Certificate.DomainValidationOptions[].ResourceRecord' \
  --output table

echo ""
echo "📋 Step 3: DNS Configuration Instructions"
echo "========================================="
echo ""
echo "IMPORTANT: Add these DNS records to your domain:"
echo ""

# Get validation records
aws acm describe-certificate \
  --certificate-arn "$CERT_ARN" \
  --region $REGION \
  --query 'Certificate.DomainValidationOptions[].[DomainName,ResourceRecord.Name,ResourceRecord.Type,ResourceRecord.Value]' \
  --output table

echo ""
echo "📋 Step 4: Create Route 53 Hosted Zone (Optional)"
echo "================================================="
echo ""
echo "If you want to use AWS Route 53 for DNS:"
echo ""
echo "aws route53 create-hosted-zone --name $DOMAIN --caller-reference $(date +%s)"
echo ""

# Step 5: Get ALB ARN for HTTPS listener
ALB_ARN=$(aws elbv2 describe-load-balancers \
  --names $ALB_NAME \
  --region $REGION \
  --query 'LoadBalancers[0].LoadBalancerArn' \
  --output text)

echo "📋 Step 5: Configure HTTPS Listener (Run after DNS validation)"
echo "=============================================================="
echo ""
echo "After DNS validation is complete, run:"
echo ""
echo "aws elbv2 create-listener \\"
echo "  --load-balancer-arn $ALB_ARN \\"
echo "  --protocol HTTPS \\"
echo "  --port 443 \\"
echo "  --certificates CertificateArn=$CERT_ARN \\"
echo "  --default-actions Type=forward,TargetGroupArn=\$(aws elbv2 describe-target-groups --names tryroy-fargate-targets --query 'TargetGroups[0].TargetGroupArn' --output text) \\"
echo "  --region $REGION"
echo ""

echo "📋 Step 6: Create DNS A Record"
echo "==============================="
echo ""
echo "Point $DOMAIN to your load balancer:"
echo ""
ALB_DNS=$(aws elbv2 describe-load-balancers --names $ALB_NAME --query 'LoadBalancers[0].DNSName' --output text --region $REGION)
echo "Create an A record (or ALIAS record in Route 53):"
echo "Name: $DOMAIN"
echo "Value: $ALB_DNS"
echo ""

echo "🎉 SSL Certificate Setup Initiated!"
echo "==================================="
echo ""
echo "Next Steps:"
echo "1. Add the DNS validation records shown above to your domain"
echo "2. Wait for certificate validation (5-30 minutes)"
echo "3. Run the HTTPS listener creation command"
echo "4. Create DNS A record pointing to the load balancer"
echo "5. Test: https://$DOMAIN"
echo ""
echo "Certificate ARN: $CERT_ARN"
echo "Load Balancer: $ALB_DNS"