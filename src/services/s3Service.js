const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const path = require('path');
require('dotenv').config();

const region = process.env.AWS_REGION || 'us-east-1';
const bucketName = process.env.S3_BUCKET_NAME || 'app-uploads-private-storage-agy';

const clientConfig = {
  region,
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED'
};

if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
  clientConfig.credentials = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  };
}

const s3Client = new S3Client(clientConfig);

/**
 * Generates an S3 Presigned Upload URL for Frontend Direct Upload.
 * File payload goes 100% directly from Browser to S3 without passing through Backend server.
 */
async function generatePresignedUploadUrl(fileName, fileType) {
  const ext = path.extname(fileName || '');
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substring(2, 8);
  const key = `materials/${timestamp}_${randomStr}${ext}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key
  });

  // Presigned URL valid for 15 minutes (900 seconds)
  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 900 });

  // Permanent downloadable / viewable S3 object URL
  const fileUrl = process.env.S3_CUSTOM_DOMAIN
    ? `${process.env.S3_CUSTOM_DOMAIN}/${key}`
    : `https://${bucketName}.s3.${region}.amazonaws.com/${key}`;

  return {
    uploadUrl,
    fileUrl,
    key
  };
}

/**
 * Generates an S3 Presigned Download URL (for private buckets).
 */
async function generatePresignedDownloadUrl(key, expiresInSeconds = 3600) {
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key
  });
  return getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
}

/**
 * Deletes an S3 Object by key.
 */
async function deleteS3Object(key) {
  if (!key) return;
  try {
    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key
    });
    await s3Client.send(command);
  } catch (err) {
    console.warn('Lỗi xóa object từ S3:', err.message);
  }
}

/**
 * Formats a content_link into a Presigned Download URL if it points to an S3 object.
 */
async function formatContentLink(contentLink) {
  if (!contentLink) return contentLink;
  if (contentLink.includes('materials/')) {
    const rawKey = contentLink.split('materials/')[1];
    if (rawKey) {
      // Remove any existing presigned query params if stored
      const cleanKey = `materials/${rawKey.split('?')[0]}`;
      try {
        return await generatePresignedDownloadUrl(cleanKey, 86400); // 24 hours valid
      } catch (err) {
        console.warn('Lỗi sinh presigned download URL:', err.message);
      }
    }
  }
  return contentLink;
}

module.exports = {
  s3Client,
  generatePresignedUploadUrl,
  generatePresignedDownloadUrl,
  deleteS3Object,
  formatContentLink
};
