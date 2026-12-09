# DeenFlow – Faith Meets Productivity

An AI-powered, mobile-first productivity web app designed for Muslims who want to balance their spiritual growth with their academic, professional, and personal responsibilities.

## Core Features (First Draft)

- **Prayer-Anchored Daily Schedule**: Live next-prayer countdown, 5-prayer interactive tracker, and tasks organized around prayer blocks (Fajr, Dhuhr, Asr, Maghrib, Isha — plus Suhoor & Taraweeh in Ramadan Mode).
- **Daily Quran Reading Tracker**: Adjustable daily page goal (2 pages up to 1 Juz) with quick-log buttons and progress bar.
- **Quranic Reflections → Daily Goals**: Curated verses on Time Management, Discipline, Patience, Gratitude, Excellence, and Trust with Arabic script, translation (Sahih International), productivity insights, personal journaling, and one-tap conversion into Today’s tasks.
- **Flow AI Coach**: Breaks down academic, work, or spiritual goals into realistic, prayer-anchored task blocks you can add directly to your schedule.
- **Dedicated Ramadan Mode**: Toggleable Ramadan experience featuring Suhoor/Iftar windows, an interactive 30-Juz Khatam tracker, and a daily Ramadan ibadah checklist.
- **Mobile-First PWA**: Styled with the Deenflow brand palette (`#043326` deep emerald + `#DDF43A` electric lime), bottom tab navigation, and `localStorage` persistence.

## Open on Your Phone

### Option 1: Local Wi-Fi (Instant Preview)
```bash
npm install
npm run dev
```
Open the **Network** URL shown in the terminal (e.g., `http://<your-pc-ip>:5173`) on your phone connected to the same Wi-Fi network.

### Option 2: GitHub Pages
This repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`). In your GitHub repository go to **Settings → Pages → Build and deployment → Source: GitHub Actions** to publish a live HTTPS link you can open and "Add to Home Screen" on any phone.
