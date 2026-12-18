# Shefuシ personal Gemini keys

## Deployment

The API needs `user_gemini_settings` before the new recipe handler starts accepting traffic. A missing row selects the default key. A failed database read stops generation to avoid charging the wrong project.

The [migration](drizzle/0001_personal_gemini.sql) creates one table, keyed by `users.id`, with a cascading foreign key. It changes no existing columns or records. It was applied to the configured database as a single transaction. That database already had the baseline schema and had no Drizzle migration journal. Skip this step on that database.

- On another existing database with the same baseline and no migration journal, apply only `backend/drizzle/0001_personal_gemini.sql` in a transaction using the database administrator’s normal migration tool.
- On a new database or one already managed through Drizzle migrations, use `npx drizzle-kit migrate` from `backend` with the correct environment. Avoid running the baseline migration against an existing unjournaled schema.
- Keep the table during any application rollback. Before rolling back to a server without API source selection, disable generation for personal-key users to avoid silently using shared quota.

### Server environment

| Variable | Purpose |
| --- | --- |
| `GEMINI_KEY_ENCRYPTION_SECRET` | A separate, private, standard Base64 string encoding 32 random bytes. Required for connecting, selecting or using a personal key. |
| `GEMINI_API_KEY` | Existing server key for the shared API. The existing `GOOGLE_API_KEY` fallback remains supported. |
| `GEMINI_RECIPE_MODEL` | Optional. The existing default remains `gemini-3.1-flash-lite`. |
| `NODE_ENV` | Set to `production` on the deployed server to enforce HTTPS on the management routes. |
| `TRUSTED_PROXY` | Only for a TLS-terminating proxy. Set the specific proxy address or CIDR trusted by Express. The proxy must overwrite incoming `X-Forwarded-Proto` headers and allow access to the app only through that proxy. |
| `JWT_SECRET`, `DATABASE_URL` | Existing authentication and database configuration. |

A local value was generated in the ignored `backend/.env`. Back up the secret securely. Every server sharing the database must use the same secret. Inject it at runtime using your secret manager. Never use a `VITE_` variable, include the secret in a Docker image or send it to the browser. For a fresh installation, generate 32 cryptographically random bytes in a secret manager and encode them as standard Base64. A missing or malformed value disables key connection and personal generation. Changing the secret without first re-encrypting stored values makes existing personal keys unreadable. Users can still replace or remove the stored keys, or explicitly choose the default.

Use HTTPS for both the web frontend and API. The client permits HTTP only on loopback for local development. Exclude request bodies, headers and form inputs from reverse proxy logging, telemetry and session recording. The key field is transient and cleared on submission.

## Authenticated API

All routes below require the existing bearer token. The server derives ownership from the token. Responses use `Cache-Control: no-store` and expose only `source`, `connected`, `maskedId`, `promptSeen` and `canConnect` under `data`. The displayed identifier uses an account-specific fingerprint. It contains no characters copied from the saved key.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/gemini` | Read status without decrypting the saved key. |
| `PUT /api/gemini/key` | Accept a JSON body containing only `key`. Verify and select it. Replacement preserves the old key on failure. |
| `PATCH /api/gemini/source` | Accept `source` set to `personal` or `default`. Keep the encrypted key when choosing the default. |
| `POST /api/gemini/dismiss` | Remember dismissal without changing the selected source. |
| `DELETE /api/gemini/key` | Clear the encrypted key and identifier, and choose the default. This does not revoke a key at Google. |

Verification is limited to five attempts per account in a ten-minute window using an atomic PostgreSQL upsert. Connection makes one authenticated [model metadata request](https://ai.google.dev/api/models) with the credential in Google's [API key header](https://ai.google.dev/gemini-api/docs/api-key). It checks support for generation without generating content. A successful check cannot guarantee future quota, billing, permission or model availability. [Google applies usage limits by project](https://ai.google.dev/gemini-api/docs/rate-limits). Use a separate personal Google project to isolate quota.

Storage uses [authenticated encryption](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html) with AES-256-GCM, a fresh 12-byte nonce, a 16-byte tag and the account ID and format version as authenticated data. The server decrypts only on a selected personal generation. Invalid ciphertext, key rejection, quota exhaustion or an unavailable model never trigger a retry on the shared key.

`POST /api/recipes/generate` retains the existing prompt, model and three-recipe response. The optional `apiSource` field guards against a stale tab. A mismatch returns HTTP 409 before contacting Google. It cannot override the authenticated user's stored choice. Switching sources, viewing and saving use no generation calls. The shared path retains its existing authentication, one SDK attempt and quota handling. This repository had no separate local rate limiter for shared generation.

## Verification

Run `node --test tests/*.test.mjs` from the repository root. These tests use synthetic credentials and stub provider traffic. Production browser checks used an isolated PostgreSQL database with both migrations. The provider was live for the default recipe request and model capability check. Personal credential flows used test credentials and intercepted Google responses, including rejection and quota errors. No real personal key was supplied.

## Changed files

- Server integration includes `index.js`, `src/index.js`, `models/index.js`, `models/gemini.model.js`, `routes/gemini.js`, `routes/recipe.js`, `utils/gemini.js` and `utils/geminiCredentials.js` under `backend`.
- Storage and deployment include `backend/drizzle/0001_personal_gemini.sql`, `backend/drizzle/meta/0001_snapshot.json`, `backend/drizzle/meta/_journal.json`, `backend/.env.example`, `backend/.gitignore`, `backend/.dockerignore` and the ignored local `backend/.env`.
- Frontend components include `AIConfiguration.jsx`, `useGeminiSettings.js`, `ai.css`, `Loading.jsx`, `loading.css`, `Kitchen.jsx` and `ScrollManager.jsx` under `frontend/components`.
- Frontend pages include Dashboard, HomePage, MealPlanner, MyRecipes, Pantry, RecipeDetail, RecipeGenerator, Settings and ShoppingList under `frontend/pages`, along with `frontend/src/App.jsx` and `frontend/src/index.css`.
- Tests and documentation include `tests/personal-gemini.test.mjs`, `tests/recipe-generation.test.mjs`, this guide, `frontend/REDESIGN.md` and `readme.md`.
