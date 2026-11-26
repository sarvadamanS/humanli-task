# Helpdesk Web

React + Vite + Tailwind frontend for the Helpdesk API.

## Run locally
```bash
npm install
cp .env.example .env     # set VITE_API_URL to your API (e.g. http://localhost:4000)
npm run dev              # http://localhost:5173
```

## Deploy (Vercel)
Create a new Vercel project, set **Root Directory** to this folder, framework **Vite**,
and add env var `VITE_API_URL=https://<your-api>.vercel.app`.
Then add the frontend URL to the API's `CORS_ORIGIN` and redeploy the API.

## Features
- Sign in / register with one-click demo accounts for reviewers
- Role-aware navigation, dashboard with status and priority breakdowns
- Ticket list with search, filters, sorting and pagination
- Ticket detail: conversation, activity timeline, status rail (admins click to change status), priority and assignment controls
- Notification bell (polls every 30s), dark mode, responsive down to mobile
