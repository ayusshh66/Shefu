import express from 'express';
import { z } from 'zod';
import { and, eq, isNotNull } from 'drizzle-orm';
import db from '../src/index.js';
import { geminiSettings as settings } from '../models/gemini.model.js';
import { authentication } from '../middleware/auth.js';
import {
  CredentialError,
  getStatus,
  publicFields,
  publicStatus,
  requireSecret,
  reserveVerification,
  sealKey,
} from '../utils/geminiCredentials.js';
import { verifyRecipeKey } from '../utils/gemini.js';

const router = express.Router();
const keySchema = z
  .object({
    key: z
      .string()
      .trim()
      .min(16)
      .max(512)
      .regex(/^[!-~]+$/),
  })
  .strict();
const sourceSchema = z.object({ source: z.enum(['personal', 'default']) }).strict();

router.use(
  (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (process.env.NODE_ENV === 'production' && !req.secure) {
      return res.status(403).json({ message: 'Use HTTPS to manage your API key.' });
    }
    next();
  },
  authentication,
  express.json({ limit: '2kb' }),
);

router.get('/', async (req, res) => {
  res.json({ data: publicStatus(await getStatus(req.user.id)) });
});

async function update(userId, fields) {
  const [row] = await db
    .insert(settings)
    .values({ userId, ...fields })
    .onConflictDoUpdate({ target: settings.userId, set: fields })
    .returning(publicFields);
  return publicStatus(row);
}

// Use the same operation for first connection and replacement. The existing key
// stays in place until Google has accepted the replacement.
router.put('/key', async (req, res) => {
  const userId = req.user.id;
  requireSecret();
  await reserveVerification(userId);
  const input = keySchema.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Enter a valid Gemini API key.' });
  await verifyRecipeKey(input.data.key);
  const fields = sealKey(userId, input.data.key);
  res.json({ data: await update(userId, { ...fields, personal: true, promptSeen: true }) });
});

router.patch('/source', async (req, res) => {
  const input = sourceSchema.safeParse(req.body);
  if (!input.success) return res.status(400).json({ message: 'Select a valid API source.' });
  const userId = req.user.id;
  if (input.data.source === 'default') {
    return res.json({ data: await update(userId, { personal: false, promptSeen: true }) });
  }
  requireSecret();
  const [row] = await db
    .update(settings)
    .set({ personal: true, promptSeen: true })
    .where(and(eq(settings.userId, userId), isNotNull(settings.encryptedKey), isNotNull(settings.keyId)))
    .returning(publicFields);
  if (!row) return res.status(409).json({ message: 'Connect a personal key first.' });
  res.json({ data: publicStatus(row) });
});

router.post('/dismiss', async (req, res) => {
  res.json({ data: await update(req.user.id, { promptSeen: true }) });
});

router.delete('/key', async (req, res) => {
  res.json({
    data: await update(req.user.id, {
      personal: false,
      promptSeen: true,
      encryptedKey: null,
      keyId: null,
    }),
  });
});

// Never serialize a provider error, database error, validation payload or request body.
router.use((error, _req, res, _next) => {
  if (error instanceof CredentialError) {
    return res.status(error.status).json({ code: error.code, message: error.message });
  }
  if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    return res.status(400).json({ message: 'Invalid API configuration request.' });
  }
  res.status(503).json({ message: 'Unable to access AI configuration. Try again.' });
});

export default router;
