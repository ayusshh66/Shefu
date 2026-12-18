import { boolean, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { usersTable } from './user.model.js';

export const geminiSettings = pgTable('user_gemini_settings', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  encryptedKey: text('encrypted_key'),
  keyId: text('key_id'),
  personal: boolean('personal').notNull().default(false),
  promptSeen: boolean('prompt_seen').notNull().default(false),
  verificationStart: timestamp('verification_start', { withTimezone: true }),
  attempts: integer('attempts').notNull().default(0),
});
