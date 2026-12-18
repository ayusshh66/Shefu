# Shefuシ - Full Stack Application

Shefuシ helps you track pantry quantities and expiry dates, compare three recipe ideas from one Gemini request, save recipes and plan meals. Select missing ingredients to add just the shortages to your shopping list.

See the [interface and API notes](frontend/REDESIGN.md) for the feature overview, tests and known limitations.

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

Run migrations to set up your database schema:
npx drizzle-kit push

Build the Docker image:
`docker build -t shefu-backend .`

Run the container:
`docker run -p 8000:8000 shefu-backend`