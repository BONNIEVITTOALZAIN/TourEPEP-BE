import crypto from 'crypto';

/**
 * Generate SHA-256 hash from a file buffer
 * Used for duplicate image detection
 * @param {Buffer} buffer - File buffer
 * @returns {string} SHA-256 hash hex string
 */
export function generateFileHash(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}
