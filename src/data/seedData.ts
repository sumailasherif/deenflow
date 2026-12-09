import { FlowTask, PrayerTime, QuranReflection, RamadanHabit } from '../types';

export const DEFAULT_PRAYER_TIMES: PrayerTime[] = [
  { id: 'Fajr', time: '05:15', label: 'Fajr', arabic: 'الفجر' },
  { id: 'Dhuhr', time: '12:25', label: 'Dhuhr', arabic: 'الظهر' },
  { id: 'Asr', time: '15:45', label: 'Asr', arabic: 'العصر' },
  { id: 'Maghrib', time: '18:20', label: 'Maghrib', arabic: 'المغرب' },
  { id: 'Isha', time: '19:40', label: 'Isha', arabic: 'العشاء' },
];

export const INITIAL_TASKS: FlowTask[] = [
  {
    id: 't-1',
    title: 'Morning Adhkar & 4 pages of Surah Al-Kahf',
    anchor: 'Fajr',
    category: 'spiritual',
    durationMins: 20,
    completed: true,
  },
  {
    id: 't-2',
    title: 'Deep Focus Block: Complete primary study/work deliverable',
    anchor: 'Fajr',
    category: 'work',
    durationMins: 60,
    completed: false,
  },
  {
    id: 't-3',
    title: 'Review lecture notes & summarize key concepts',
    anchor: 'Dhuhr',
    category: 'study',
    durationMins: 45,
    completed: false,
  },
  {
    id: 't-4',
    title: '20-min walk & stretch before sunset',
    anchor: 'Asr',
    category: 'personal',
    durationMins: 20,
    completed: false,
  },
  {
    id: 't-5',
    title: 'Evening Adhkar & Gratitude Journaling (3 blessings)',
    anchor: 'Maghrib',
    category: 'spiritual',
    durationMins: 15,
    completed: false,
  },
  {
    id: 't-6',
    title: 'Plan tomorrow’s top 3 priorities & sleep early',
    anchor: 'Isha',
    category: 'personal',
    durationMins: 15,
    completed: false,
  },
  {
    id: 't-ram-1',
    title: 'Nutritious Suhoor, hydration & Niyyah for fasting',
    anchor: 'Suhoor',
    category: 'spiritual',
    durationMins: 30,
    completed: false,
    ramadanOnly: true,
  },
  {
    id: 't-ram-2',
    title: 'Taraweeh prayer & 10-min Quran reflection',
    anchor: 'Taraweeh',
    category: 'spiritual',
    durationMins: 45,
    completed: false,
    ramadanOnly: true,
  },
];

export const QURAN_REFLECTIONS: QuranReflection[] = [
  {
    id: 'ref-asr',
    topic: 'Time Management',
    surahName: 'Surah Al-Asr',
    reference: 'Quran 103:1–3',
    arabic: 'وَالْعَصْرِ ۝ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ',
    translation:
      'By time, indeed mankind is in loss — except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience.',
    source: 'Sahih International',
    insight:
      'Time is your most finite amanah (trust). Anchor your highest-value work right after prayer blocks instead of letting hours slip into passive scrolling.',
    suggestedGoal: 'Protect one distraction-free 45-min block after Fajr with phone in another room',
    suggestedAnchor: 'Fajr',
    suggestedCategory: 'work',
  },
  {
    id: 'ref-sharh',
    topic: 'Discipline',
    surahName: 'Surah Ash-Sharh',
    reference: 'Quran 94:7–8',
    arabic: 'فَإِذَا فَرَغْتَ فَانصَبْ ۝ وَإِلَىٰ رَبِّكَ فَارْغَب',
    translation:
      'So when you have finished your duties, then stand up for worship, and to your Lord direct your longing.',
    source: 'Sahih International',
    insight:
      'True Islamic discipline is rhythmic transitions: give full focus to your worldly responsibility, then transition with presence into worship.',
    suggestedGoal: 'Close work/study tabs 5 minutes before Dhuhr to prepare calmly for salah',
    suggestedAnchor: 'Dhuhr',
    suggestedCategory: 'spiritual',
  },
  {
    id: 'ref-sabr',
    topic: 'Patience',
    surahName: 'Surah Al-Baqarah',
    reference: 'Quran 2:153',
    arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    translation:
      'O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.',
    source: 'Sahih International',
    insight:
      'Sabr is active perseverance, not passive waiting. When a difficult exam or project feels overwhelming, break it into one small step after Asr.',
    suggestedGoal: 'Tackle my hardest 25-min study/work task steadily without switching tabs',
    suggestedAnchor: 'Asr',
    suggestedCategory: 'study',
  },
  {
    id: 'ref-shukr',
    topic: 'Gratitude',
    surahName: 'Surah Ibrahim',
    reference: 'Quran 14:7',
    arabic: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    translation: 'If you are grateful, I will surely increase you in favor.',
    source: 'Sahih International',
    insight:
      'Gratitude shifts your nervous system from scarcity to barakah. Ending your day by naming 3 specific wins builds lasting consistency.',
    suggestedGoal: 'Write 3 things I am grateful to Allah for right after Maghrib',
    suggestedAnchor: 'Maghrib',
    suggestedCategory: 'spiritual',
  },
  {
    id: 'ref-ihsan',
    topic: 'Excellence',
    surahName: 'Surah Al-Qasas',
    reference: 'Quran 28:77',
    arabic: 'وَأَحْسِن كَمَا أَحْسَنَ اللَّهُ إِلَيْكَ',
    translation: 'And do good as Allah has done good to you.',
    source: 'Sahih International',
    insight:
      'Ihsan means doing your academic and professional work with excellence, honesty, and care — turning everyday effort into ibadah.',
    suggestedGoal: 'Review and polish one key assignment or project deliverable with Ihsan',
    suggestedAnchor: 'Dhuhr',
    suggestedCategory: 'work',
  },
  {
    id: 'ref-tawakkul',
    topic: 'Trust',
    surahName: 'Surah At-Talaq',
    reference: 'Quran 65:3',
    arabic: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    translation: 'And whoever relies upon Allah — then He is sufficient for him.',
    source: 'Sahih International',
    insight:
      'Tie your camel (plan your day intentionally), then release anxiety about outcomes to Allah before going to sleep.',
    suggestedGoal: 'Make dua for tomorrow’s tasks and disconnect from screens 30 mins after Isha',
    suggestedAnchor: 'Isha',
    suggestedCategory: 'personal',
  },
];

export const INITIAL_RAMADAN_HABITS: RamadanHabit[] = [
  {
    id: 'rh-1',
    title: 'Suhoor & Fajr in Congregation / On Time',
    subtitle: 'Hydrate well + set intention for a productive fast',
    completed: true,
  },
  {
    id: 'rh-2',
    title: 'Daily Quran Wird (4 pages after each Salah)',
    subtitle: '20 pages/day = 1 complete Juz effortlessly',
    completed: false,
  },
  {
    id: 'rh-3',
    title: 'Pre-Iftar Dua Window',
    subtitle: '10 quiet minutes of sincere dua before Maghrib',
    completed: false,
  },
  {
    id: 'rh-4',
    title: 'Taraweeh / Qiyam al-Layl',
    subtitle: 'Consistent night worship, even if short & heartfelt',
    completed: false,
  },
  {
    id: 'rh-5',
    title: 'Daily Sadaqah or Act of Kindness',
    subtitle: 'Charity, helping family, or sharing knowledge',
    completed: false,
  },
];
