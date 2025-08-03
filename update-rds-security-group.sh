#!/bin/bash

# AWS RDS Security Group Update Script
# This script adds Replit's IP to the RDS security group

echo "🔧 Updating AWS RDS Security Group for Replit Access"

# Variables
REPLIT_IP="35.222.11.226/32"
RDS_SG_ID="" # You need to find this from AWS Console
REGION="us-east-1"

# Check if security group ID is provided
if [ -z "$RDS_SG_ID" ]; then
    echo "❌ Error: RDS_SG_ID is not set"
    echo "   Please find your RDS security group ID from AWS Console:"
    echo "   1. Go to RDS → Databases → tryroy-production-db"
    echo "   2. Click on 'Connectivity & security' tab"
    echo "   3. Note the Security Group ID (e.g., sg-xxxxxxxxx)"
    echo "   4. Update this script with that ID"
    exit 1
fi

# Add inbound rule for Replit IP
echo "Adding inbound rule for Replit IP: $REPLIT_IP"

aws ec2 authorize-security-group-ingress \
    --group-id "$RDS_SG_ID" \
    --protocol tcp \
    --port 5432 \
    --cidr "$REPLIT_IP" \
    --region "$REGION" \
    --description "Replit development environment access"

if [ $? -eq 0 ]; then
    echo "✅ Successfully added Replit IP to security group"
    echo "   AWS RDS should now be accessible from Replit development environment"
else
    echo "❌ Failed to update security group"
    echo "   Please check AWS credentials and security group ID"
fi

echo ""
echo "📋 Manual Alternative (AWS Console):"
echo "   1. Go to AWS Console → EC2 → Security Groups"
echo "   2. Find your RDS security group (linked from RDS console)"
echo "   3. Edit inbound rules → Add rule"
echo "   4. Type: PostgreSQL, Port: 5432, Source: $REPLIT_IP"
echo "   5. Description: 'Replit development access'"