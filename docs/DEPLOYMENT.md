# TEMS Deployment Guide
## Complete Deployment Instructions

**Version:** 1.0  
**Last Updated:** December 6, 2025

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Backend Deployment](#backend-deployment)
4. [Frontend Deployment](#frontend-deployment)
5. [Post-Deployment Verification](#post-deployment-verification)
6. [Rollback Procedures](#rollback-procedures)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Tools
- Node.js 20.x or higher
- npm 9.x or higher
- AWS CLI v2
- Serverless Framework CLI
- Git

### AWS Requirements
- AWS Account with admin access
- AWS CLI configured with credentials
- Sufficient service quotas:
  - Lambda: 50+ concurrent executions
  - DynamoDB: On-demand capacity
  - API Gateway: Standard limits
  - SES: Production access (for email)

### Installation Commands

```bash
# Install Node.js (via nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# Install Serverless Framework
npm install -g serverless

# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Verify installations
node --version  # Should show v20.x.x
npm --version   # Should show 9.x.x
serverless --version
aws --version
```

---

## Environment Setup

### 1. Clone Repository

```bash
git clone https://github.com/shantanu-gonade/terrapin-events.git
cd terrapin-events
```

### 2. Configure AWS Credentials

```bash
# Configure AWS CLI
aws configure
# Enter:
# - AWS Access Key ID
# - AWS Secret Access Key
# - Default region (us-east-1)
# - Default output format (json)

# Verify credentials
aws sts get-caller-identity
```

### 3. Backend Configuration

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env with your values
nano .env
```

**Required Environment Variables:**
```bash
# AWS Configuration
AWS_ACCOUNT_ID=067970015578
AWS_REGION=us-east-1
STAGE=dev  # or prod

# Service Names
DYNAMODB_TABLE_NAME=terrapin-events-dynamodb-${STAGE}
COGNITO_USER_POOL_ID=<will-be-created>
EVENT_BUS_NAME=terrapin-events-lambdas-${STAGE}

# Email Configuration
SES_FROM_EMAIL=your-email@umd.edu
SES_REPLY_TO_EMAIL=your-email@umd.edu

# API Configuration
APPSYNC_API_URL=<will-be-created>
```

### 4. Frontend Configuration

```bash
cd ../frontend

# Install dependencies
npm install

# Create environment file
cp .env.local.example .env.local

# Edit .env.local
nano .env.local
```

**Required Environment Variables:**
```bash
# AWS Amplify Configuration
NEXT_PUBLIC_AWS_REGION=us-east-1
NEXT_PUBLIC_COGNITO_USER_POOL_ID=<from-backend-deployment>
NEXT_PUBLIC_COGNITO_CLIENT_ID=<from-backend-deployment>
NEXT_PUBLIC_APPSYNC_URL=<from-backend-deployment>
NEXT_PUBLIC_APPSYNC_API_KEY=<from-backend-deployment>

# Application Configuration
NEXT_PUBLIC_APP_NAME=TEMS
NEXT_PUBLIC_APP_URL=https://tems.umd.edu
```

---

## Backend Deployment

### Step 1: Deploy Infrastructure

```bash
cd backend

# Deploy infrastructure only (first time)
serverless deploy --stage dev --verbose

# This creates:
# - DynamoDB table
# - Cognito User Pool
# - AppSync API
# - EventBridge Event Bus
# - SES configuration
# - S3 buckets
```

**Expected Output:**
```
Service deployed to stack terrapin-events-dev (104s)

endpoints:
  appsync: https://xxx.appsync-api.us-east-1.amazonaws.com/graphql

functions:
  createEvent: terrapin-events-lambdas-createEvent-dev
  updateEvent: terrapin-events-lambdas-updateEvent-dev
  ... (50+ more functions)

Stack Outputs:
  UserPoolId: us-east-1_xxxxxx
  UserPoolClientId: xxxxxxxxxx
  AppSyncApiUrl: https://xxx.appsync-api.us-east-1.amazonaws.com/graphql
  DynamoDBTableName: terrapin-events-dynamodb-dev
```

### Step 2: Save Output Values

```bash
# Get stack outputs
aws cloudformation describe-stacks \
  --stack-name terrapin-events-dev \
  --query 'Stacks[0].Outputs' \
  --output table

# Copy these values to .env file
```

### Step 3: Deploy Services

```bash
# Deploy all services
npm run deploy:dev

# Or deploy specific services
cd services/events
serverless deploy --stage dev

cd ../registrations
serverless deploy --stage dev

# etc.
```

### Step 4: Configure SES

```bash
# Verify email address for sending
aws ses verify-email-identity \
  --email-address your-email@umd.edu \
  --region us-east-1

# Check verification status
aws ses get-identity-verification-attributes \
  --identities your-email@umd.edu \
  --region us-east-1

# Request production access (if needed)
# https://aws.amazon.com/ses/request-production-access/
```

### Step 5: Create Admin User

```bash
# Create admin user via Cognito
aws cognito-idp admin-create-user \
  --user-pool-id us-east-1_xxxxxx \
  --username admin@umd.edu \
  --user-attributes Name=email,Value=admin@umd.edu Name=custom:role,Value=ADMIN \
  --temporary-password "TempPassword123!" \
  --message-action SUPPRESS

# User will be prompted to change password on first login
```

---

## Frontend Deployment

### Step 1: Build Frontend

```bash
cd frontend

# Update .env.local with backend outputs
nano .env.local

# Build production bundle
npm run build

# Verify build
npm run start
# Open http://localhost:3000 to test
```

### Step 2: Deploy to S3

```bash
# Create S3 bucket
aws s3 mb s3://tems-frontend-dev

# Enable static website hosting
aws s3 website s3://tems-frontend-dev \
  --index-document index.html \
  --error-document error.html

# Upload build files
aws s3 sync .next/static s3://tems-frontend-dev/_next/static \
  --cache-control "public, max-age=31536000, immutable"

aws s3 sync out s3://tems-frontend-dev \
  --cache-control "public, max-age=0, must-revalidate"
```

### Step 3: Configure CloudFront

```bash
# Create CloudFront distribution
aws cloudfront create-distribution \
  --origin-domain-name tems-frontend-dev.s3.us-east-1.amazonaws.com \
  --default-root-object index.html

# Get distribution ID
aws cloudfront list-distributions \
  --query "DistributionList.Items[?Origins.Items[0].DomainName=='tems-frontend-dev.s3.us-east-1.amazonaws.com'].Id" \
  --output text

# Wait for distribution to deploy (15-20 minutes)
aws cloudfront wait distribution-deployed \
  --id DISTRIBUTION_ID
```

### Step 4: Configure Custom Domain (Optional)

```bash
# Request SSL certificate in ACM (us-east-1)
aws acm request-certificate \
  --domain-name tems.umd.edu \
  --validation-method DNS \
  --region us-east-1

# Add DNS validation records to Route 53

# Update CloudFront distribution with custom domain
aws cloudfront update-distribution \
  --id DISTRIBUTION_ID \
  --aliases tems.umd.edu
```

---

## Post-Deployment Verification

### Backend Verification

```bash
# Test GraphQL API
curl -X POST \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{"query":"{ listEvents(limit: 5) { items { id title } } }"}' \
  https://xxx.appsync-api.us-east-1.amazonaws.com/graphql

# Check Lambda functions
aws lambda list-functions \
  --query 'Functions[?starts_with(FunctionName, `terrapin-events`)].FunctionName' \
  --output table

# Verify DynamoDB table
aws dynamodb describe-table \
  --table-name terrapin-events-dynamodb-dev \
  --query 'Table.TableStatus'

# Check EventBridge rules
aws events list-rules \
  --event-bus-name terrapin-events-lambdas-dev
```

### Frontend Verification

```bash
# Test CloudFront distribution
curl -I https://xxx.cloudfront.net

# Test main routes
curl https://tems.umd.edu
curl https://tems.umd.edu/events
curl https://tems.umd.edu/calendar
```

### End-to-End Testing

1. **User Registration:**
   - Navigate to `/register`
   - Create account with @umd.edu email
   - Verify email received
   - Complete registration

2. **Event Discovery:**
   - Browse events on homepage
   - Test search functionality
   - Filter events by category/date
   - View event details

3. **Registration Flow:**
   - Register for an event
   - Receive confirmation email
   - View QR code in dashboard
   - Test cancellation

4. **Admin Functions:**
   - Login as admin
   - Access admin dashboard
   - Approve/reject events
   - View analytics

---

## Monitoring Setup

### CloudWatch Alarms

```bash
# Create alarm for Lambda errors
aws cloudwatch put-metric-alarm \
  --alarm-name tems-lambda-errors-dev \
  --alarm-description "Alert on Lambda errors" \
  --metric-name Errors \
  --namespace AWS/Lambda \
  --statistic Sum \
  --period 300 \
  --evaluation-periods 1 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold \
  --alarm-actions arn:aws:sns:us-east-1:ACCOUNT_ID:tems-alerts

# Create alarm for DynamoDB throttling
aws cloudwatch put-metric-alarm \
  --alarm-name tems-dynamodb-throttles-dev \
  --metric-name UserErrors \
  --namespace AWS/DynamoDB \
  --statistic Sum \
  --period 60 \
  --evaluation-periods 2 \
  --threshold 10 \
  --comparison-operator GreaterThanThreshold
```

### CloudWatch Dashboard

```bash
# Create monitoring dashboard
aws cloudwatch put-dashboard \
  --dashboard-name tems-dev \
  --dashboard-body file://cloudwatch-dashboard.json
```

---

## Rollback Procedures

### Backend Rollback

```bash
# List deployments
serverless deploy list --stage dev

# Rollback to previous version
serverless rollback --timestamp TIMESTAMP --stage dev

# Or rollback specific function
serverless rollback function --function createEvent --stage dev
```

### Frontend Rollback

```bash
# Invalidate CloudFront cache
aws cloudfront create-invalidation \
  --distribution-id DISTRIBUTION_ID \
  --paths "/*"

# Deploy previous version
git checkout PREVIOUS_COMMIT
npm run build
aws s3 sync out s3://tems-frontend-dev
```

---

## Troubleshooting

### Common Deployment Issues

#### Issue: Serverless Deploy Fails

**Error:** `Cannot find module 'typescript'`

**Solution:**
```bash
cd backend
rm -rf node_modules package-lock.json
npm install
npm run deploy:dev
```

#### Issue: Lambda Function Timeout

**Error:** `Task timed out after 15.00 seconds`

**Solution:**
```yaml
# serverless.yml
functions:
  createEvent:
    timeout: 30  # Increase timeout
```

#### Issue: DynamoDB Throttling

**Error:** `ProvisionedThroughputExceededException`

**Solution:**
```bash
# Switch to on-demand billing mode
aws dynamodb update-table \
  --table-name terrapin-events-dynamodb-dev \
  --billing-mode PAY_PER_REQUEST
```

#### Issue: SES Email Not Sending

**Error:** `Email address is not verified`

**Solution:**
```bash
# Verify sender email
aws ses verify-email-identity \
  --email-address your-email@umd.edu

# Check verification status
aws ses get-identity-verification-attributes \
  --identities your-email@umd.edu
```

#### Issue: CORS Errors in Frontend

**Error:** `Access-Control-Allow-Origin header is missing`

**Solution:**
```typescript
// next.config.ts
async headers() {
  return [
    {
      source: '/api/:path*',
      headers: [
        { key: 'Access-Control-Allow-Origin', value: '*' },
        { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE' },
      ],
    },
  ];
}
```

---

## Security Checklist

Before going to production:

- [ ] Change default admin password
- [ ] Enable MFA for admin accounts
- [ ] Rotate API keys
- [ ] Review IAM roles and permissions
- [ ] Enable CloudTrail logging
- [ ] Configure AWS Config rules
- [ ] Set up AWS GuardDuty
- [ ] Enable AWS WAF on CloudFront
- [ ] Configure S3 bucket policies
- [ ] Review security group rules
- [ ] Enable encryption at rest
- [ ] Configure backup policies

---

## Performance Optimization

```bash
# Enable Lambda provisioned concurrency
aws lambda put-provisioned-concurrency-config \
  --function-name terrapin-events-lambdas-createEvent-dev \
  --provisioned-concurrent-executions 5

# Enable DynamoDB auto-scaling
aws application-autoscaling register-scalable-target \
  --service-namespace dynamodb \
  --resource-id table/terrapin-events-dynamodb-dev \
  --scalable-dimension dynamodb:table:ReadCapacityUnits \
  --min-capacity 5 \
  --max-capacity 100

# Enable CloudFront caching
aws cloudfront update-distribution \
  --id DISTRIBUTION_ID \
  --default-cache-behavior DefaultTTL=86400,MaxTTL=31536000
```

---

## Cost Optimization

```bash
# Set Lambda memory based on profiling
aws lambda update-function-configuration \
  --function-name createEvent \
  --memory-size 512  # Adjust based on actual usage

# Enable S3 Intelligent-Tiering
aws s3api put-bucket-intelligent-tiering-configuration \
  --bucket tems-frontend-dev \
  --id intelligent-tiering

# Configure DynamoDB on-demand mode
aws dynamodb update-table \
  --table-name terrapin-events-dynamodb-dev \
  --billing-mode PAY_PER_REQUEST
```

---

## Backup and Recovery

```bash
# Enable DynamoDB point-in-time recovery
aws dynamodb update-continuous-backups \
  --table-name terrapin-events-dynamodb-dev \
  --point-in-time-recovery-specification PointInTimeRecoveryEnabled=true

# Create DynamoDB on-demand backup
aws dynamodb create-backup \
  --table-name terrapin-events-dynamodb-dev \
  --backup-name tems-backup-$(date +%Y%m%d)

# Enable S3 versioning
aws s3api put-bucket-versioning \
  --bucket tems-frontend-dev \
  --versioning-configuration Status=Enabled
```

---

## Support

**Deployment Issues:**
- Check CloudWatch Logs
- Review GitHub Actions logs
- Contact: devops@tems.umd.edu

**AWS Issues:**
- AWS Support Center
- AWS re:Post community

---

**Document Version:** 1.0  
**Last Updated:** December 6, 2025  
**Maintained By:** DevOps Team
