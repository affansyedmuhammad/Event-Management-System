/**
 * Post-Confirmation Lambda Trigger
 * TEMS - Terrapin Events Management System
 * 
 * Handles user initialization after Cognito signup confirmation:
 * 1. Assigns user to default "Participants" Cognito group
 * 2. Sets custom:role attribute to PARTICIPANT
 * 3. Creates user record in DynamoDB
 */

import {
  CognitoIdentityProviderClient,
  AdminAddUserToGroupCommand,
  AdminUpdateUserAttributesCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { PostConfirmationTriggerEvent, PostConfirmationTriggerHandler } from 'aws-lambda';

// ============================================================================
// Clients
// ============================================================================

const cognitoClient = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION });
const dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION }));

// ============================================================================
// Constants
// ============================================================================

const TABLE_NAME = process.env.TABLE_NAME!;
const DEFAULT_GROUP = 'Participants';
const DEFAULT_ROLE = 'PARTICIPANT';

// ============================================================================
// Types
// ============================================================================

interface UserAttributes {
  sub: string;
  email: string;
  email_verified?: string;
  given_name?: string;
  family_name?: string;
  [key: string]: string | undefined;
}

// ============================================================================
// Main Handler
// ============================================================================

export const handler: PostConfirmationTriggerHandler = async (
  event: PostConfirmationTriggerEvent
) => {
  console.log('Post-confirmation trigger invoked:', JSON.stringify(event, null, 2));

  try {
    // Extract information from the event (no environment variables needed!)
    const { userPoolId, userName, region } = event;
    const attributes = event.request.userAttributes as UserAttributes;

    // Extract user information
    const userId = attributes.sub;
    const email = attributes.email;
    const givenName = attributes.given_name || '';
    const familyName = attributes.family_name || '';

    console.log(`Processing user: ${email} (${userId}) in pool: ${userPoolId}`);

    // Step 1: Add user to default Participants group
    await assignUserToGroup(userPoolId, userName);

    // Step 2: Set custom:role attribute
    await setRoleAttribute(userPoolId, userName);

    // Step 3: Create user record in DynamoDB
    await createUserRecord({
      userId,
      email,
      givenName,
      familyName,
    });

    console.log(`Successfully initialized user: ${email}`);

    return event;
  } catch (error) {
    console.error('Error in post-confirmation trigger:', error);
    // Don't throw - we don't want to block user signup if post-processing fails
    // The user can still use the system, and admin can fix their role later
    return event;
  }
};

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Assigns user to the default Participants Cognito group
 */
async function assignUserToGroup(userPoolId: string, username: string): Promise<void> {
  try {
    const command = new AdminAddUserToGroupCommand({
      UserPoolId: userPoolId,
      Username: username,
      GroupName: DEFAULT_GROUP,
    });

    await cognitoClient.send(command);
    console.log(`Added user ${username} to group: ${DEFAULT_GROUP}`);
  } catch (error) {
    console.error(`Failed to add user to group ${DEFAULT_GROUP}:`, error);
    throw error;
  }
}

/**
 * Sets the custom:role attribute for the user
 */
async function setRoleAttribute(userPoolId: string, username: string): Promise<void> {
  try {
    const command = new AdminUpdateUserAttributesCommand({
      UserPoolId: userPoolId,
      Username: username,
      UserAttributes: [
        {
          Name: 'custom:role',
          Value: DEFAULT_ROLE,
        },
      ],
    });

    await cognitoClient.send(command);
    console.log(`Set custom:role attribute to ${DEFAULT_ROLE} for user ${username}`);
  } catch (error) {
    console.error('Failed to set role attribute:', error);
    throw error;
  }
}

/**
 * Creates user record in DynamoDB
 */
async function createUserRecord(user: {
  userId: string;
  email: string;
  givenName: string;
  familyName: string;
}): Promise<void> {
  const now = new Date().toISOString();

  const userItem = {
    PK: `USER#${user.userId}`,
    SK: 'METADATA',
    EntityType: 'USER',
    userId: user.userId,
    email: user.email.toLowerCase(),
    givenName: user.givenName,
    familyName: user.familyName,
    role: DEFAULT_ROLE,
    status: 'ACTIVE',
    createdAt: now,
    updatedAt: now,

    // GSI1: User by email
    GSI1PK: `USER#EMAIL`,
    GSI1SK: user.email.toLowerCase(),

    // GSI2: Users by role
    GSI2PK: `USER#ROLE#${DEFAULT_ROLE}`,
    GSI2SK: now,
  };

  try {
    const command = new PutCommand({
      TableName: TABLE_NAME,
      Item: userItem,
      ConditionExpression: 'attribute_not_exists(PK)',
    });

    await dynamoClient.send(command);
    console.log(`Created DynamoDB record for user: ${user.email}`);
  } catch (error) {
    // If user already exists, that's okay
    if ((error as { name: string }).name === 'ConditionalCheckFailedException') {
      console.log(`User record already exists for: ${user.email}`);
      return;
    }
    console.error('Failed to create user record in DynamoDB:', error);
    throw error;
  }
}
