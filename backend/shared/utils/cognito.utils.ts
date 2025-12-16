/**
 * Cognito Utilities
 * Helper functions for interacting with AWS Cognito User Pools
 */

import { CognitoIdentityProviderClient, AdminGetUserCommand } from '@aws-sdk/client-cognito-identity-provider';

const cognitoClient = new CognitoIdentityProviderClient({});

const USER_POOL_ID = process.env.COGNITO_USER_POOL_ID;

/**
 * Fetches user details from Cognito User Pool
 * @param userId - The Cognito user ID (sub)
 * @returns User details including email
 */
export async function getCognitoUserDetails(userId: string) {
  if (!USER_POOL_ID) {
    throw new Error('COGNITO_USER_POOL_ID environment variable is not set');
  }

  try {
    const command = new AdminGetUserCommand({
      UserPoolId: USER_POOL_ID,
      Username: userId,
    });

    const response = await cognitoClient.send(command);

    // Extract attributes from response
    const attributes = response.UserAttributes || [];
    const userDetails: Record<string, string> = {};

    for (const attr of attributes) {
      if (attr.Name && attr.Value) {
        userDetails[attr.Name] = attr.Value;
      }
    }

    return {
      userId,
      email: userDetails.email,
      firstName: userDetails.given_name,
      lastName: userDetails.family_name,
      name: userDetails.name,
      emailVerified: userDetails.email_verified === 'true',
      username: response.Username,
    };
  } catch (error) {
    console.error('Error fetching user details from Cognito:', error);
    throw new Error(`Failed to fetch user details: ${error}`);
  }
}

/**
 * Gets user email from Cognito User Pool
 * @param userId - The Cognito user ID (sub)
 * @returns User email address
 */
export async function getCognitoUserEmail(userId: string): Promise<string> {
  const userDetails = await getCognitoUserDetails(userId);
  
  if (!userDetails.email) {
    throw new Error(`No email found for user ${userId}`);
  }
  
  return userDetails.email;
}