/**
 * GSI5 Migration Script
 * Week 11: Admin Backend System
 * 
 * Populates GSI5 keys for existing records to enable admin queries:
 * - User management queries (by role, status)
 * - Event approval queue
 * - Audit log setup
 * 
 * Run this after deploying DynamoDB changes with GSI5.
 * 
 * Usage:
 *   export TABLE_NAME=terrapin-events-dev
 *   npx ts-node migrate-admin-gsi5.ts
 */

import { DynamoDBClient, ScanCommand } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, BatchWriteCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME || 'terrapin-events-dev';

interface MigrationStats {
  usersProcessed: number;
  eventsProcessed: number;
  errors: number;
  startTime: number;
}

const stats: MigrationStats = {
  usersProcessed: 0,
  eventsProcessed: 0,
  errors: 0,
  startTime: Date.now(),
};

/**
 * Migrate user records to add GSI5 keys
 * GSI5PK: ADMIN#USER#ROLE
 * GSI5SK: {role}#{createdAt}#{userId}
 */
async function migrateUsers(): Promise<void> {
  console.log('\n🔄 Migrating user records...');
  
  let lastEvaluatedKey: Record<string, any> | undefined;
  
  do {
    const scanResult = await docClient.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: 'begins_with(PK, :userPrefix) AND begins_with(SK, :metadata)',
        ExpressionAttributeValues: {
          ':userPrefix': { S: 'USER#' },
          ':metadata': { S: 'METADATA' },
        },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    if (!scanResult.Items || scanResult.Items.length === 0) {
      break;
    }

    // Process in batches of 25 (DynamoDB limit)
    const batches = chunkArray(scanResult.Items, 25);
    
    for (const batch of batches) {
      const updatePromises = batch.map(async (item) => {
        try {
          const userId = item.PK.S?.replace('USER#', '');
          const role = item.role?.S || 'PARTICIPANT';
          const status = item.status?.S || 'ACTIVE';
          const createdAt = item.createdAt?.S || new Date().toISOString();
          
          await docClient.send(
            new UpdateCommand({
              TableName: TABLE_NAME,
              Key: {
                PK: item.PK.S,
                SK: item.SK.S,
              },
              UpdateExpression: 'SET GSI5PK = :gsi5pk, GSI5SK = :gsi5sk, #status = :status',
              ExpressionAttributeNames: {
                '#status': 'status',
              },
              ExpressionAttributeValues: {
                ':gsi5pk': `ADMIN#USER#ROLE`,
                ':gsi5sk': `${role}#${createdAt}#${userId}`,
                ':status': status,
              },
            })
          );
          
          stats.usersProcessed++;
          
          if (stats.usersProcessed % 10 === 0) {
            process.stdout.write(`\r   Processed ${stats.usersProcessed} users...`);
          }
        } catch (error) {
          console.error(`\n   ❌ Error migrating user ${item.PK.S}:`, error);
          stats.errors++;
        }
      });
      
      await Promise.all(updatePromises);
    }
    
    lastEvaluatedKey = scanResult.LastEvaluatedKey;
  } while (lastEvaluatedKey);
  
  console.log(`\n   ✅ Completed: ${stats.usersProcessed} users migrated`);
}

/**
 * Migrate pending approval events to add GSI5 keys
 * GSI5PK: ADMIN#APPROVAL
 * GSI5SK: {status}#{priority}#{submittedAt}#{eventId}
 */
async function migrateEvents(): Promise<void> {
  console.log('\n🔄 Migrating event records...');
  
  let lastEvaluatedKey: Record<string, any> | undefined;
  
  do {
    const scanResult = await docClient.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: 'begins_with(PK, :eventPrefix) AND #status = :pendingStatus',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':eventPrefix': { S: 'EVENT#' },
          ':pendingStatus': { S: 'PENDING_APPROVAL' },
        },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    if (!scanResult.Items || scanResult.Items.length === 0) {
      break;
    }

    const batches = chunkArray(scanResult.Items, 25);
    
    for (const batch of batches) {
      const updatePromises = batch.map(async (item) => {
        try {
          const eventId = item.PK.S?.replace('EVENT#', '');
          const status = 'PENDING';
          const priority = determinePriority(item);
          const submittedAt = item.createdAt?.S || new Date().toISOString();
          
          await docClient.send(
            new UpdateCommand({
              TableName: TABLE_NAME,
              Key: {
                PK: item.PK.S,
                SK: item.SK.S,
              },
              UpdateExpression: 'SET GSI5PK = :gsi5pk, GSI5SK = :gsi5sk',
              ExpressionAttributeValues: {
                ':gsi5pk': `ADMIN#APPROVAL`,
                ':gsi5sk': `${status}#${priority}#${submittedAt}#${eventId}`,
              },
            })
          );
          
          stats.eventsProcessed++;
          
          if (stats.eventsProcessed % 10 === 0) {
            process.stdout.write(`\r   Processed ${stats.eventsProcessed} events...`);
          }
        } catch (error) {
          console.error(`\n   ❌ Error migrating event ${item.PK.S}:`, error);
          stats.errors++;
        }
      });
      
      await Promise.all(updatePromises);
    }
    
    lastEvaluatedKey = scanResult.LastEvaluatedKey;
  } while (lastEvaluatedKey);
  
  console.log(`\n   ✅ Completed: ${stats.eventsProcessed} events migrated`);
}

/**
 * Determine event priority based on start date and capacity
 */
function determinePriority(event: Record<string, any>): string {
  const startDateTime = event.startDateTime?.S;
  const capacity = parseInt(event.capacity?.N || '0');
  
  if (!startDateTime) return 'MEDIUM';
  
  const eventDate = new Date(startDateTime);
  const now = new Date();
  const daysUntilEvent = (eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  
  // Urgent: Within 3 days or large capacity (>200)
  if (daysUntilEvent <= 3 || capacity > 200) return 'URGENT';
  
  // High: Within 7 days or capacity > 100
  if (daysUntilEvent <= 7 || capacity > 100) return 'HIGH';
  
  // Low: More than 14 days out
  if (daysUntilEvent > 14) return 'LOW';
  
  return 'MEDIUM';
}

/**
 * Create initial audit log for migration
 */
async function createMigrationAuditLog(): Promise<void> {
  console.log('\n🔄 Creating migration audit log...');
  
  const auditId = `AUDIT#${Date.now()}`;
  const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  
  try {
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `ADMIN#AUDIT#${date}`,
          SK: auditId,
        },
        UpdateExpression: `
          SET 
            GSI5PK = :gsi5pk,
            GSI5SK = :gsi5sk,
            #timestamp = :timestamp,
            userId = :userId,
            userName = :userName,
            #action = :action,
            #resource = :resource,
            resourceId = :resourceId,
            #details = :details,
            #status = :status
        `,
        ExpressionAttributeNames: {
          '#timestamp': 'timestamp',
          '#action': 'action',
          '#resource': 'resource',
          '#details': 'details',
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':gsi5pk': `ADMIN#AUDIT#${date}`,
          ':gsi5sk': `LOG#${Date.now()}`,
          ':timestamp': new Date().toISOString(),
          ':userId': 'SYSTEM',
          ':userName': 'System Migration',
          ':action': 'SYSTEM_CONFIG_UPDATED',
          ':resource': 'DynamoDB',
          ':resourceId': TABLE_NAME,
          ':details': JSON.stringify({
            migration: 'GSI5',
            usersProcessed: stats.usersProcessed,
            eventsProcessed: stats.eventsProcessed,
            errors: stats.errors,
          }),
          ':status': stats.errors === 0 ? 'SUCCESS' : 'FAILURE',
        },
      })
    );
    
    console.log('   ✅ Migration audit log created');
  } catch (error) {
    console.error('   ❌ Error creating audit log:', error);
  }
}

/**
 * Utility: Chunk array into smaller batches
 */
function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * Verify GSI5 is active
 */
async function verifyGSI5(): Promise<boolean> {
  console.log('\n🔍 Verifying GSI5 status...');
  
  try {
    const { exec } = require('child_process');
    const util = require('util');
    const execPromise = util.promisify(exec);
    
    const { stdout } = await execPromise(
      `aws dynamodb describe-table --table-name ${TABLE_NAME} --query 'Table.GlobalSecondaryIndexes[?IndexName==\`GSI5\`].[IndexName,IndexStatus]' --output text`
    );
    
    if (stdout.includes('ACTIVE')) {
      console.log('   ✅ GSI5 is ACTIVE');
      return true;
    } else {
      console.log('   ⚠️  GSI5 status:', stdout.trim());
      return false;
    }
  } catch (error) {
    console.error('   ❌ Error checking GSI5:', error);
    return false;
  }
}

/**
 * Print migration summary
 */
function printSummary(): void {
  const duration = ((Date.now() - stats.startTime) / 1000).toFixed(2);
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 MIGRATION SUMMARY');
  console.log('='.repeat(60));
  console.log(`Table:              ${TABLE_NAME}`);
  console.log(`Users Migrated:     ${stats.usersProcessed}`);
  console.log(`Events Migrated:    ${stats.eventsProcessed}`);
  console.log(`Errors:             ${stats.errors}`);
  console.log(`Duration:           ${duration}s`);
  console.log(`Status:             ${stats.errors === 0 ? '✅ SUCCESS' : '⚠️  COMPLETED WITH ERRORS'}`);
  console.log('='.repeat(60));
}

/**
 * Main migration flow
 */
async function main(): Promise<void> {
  console.log('\n' + '='.repeat(60));
  console.log('🚀 GSI5 MIGRATION STARTED');
  console.log('='.repeat(60));
  console.log(`Table: ${TABLE_NAME}`);
  console.log(`Time:  ${new Date().toISOString()}`);
  
  try {
    // Step 1: Verify GSI5 is active
    const isGSI5Active = await verifyGSI5();
    if (!isGSI5Active) {
      console.log('\n⚠️  Warning: GSI5 may not be ACTIVE yet. Continue anyway? (Ctrl+C to cancel)');
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
    
    // Step 2: Migrate users
    await migrateUsers();
    
    // Step 3: Migrate events
    await migrateEvents();
    
    // Step 4: Create audit log
    await createMigrationAuditLog();
    
    // Step 5: Print summary
    printSummary();
    
    console.log('\n✅ Migration completed successfully!');
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration
main();
