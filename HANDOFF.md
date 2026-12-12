# DeenFlow — Agent & Teammate Handoff

> **Shared Workspace Protocol (Antigravity ↔ Replit ↔ Team)**
> 1. Always `git pull origin main` before starting work.
> 2. Update this `HANDOFF.md` at the end of every meaningful change (what changed, what's verified, what's next).
> 3. Always **commit and push** your work so the next session or agent (e.g., Replit) starts from the latest state.

---

## Current Project State (`main`)

- **Stack**: React 19 + TypeScript + Vite 6 + `lucide-react`
- **Dev server**: `npm run dev` (default `http://localhost:5173`)
- **Production check**: `npm run build` (`tsc -b && vite build`) — currently passing with 0 errors.

### Brand Tokens (`src/styles/tokens.css`)
- **Canvas background**: `#04231B` (Deep Forest Emerald)
- **Surface cards**: `#0C3429` (hover `#103F32`, nested deep pill `#06221A`)
- **Primary accent**: `#DAF037` (Vibrant Lime-Yellow)
- **Typography**: `Plus Jakarta Sans` (`#FFFFFF` primary, `#84A397` muted, `#04231B` on lime)
- **Schedule category bars**: Prayer `#DAF037`, Quran/Study `#6FD6B3`, Work `#F2A154`
- **Logo**: Official transparent PNG assets (`public/deenflow-logo-full.png` & `public/deenflow-mark.png`, also used as browser favicon and `deenflow-logo.png`) rendered via `src/components/DeenflowLogo.tsx` (dome + flowing ribbon mark without inner star).

---

## Implemented Screens & Flows

All 6 screens from the Figma PDF are implemented and connected through shared state in `src/App.tsx`:

1. **Welcome & 2-Step Auth Onboarding** (`src/screens/WelcomeScreen.tsx`, `src/components/AuthModal.tsx`)
   - Centered Deenflow logo lockup, *Faith Meets Productivity*, `Play intro` pill, 3 feature cards (*Plan around prayer*, *Quran goals*, *AI guide*), `Get started` & `I already have an account`.
   - Clicking **`Get started`** opens the blurred-backdrop onboarding modal:
     - **Step 1 of 2** (*Let's set up your flow*): `Your name` + multi-select `Balance faith with` chips (`Studies`, `Work`, `Quran reading`, `Family`, `Health`, `Ramadan prep`).
     - **Step 2 of 2** (*Create your account*): `Email`, `Password`, `Create account`, `or Continue with Google`, plus back arrow.
     - **Success**: Lime checkmark + personalized `Assalamu Alaikum, {name}` (`Your day is ready to flow around salah.`) → `Continue` into personalized Home screen.
   - Clicking **`I already have an account`** opens the matching `Welcome back` Sign-in modal.
2. **Home** (`src/screens/HomeScreen.tsx`)
   - *Your day, in flow*, Next Prayer hero card (`Asr · 3:42 PM`), live `Today's goals` progress bar & tappable checklist. Top-right logo badge returns to Welcome.
3. **Schedule** (`src/screens/ScheduleScreen.tsx`)
   - Interactive 7-day strip (`Mon 7` – `Sun 13`), color-coded timeline around salah times. Receives new blocks added from **AI**.
4. **AI Companion — Floating Draggable Side Agent** (`src/components/FloatingAiAgent.tsx`)
   - Removed `AI` from the bottom nav; replaced with a draggable lime FAB in the bottom-right corner (clamped inside the app frame, works with mouse & touch).
   - Tapping the FAB opens a sleek right-docked slide-over side agent drawer (`DeenFlow AI · Your planning companion`) with prayer-anchored plan cards, working **`Add to schedule`** (pushes blocks into Schedule), **`Make it lighter`**, and interactive prompt composer.
5. **Qur'an & Reflections** (`src/screens/ReflectScreen.tsx`)
   - Tab label: `Qur'an`; header: `Qur'an & reflections`. Single-row topic filter (`Discipline`, `Patience`, `Gratitude`, `Time`), verse card with trusted-source disclaimer, reflection copy, and working **`Add to my day`** (adds goal straight to Home).
6. **Ramadan** (`src/screens/RamadanScreen.tsx`)
   - Live ticking Iftar countdown (`04:32:10`), Suhoor/Iftar inset cards, interactive Quran progress (`+1 page` button), and `Tonight` checklist.
7. **Multi-Device Bootstrap Navigation** (`src/hooks/useDeviceNav.ts`, `src/components/ResponsiveNav.tsx`)
   - Powered by Bootstrap 5 grid & responsive utilities (`bootstrap-grid.min.css`, `bootstrap-utilities.min.css`):
     - **Small (`< 768px`, `xs`/`sm`)**: 4-tab bottom bar (`Home`, `Schedule`, `Qur'an`, `Ramadan`) + single-column layout.
     - **Medium (`768px–991px`, `md`)**: Compact 84px left icon rail + responsive grid.
     - **Large (`>= 992px`, `lg+`)**: Full 248px left sidebar with horizontal logo, keyboard shortcuts (`1`–`4`, `Esc`), and 2-column Bootstrap layouts.
   - URL hash navigation (`#home`, `#schedule`, `#reflect`, `#ramadan`, `#welcome`) keeps browser Back/Forward working across all devices.

### Supabase Database & Live Auth (`tzjvgsssuwlktoyuvrsr`)
- Migrations applied & committed:
  - `supabase/migrations/202612130001_initial_deenflow_schema.sql` (`profiles`, `daily_goals`, `schedule_blocks`, `quran_reflections`, `ramadan_logs`, `ai_messages` + composite/partial indexes + cached `(select auth.uid())` RLS).
  - `supabase/migrations/202612130002_add_focus_areas.sql` (`focus_areas text[]` on `profiles`).
- Client & DB layer: `src/lib/supabase.ts` & `src/lib/deenflowDb.ts` (reads curated reflections on mount, persists user profile, goals, schedule blocks, and Ramadan progress per signed-in user).
- Auth wired in `src/components/AuthModal.tsx` (`signUp`, `signInWithPassword`, `signInWithOAuth('google')`) + Sign out in `ResponsiveNav.tsx`.
- **Environment variables** (see `.env.example`; set in Vercel Project Settings → Environment Variables):
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`

### Preserved Branch Assets
- `origin/roheemot` was merged into `main`:
  - `public/welcome-roheemot.html` (standalone HTML welcome page from `roheemot`, viewable at `/welcome-roheemot.html`)
  - `deenflow-logo.png` & `public/deenflow-logo.png`
  - `index.css`

---

## Next Up / Task Split (Ready for Replit + Antigravity)

- [ ] **Sync Sitemap & Screens PDF**: Review any updated sitemap/screens PDF added by Replit and divide remaining screens/features cleanly.
- [ ] **Onboarding / Auth Flow**: Decide whether to integrate elements from `public/welcome-roheemot.html` into `src/screens/WelcomeScreen.tsx` + add real onboarding steps (city/prayer method, daily Quran goal, study/work focus).
- [ ] **Persistence**: Save goals, schedule blocks, reflections, and Ramadan progress to `localStorage` first, then backend/DB.
- [ ] **Live Prayer Times**: Integrate Aladhan API (or geolocation/city selector) to replace sample salah & Suhoor/Iftar times.
- [ ] **Real AI Backend**: Wire `DeenFlow AI` to a real LLM endpoint with user's schedule & prayer times as context.
- [ ] **Trusted Quran & Tafsir**: Connect verified translations & tafsir references (e.g., Quran.com API).

---

## Session Log

- **2026-12-13 (Antigravity — Update 6)**: Wired live Supabase Auth (`signUp`, `signInWithPassword`, Google OAuth) and Postgres persistence (`src/lib/supabase.ts`, `src/lib/deenflowDb.ts`) to `AuthModal` and `App`, added `focus_areas` migration (`202612130002_add_focus_areas.sql`), added `.env.example` + gitignored `.env.local`, verified production build, and pushed to `origin/main`.
- **2026-12-13 (Antigravity — Update 5)**: Integrated Roheemot's Welcome + 2-step Authentication modal flow (`src/components/AuthModal.tsx` & `src/screens/WelcomeScreen.tsx`): `Play intro`, Step 1 (`Let's set up your flow` + focus chips), Step 2 (`Create your account` + Google option), Sign-in modal, and personalized `Assalamu Alaikum, {name}` success confirmation leading into Home.
- **2026-12-13 (Antigravity — Update 4)**: Applied optimized Supabase Postgres schema (`supabase/migrations/202612130001_initial_deenflow_schema.sql`) to project `tzjvgsssuwlktoyuvrsr` with composite/partial indexes and cached `(select auth.uid())` RLS policies (0 security lints). Added Bootstrap 5 multi-device responsive navigation (`src/hooks/useDeviceNav.ts`, `src/components/ResponsiveNav.tsx`) adapting seamlessly across small (`<768px` bottom bar), medium (`768–991px` tablet rail), and large (`>=992px` full sidebar + 2-column grids).
- **2026-12-13 (Antigravity — Update 3)**: Updated official Deenflow logo across all screens (Welcome, Home badge, Floating AI Agent header, browser favicon, and `deenflow-logo.png`) using crisp transparent PNGs extracted from the new brand asset (`public/deenflow-logo-full.png` & `public/deenflow-mark.png`), verified build, and pushed to `origin/main`.
- **2026-12-13 (Antigravity — Update 2)**: Moved DeenFlow AI out of the bottom nav into a draggable bottom-right FAB + right-docked slide-over Side Agent drawer (`src/components/FloatingAiAgent.tsx`), updated `BottomNav` to 4 tabs (`Home`, `Schedule`, `Reflect`, `Ramadan`), fixed Linux case-sensitivity mismatch (`DeenFlowLogo.tsx` → `DeenflowLogo.tsx`) that caused Vercel build failure, verified production build, and pushed to `origin/main`.
- **2026-12-13 (Antigravity)**: Cleared old draft, built all 6 Figma screens in React + TypeScript + Vite, verified live in browser (`localhost:5173`), fixed Reflect topic pills to stay single-row, merged `origin/roheemot` into `main` preserving `welcome-roheemot.html` & `deenflow-logo.png`, verified production build, and pushed to `origin/main`. Created `HANDOFF.md`.
