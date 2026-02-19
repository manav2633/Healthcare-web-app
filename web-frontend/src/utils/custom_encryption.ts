// utils/encryption.ts

// Simple encryption/decryption using Base64 and a secret key
// For production, consider using a proper encryption library like crypto-js

const SECRET_KEY = "your-secret-key-here-change-in-production"; // Change this in production

export const encryptTenantId = (tenantId: number): string => {
  try {
    // Create a string with tenant ID and timestamp for uniqueness
    const data = `${tenantId}|${Date.now()}|${SECRET_KEY}`;
    
    // Convert to Base64
    const encrypted = btoa(data);
    
    // Make it URL safe by replacing characters
    const urlSafe = encrypted
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
    
    return urlSafe;
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt tenant ID');
  }
};

export const decryptTenantId = (encryptedId: string): number | null => {
  try {
    // Reverse URL safe replacements
    let base64 = encryptedId
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    
    // Add padding if needed
    while (base64.length % 4) {
      base64 += '=';
    }
    
    // Decode from Base64
    const decrypted = atob(base64);
    
    // Extract tenant ID (format: tenantId|timestamp|secret)
    const parts = decrypted.split('|');
    
    if (parts.length !== 3 || parts[2] !== SECRET_KEY) {
      console.error('Invalid encrypted data or secret key mismatch');
      return null;
    }
    
    const tenantId = parseInt(parts[0]);
    
    if (isNaN(tenantId)) {
      console.error('Invalid tenant ID in encrypted data');
      return null;
    }
    
    return tenantId;
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
};