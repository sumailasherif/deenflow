# DeenFlow Handoff

Last updated: 2026-12-13

## Current direction

- The user selected Vercel for the app and backend, Supabase for data, and Supabase Auth with Google sign-in.
- The user wants Resend, DeepSeek through OpenCodeGo, and the Quran Foundation, Qaf, and Tarteel QUL content APIs.
- The user chose to defer PayGood payments and LaunchGood campaign or donation features.
- Use free tiers where available; verify current limits and do not incur paid usage or publish to production without approval.

## Project task status

- **Build DeenFlow Backend Services** is accepted and queued, but not assigned. Do not implement it until explicitly assigned.
- **Add real account access and profile settings** is a separate accepted task for account/profile screens.
- **Let users set prayer and iftar times for their location** is also accepted and queued.
- The editable Figma source has not been provided; the PDF is available at `attached_assets/0_DeenFlow_App_Screens_1797108136495.pdf`.

## Integration status

- A Vercel connector is available but not connected.
- Supabase has no native connector in this workspace; the selected path is direct Supabase configuration.
- Resend is available as a connector but is not connected.
- Keep provider credentials in Vercel environment variables or the approved secrets flow. Never commit credentials or paste them into chat.

## Repository notes

- The app is a React/Vite project on the `main` branch and currently has no backend API.
- The sitemap is `docs/deenflow-sitemap.html`.
- Before this handoff was added, these files already had uncommitted changes: `.replit`, `src/App.tsx`, `src/components/AiAssistantView.tsx`, `src/components/RamadanView.tsx`, `src/components/ReflectionsView.tsx`, `src/components/TodayView.tsx`, `src/styles/theme.css`, `src/types.ts`, and the new `src/components/ScheduleView.tsx`. Inspect them before staging; do not include unrelated work in commits.

## Working convention

- Commit and push completed work to the current project branch.
- Update this handoff when project direction, task status, or implementation state materially changes.
- Antigravity and other agents can coordinate through this file and changes merged into the shared repository; task boards do not automatically sync.
