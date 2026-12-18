# Shefuシ - Full Stack Application

Shefuシ helps you track pantry quantities and expiry dates, compare three recipe ideas from one Gemini request, save recipes and plan meals. Select missing ingredients to add just the shortages to your shopping list.

See the [interface and API notes](frontend/REDESIGN.md) for the feature overview, tests and known limitations.

For Gemini setup and the additive database migration, see [personal Gemini API configuration](backend/PERSONAL_GEMINI.md).

## 🛠 Tech Stack
* **Frontend**: React, Tailwind CSS.
* **Backend**: Node.js, Express.
* **Database**: PostgreSQL.
* **ORM**: Drizzle ORM.
* **Containerization**: Docker.

## 📦 How to Run Locally

### Prerequisites
* Node.js (v18+)
* Docker Desktop
* PostgreSQL

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

Create a .env file with your DATABASE_URL and other required keys.

Follow the [migration instructions](backend/PERSONAL_GEMINI.md) for your database before starting the server.

Build the Docker image:
`docker build -t shefu-backend .`

Run the container:
`docker run --env-file .env -p 8000:8000 shefu-backend`