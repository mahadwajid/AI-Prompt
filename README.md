# PromptToInvoice

AI-powered invoice generator for the US/Europe market. Paste free-form text and
Gemini turns it into a structured invoice you can edit, preview and print/save
as PDF.

## Features

- AI invoice generation from text (Google Gemini)
- Email + password accounts (JWT)
- Invoices: create, edit, delete, search, filter, sort, print / save as PDF
- Business profile with logo, stamp and signature
- USD / EUR, per-invoice tax, dashboard with totals

## Tech stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS
- **Backend:** Node.js, Express 5, MongoDB (Mongoose), Google Gemini (`@google/genai`)

```
backend/    Express API  (app.js = the app, server.js = local server, api/index.js = Vercel entry)
frontend/   Next.js app
```

## Run locally

Requirements: Node.js 22+, a MongoDB database (e.g. Atlas) and a Gemini API key
from https://aistudio.google.com/apikey.

```bash
# backend
cd backend
cp .env.example .env      # then fill in the values
npm install
npm start                 # http://localhost:4000

# frontend (second terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev               # http://localhost:5173
```

### Environment variables

**backend/.env**

| Variable | Required | Description |
|---|---|---|
| `JWT_SECRET` | yes | Long random string used to sign login tokens. The server refuses to start without it. |
| `MONGODB_URI` | yes | MongoDB connection string. |
| `GEMINI_API_KEY` | yes | Gemini API key (must be named exactly `GEMINI_API_KEY`). |
| `FRONTEND_URL` | no | Allowed frontend origin(s) for CORS, comma separated. Default `http://localhost:5173`. |
| `PORT` | no | Local port, default `4000` (ignored on Vercel). |

**frontend/.env.local**

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the backend. Default `http://localhost:4000`. |

Generate a secret with:
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## Deploy to Vercel

Deploy the backend and the frontend as **two separate Vercel projects** from the
same GitHub repository.

### 1. Backend project

1. Vercel → *Add New… → Project* → import this repository.
2. Set **Root Directory** to `backend` (framework preset: *Other*).
3. Add environment variables: `JWT_SECRET`, `MONGODB_URI`, `GEMINI_API_KEY`
   and `FRONTEND_URL` (the frontend's URL from step 2; you can add it after the
   frontend is deployed and then redeploy).
4. Deploy. `backend/vercel.json` routes every request to `api/index.js`.
5. In **MongoDB Atlas → Network Access**, allow access from Vercel. Vercel uses
   dynamic IPs, so this means allowing `0.0.0.0/0` (keep a strong database
   password).

### 2. Frontend project

1. *Add New… → Project* → import the same repository.
2. Set **Root Directory** to `frontend` (framework preset: *Next.js*, detected automatically).
3. Add the environment variable `NEXT_PUBLIC_API_URL` = the backend project's URL
   (for example `https://your-backend.vercel.app`, no trailing slash).
4. Deploy, then put the frontend URL into the backend's `FRONTEND_URL` and redeploy the backend.

`NEXT_PUBLIC_*` values are baked in at build time, so redeploy the frontend
after changing `NEXT_PUBLIC_API_URL`.

### Notes for serverless hosting

- Vercel has no persistent disk, so profile images (logo, stamp, signature) are
  stored in the database as data URLs. Each image is limited to **1 MB**.
- Vercel limits request bodies to about 4.5 MB.
- The login rate limiter is kept in memory, so on Vercel it is per function
  instance (it still slows brute-force attempts, but it is not a global limit).
- AI requests can take several seconds; the function `maxDuration` is set to 60 s.

## API

All routes except `/api/auth/register` and `/api/auth/login` need an
`Authorization: Bearer <token>` header.

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, returns a token |
| GET | `/api/auth/me` | Current user |
| GET / POST | `/api/invoices` | List (supports `?status=` and `?search=`) / create |
| GET / PUT / DELETE | `/api/invoices/:id` | Read / update / delete (by id or invoice number) |
| GET | `/api/businessProfile/me` | Current user's business profile |
| POST / PUT | `/api/businessProfile` , `/api/businessProfile/:id` | Create / update (multipart, image fields `logo`, `stamp`, `signature`) |
| POST | `/api/ai/generate` | Generate invoice JSON from text (`{ "prompt": "..." }`) |

## Security notes

- Never commit `.env` files or `.npmrc`. They are listed in `.gitignore`.
- Use a long random `JWT_SECRET` and a strong database password.

## License

MIT
