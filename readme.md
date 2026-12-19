# Shefuシ

Shefuシ is a meal planning app that helps you decide what to cook with the food you have. Track what expires soon, compare three Gemini recipe ideas, and add only the ingredients you still need to your shopping list.

## From pantry to plate

| Feature | What you can do |
| --- | --- |
| Dashboard | Review recent recipes, upcoming meals and weekly totals. |
| Pantry | Add and edit ingredients, track quantities and check expiry alerts. |
| Recipe generator | Choose ingredients, cuisine and dietary preferences. Compare three recipes from one Gemini request. |
| Saved recipes | Revisit ingredients, cooking instructions and nutrition information. |
| Meal planner | Browse weeks and schedule saved recipes for breakfast, lunch or dinner. Remove meals when plans change. |
| Shopping list | Select missing quantities, shop by category and move checked items into your pantry. |
| Account settings | Sign in and choose between the shared Gemini key and an encrypted personal key. |

For example, if you have two tomatoes and a saved recipe calls for five, you can add the remaining three to your list. After shopping, move the checked item into your pantry.

## How it works

The [React frontend](frontend) uses Vite, React Router, Tailwind CSS, Framer Motion and GSAP. It calls the [Node.js and Express API](backend) through Axios. The API authenticates users with JWT, stores data in PostgreSQL through Drizzle ORM and handles Gemini requests on the server.

## Run locally

Use Node.js 22.12 or newer, npm and a development PostgreSQL database. Run commands from the repository root unless a step changes directories.

### 1. Configure the API

Copy `backend/.env.example` to `backend/.env` for a fresh setup. Set `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY` and `GEMINI_KEY_ENCRYPTION_SECRET`. Use port `8000` for the example below. Keep secrets out of Git and client-side environment variables.

Read the [personal Gemini key and migration guide](backend/PERSONAL_GEMINI.md) before using an existing database. The following commands assume a new development database.

```sh
cd backend
npm ci
npx drizzle-kit migrate
npm run dev
```

To run the API in Docker after migration, use these commands from `backend` with a database address reachable from the container.

```sh
docker build -t shefu-backend .
docker run --env-file .env -p 8000:8000 shefu-backend
```

### 2. Start the frontend

Set `VITE_API_URL=http://localhost:8000/api` in `frontend/.env.local`. Open a second terminal at the repository root.

```sh
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite, create an account and add a few pantry items. Generate and save a recipe to make it available in the weekly planner.

## Frontend checks

```sh
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix frontend run preview
```

See the [interface and API notes](frontend/REDESIGN.md) for additional checks and known limitations.
