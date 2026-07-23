const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

const client = new SecretsManagerClient({
  region: process.env.AWS_REGION || 'us-east-1'
});

let cachedJwtSecret = null;

/**
 * Retrieves the JWT Secret Key.
 * 1. Uses process.env.JWT_SECRET if explicitly set (Local Development).
 * 2. Uses cached secret if already loaded in memory.
 * 3. Fetches from AWS Secrets Manager when deployed on EC2.
 */
async function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }

  if (cachedJwtSecret) {
    return cachedJwtSecret;
  }

  const secretName = process.env.JWT_SECRET_NAME || 'jwt-private-key';

  try {
    const command = new GetSecretValueCommand({
      SecretId: secretName,
      VersionStage: 'AWSCURRENT'
    });

    const response = await client.send(command);
    cachedJwtSecret = response.SecretString;
    console.log(`[SecretsManager] Successfully loaded secret '${secretName}'`);
    return cachedJwtSecret;
  } catch (error) {
    console.error(`[SecretsManager] Error fetching secret '${secretName}':`, error.message);
    throw new Error('Could not retrieve JWT secret from Secrets Manager');
  }
}

module.exports = { getJwtSecret };
