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
- **Logo**: Custom inline SVG (`src/components/DeenflowLogo.tsx`) with mosque dome + 4-point star + flowing ribbon, plus `deenflow-logo.png` (from `roheemot` branch).

---

## Implemented Screens & Flows

All 6 screens from the Figma PDF are implemented and connected through shared state in `src/App.tsx`:

1. **Welcome** (`src/screens/WelcomeScreen.tsx`)
   - Deenflow logo lockup, *Faith Meets Productivity*, 3 feature cards (*Plan around prayer*, *Quran goals*, *AI guide*), `Get started` & `I already have an account`.
2. **Home** (`src/screens/HomeScreen.tsx`)
   - *Your day, in flow*, Next Prayer hero card (`Asr · 3:42 PM`), live `Today's goals` progress bar & tappable checklist. Top-right logo badge returns to Welcome.
3. **Schedule** (`src/screens/ScheduleScreen.tsx`)
   - Interactive 7-day strip (`Mon 7` – `Sun 13`), color-coded timeline around salah times. Receives new blocks added from **AI**.
4. **AI Companion** (`src/screens/AiScreen.tsx`)
   - `DeenFlow AI` chat thread with prayer-anchored plan cards, working **`Add to schedule`** (pushes blocks into Schedule), **`Make it lighter`** (generates a gentler plan), and interactive prompt composer.
5. **Reflect** (`src/screens/ReflectScreen.tsx`)
   - Single-row topic filter (`Discipline`, `Patience`, `Gratitude`, `Time`), verse card with trusted-source disclaimer, reflection copy, and working **`Add to my day`** (adds goal straight to Home).
6. **Ramadan** (`src/screens/RamadanScreen.tsx`)
   - Live ticking Iftar countdown (`04:32:10`), Suhoor/Iftar inset cards, interactive Quran progress (`+1 page` button), and `Tonight` checklist.
7. **Navigation** (`src/components/BottomNav.tsx`)
   - 5-tab mobile bottom bar (`Home`, `Schedule`, `AI`, `Reflect`, `Ramadan`) + desktop-only quick preview bar (`auto-hidden` below `520px` for narrow sidebar/mobile viewports).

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

- **2026-12-13 (Antigravity)**: Cleared old draft, built all 6 Figma screens in React + TypeScript + Vite, verified live in browser (`localhost:5173`), fixed Reflect topic pills to stay single-row, merged `origin/roheemot` into `main` preserving `welcome-roheemot.html` & `deenflow-logo.png`, verified production build, and pushed to `origin/main`. Created `HANDOFF.md`.
