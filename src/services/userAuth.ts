/**
 * Password complexity validation and PBKDF2 hashing using Web Crypto API.
 * Passwords must include letters, numbers, and symbols (minimum 6 characters).
 */

export interface PasswordValidationResult {
  valid: boolean;
  hasMinLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  errors: string[];
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  const hasMinLength = password.length >= 6;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9\s]/.test(password);

  const errors: string[] = [];
  if (!hasMinLength) errors.push('mínimo de 6 caracteres');
  if (!hasLetter) errors.push('pelo menos uma letra');
  if (!hasNumber) errors.push('pelo menos um número');
  if (!hasSymbol) errors.push('pelo menos um símbolo (ex: @, #, !, $)');

  return {
    valid: hasMinLength && hasLetter && hasNumber && hasSymbol,
    hasMinLength,
    hasLetter,
    hasNumber,
    hasSymbol,
    errors,
  };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

async function derivePBKDF2(password: string, salt: Uint8Array): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return bytesToHex(new Uint8Array(derivedBits));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hashHex = await derivePBKDF2(password, salt);
  return `${bytesToHex(salt)}:${hashHex}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return false;
    const [saltHex, expectedHashHex] = parts;
    if (!saltHex || !expectedHashHex) return false;

    const salt = hexToBytes(saltHex);
    const actualHashHex = await derivePBKDF2(password, salt);

    if (actualHashHex.length !== expectedHashHex.length) return false;
    let diff = 0;
    for (let i = 0; i < actualHashHex.length; i++) {
      diff |= actualHashHex.charCodeAt(i) ^ expectedHashHex.charCodeAt(i);
    }
    return diff === 0;
  } catch {
    return false;
  }
}
