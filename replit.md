# DeenFlow on Replit

## Run

Start the **Start application** workflow. It runs the Vite development server on port `5000`.

To install dependencies after importing or updating the lockfile, run:

```sh
npm ci
```

To create a production build, run:

```sh
npm run build
```

Node.js 22 is required by the current Supabase JavaScript client dependency.

## Optional integrations

The app can start without integration credentials. Features that use Supabase, AI, Quran Foundation/Qaf, or Resend require the corresponding environment variables listed in `.env.example`.
