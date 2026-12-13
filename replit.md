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

## Google Calendar sync

1. Apply `supabase/migrations/202612130005_google_calendar_connections.sql`.
2. In Google Cloud, enable the Google Calendar API and configure the OAuth consent screen with `openid`, `email`, and `https://www.googleapis.com/auth/calendar.events`.
3. Create a Google OAuth **Web application** client and add the app's Replit development and production domains as authorized JavaScript origins.
4. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as Replit environment values; keep the secret server-side.
5. Use the same Google OAuth client values for every environment. Refresh tokens are encrypted with `SESSION_SECRET`; rotating that secret requires users to reconnect their calendars.

Calendar events sync from DeenFlow to each user's Google Calendar. Events include a 10-minute popup reminder. Google Calendar's device/browser notification settings still control whether popups are displayed.
