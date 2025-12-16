# Auth Triggers Service

Cognito Lambda triggers for TEMS user initialization.

## Overview

This service handles post-signup user initialization through Cognito Lambda triggers.

## Post-Confirmation Trigger

Executes after a user confirms their email address. Performs:

1. **Group Assignment**: Adds new users to the default "Participants" Cognito group
2. **Role Attribute**: Sets `custom:role` attribute to `PARTICIPANT`
3. **DynamoDB Record**: Creates user record in the TEMS database

## Architecture

```
User Signup → Email Verification → Post-Confirmation Trigger
                                           ↓
                        ┌──────────────────┼──────────────────┐
                        ↓                  ↓                  ↓
                 Add to Group      Set custom:role    Create DynamoDB Record
                 (Participants)      (PARTICIPANT)     (USER#<userId>)
```

## Role Assignment Strategy

### Primary: Cognito Groups
- **Administrators** (Precedence: 1)
- **Organizers** (Precedence: 2)  
- **Participants** (Precedence: 3)

### Fallback: Custom Attribute
- `custom:role` attribute for backwards compatibility

### Frontend Priority
1. Read from `cognito:groups` claim in access token
2. Fall back to `custom:role` attribute
3. Default to `PARTICIPANT` if neither available

## Deployment

### Prerequisites
- Cognito User Pool deployed
- DynamoDB table deployed
- Proper IAM permissions configured

### Deploy
```bash
cd backend/services/auth-triggers
npm install
npm run deploy
```

### Verify
```bash
# View trigger logs
npm run logs

# Test by creating a new user
aws cognito-idp sign-up \
  --client-id <CLIENT_ID> \
  --username test@umd.edu \
  --password Test123!@# \
  --user-attributes Name=email,Value=test@umd.edu Name=given_name,Value=Test Name=family_name,Value=User
```

## Error Handling

The trigger is designed to be non-blocking:
- If group assignment fails, user can still log in
- If DynamoDB creation fails, admin can manually create the record
- Errors are logged to CloudWatch for monitoring

## Environment Variables

- `TABLE_NAME`: DynamoDB table name (from exports)
- `USER_POOL_ID`: Cognito User Pool ID (from exports)
- `AWS_REGION`: AWS region (auto-set)

## Permissions

The Lambda function requires:

### DynamoDB
- `dynamodb:PutItem` - Create user records
- `dynamodb:GetItem` - Check for existing records

### Cognito
- `cognito-idp:AdminAddUserToGroup` - Assign users to groups
- `cognito-idp:AdminUpdateUserAttributes` - Set custom attributes

## Testing

```bash
# Unit tests (TODO)
npm test

# Manual test
1. Sign up a new user in the app
2. Verify user is in "Participants" group:
   aws cognito-idp admin-list-groups-for-user \
     --user-pool-id <USER_POOL_ID> \
     --username <USERNAME>

3. Check custom:role attribute:
   aws cognito-idp admin-get-user \
     --user-pool-id <USER_POOL_ID> \
     --username <USERNAME>

4. Verify DynamoDB record:
   aws dynamodb get-item \
     --table-name <TABLE_NAME> \
     --key '{"PK":{"S":"USER#<userId>"},"SK":{"S":"METADATA"}}'
```

## Monitoring

CloudWatch Logs Group: `/aws/lambda/terrapin-events-auth-triggers-dev-postConfirmation`

Key metrics to monitor:
- Lambda invocations
- Error rate
- Duration
- DynamoDB write failures
- Cognito API failures

## Troubleshooting

### User not in group after signup
Check CloudWatch logs for the post-confirmation trigger execution.

### custom:role not set
Verify the attribute is defined in Cognito User Pool schema and WriteAttributes are configured.

### DynamoDB record missing
Check Lambda IAM permissions and table name configuration.

### Group assignment fails
Ensure groups exist in User Pool and Lambda has proper permissions.
