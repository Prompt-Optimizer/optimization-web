# optimization-web

Next.js frontend for the prompt optimization platform. Lets users configure and launch optimization runs, watch real-time progress via SSE, and browse ranked prompt results. Authenticates users via Google OAuth.

## Stack

- Next.js 16, React 19
- TypeScript
- Tailwind CSS 4
- SSE for live optimization progress

## Setup

```bash
cp .env.example .env.local
# fill in GATEWAY_URL, NEXT_PUBLIC_GOOGLE_CLIENT_ID
npm install
```

## Run

```bash
npm run dev    # development — http://localhost:3000
npm run build  # production build
npm start      # serve production build
```

## Key env vars

| Variable | Description |
|---|---|
| `GATEWAY_URL` | Backend gateway URL (default `http://localhost:80`) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth client ID (exposed to browser) |
