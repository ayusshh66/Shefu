import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

import * as geminiSchema from '../models/gemini.model.js';
import * as usersSchema from '../models/user.model.js';
import * as preferenceSchema from '../models/user.preferences.model.js';

const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    // ssl block so it connects safely to Neon
    ssl: {
        rejectUnauthorized: false
    }
});

const schema = {
    ...usersSchema,
    ...geminiSchema,
    ...preferenceSchema,
};

const db = drizzle({ client: pool, schema });

export default db;