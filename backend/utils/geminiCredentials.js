import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import db from '../src/index.js';
import { geminiSettings as settings } from '../models/gemini.model.js';

export class CredentialError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function encryptionSecret() {
  const secret = process.env.GEMINI_KEY_ENCRYPTION_SECRET?.trim();
  if (!secret || !/^[A-Za-z0-9+/]{43}=$/.test(secret)) return null;
  const bytes = Buffer.from(secret, 'base64');
  return bytes.length === 32 && bytes.toString('base64') === secret ? bytes : null;
}

export function requireSecret() {
  const secret = encryptionSecret();
  if (!secret)
    throw new CredentialError(
      503,
      'key_storage_unavailable',
      'Personal key storage is unavailable. You can still choose the Shefuシ default.',
    );
  return secret;
}

// Bind each key to its account and format version. Layout: 12-byte nonce, 16-byte tag, ciphertext.
const context = (userId) => Buffer.from('shefu:gemini:v1:' + userId);
export function sealKey(userId, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', requireSecret(), iv);
  cipher.setAAD(context(userId));
  const encrypted = Buffer.concat([cipher.update(key, 'utf8'), cipher.final()]);
  return {
    encryptedKey: Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64'),
    keyId: createHash('sha256').update(context(userId)).update(key).digest('hex').slice(0, 8),
  };
}

export function openKey(userId, value) {
  const secret = requireSecret();
  try {
    const bytes = Buffer.from(value, 'base64');
    if (bytes.length <= 28 || bytes.toString('base64') !== value) throw Error();
    const decipher = createDecipheriv('aes-256-gcm', secret, bytes.subarray(0, 12));
    decipher.setAAD(context(userId));
    decipher.setAuthTag(bytes.subarray(12, 28));
    const plaintext = Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
    try {
      return plaintext.toString('utf8');
    } finally {
      plaintext.fill(0);
    }
  } catch {
    throw new CredentialError(
      503,
      'key_unreadable',
      'Your personal key could not be opened. Replace it or explicitly choose the Shefuシ default.',
    );
  }
}

export const publicFields = {
  personal: settings.personal,
  keyId: settings.keyId,
  promptSeen: settings.promptSeen,
};

export function publicStatus(row) {
  return {
    source: row?.personal ? 'personal' : 'default',
    connected: Boolean(row?.keyId),
    maskedId: row?.keyId ? '•••• ' + row.keyId : null,
    promptSeen: Boolean(row?.promptSeen),
    canConnect: Boolean(encryptionSecret()),
  };
}

export function getStatus(userId) {
  return db.query.geminiSettings.findFirst({
    columns: { personal: true, keyId: true, promptSeen: true },
    where: eq(settings.userId, userId),
  });
}

export async function resolveRecipeKey(userId) {
  const row = await db.query.geminiSettings.findFirst({
    columns: { personal: true, encryptedKey: true },
    where: eq(settings.userId, userId),
  });
  // A failed lookup or authentication tag must never be interpreted as "default".
  if (!row?.personal) return { source: 'default' };
  return { source: 'personal', key: openKey(userId, row.encryptedKey) };
}

// Atomic across server instances. Replacing/removing a key cannot reset this window.
export async function reserveVerification(userId) {
  const expired = sql`(${settings.verificationStart} is null or ${settings.verificationStart} <= now() - interval '10 minutes')`;
  const [reserved] = await db
    .insert(settings)
    .values({ userId, verificationStart: sql`now()`, attempts: 1 })
    .onConflictDoUpdate({
      target: settings.userId,
      set: {
        verificationStart: sql`case when ${expired} then now() else ${settings.verificationStart} end`,
        attempts: sql`case when ${expired} then 1 else ${settings.attempts} + 1 end`,
      },
      setWhere: sql`${expired} or ${settings.attempts} < 5`,
    })
    .returning({ attempts: settings.attempts });
  if (!reserved)
    throw new CredentialError(
      429,
      'verification_limit',
      'Too many verification attempts. Try again in ten minutes.',
    );
}
