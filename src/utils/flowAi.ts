import { AiMessage, AiSuggestedTask } from '../types';

export const AI_QUICK_PROMPTS = [
  'Prepare for my upcoming exams with barakah',
  'Build a consistent Fajr & morning routine',
  'Balance a busy workday with Quran & salah',
  'Plan a high-focus Ramadan study schedule',
];

export function generateFlowAiResponse(
  prompt: string,
  ramadanMode: boolean
): Omit<AiMessage, 'id' | 'role'> {
  const lower = prompt.toLowerCase();

  if (lower.includes('exam') || lower.includes('study') || lower.includes('assignment') || lower.includes('uni')) {
    const tasks: AiSuggestedTask[] = [
      {
        title: 'Active recall session on hardest chapter (high-energy window)',
        anchor: 'Fajr',
        category: 'study',
        durationMins: 50,
      },
      {
        title: 'Practice past-paper questions (2 timed sets)',
        anchor: 'Dhuhr',
        category: 'study',
        durationMins: 45,
      },
      {
        title: 'Light review flashcards & recite Rabbishrah li sadri',
        anchor: 'Asr',
        category: 'study',
        durationMins: 25,
      },
      {
        title: 'Read 2 pages of Quran to reset mind & renew intention',
        anchor: 'Maghrib',
        category: 'spiritual',
        durationMins: 15,
      },
    ];
    return {
      text: ramadanMode
        ? 'Here is a Ramadan-friendly study breakdown that aligns heavy cognitive work with your post-Fajr peak energy and keeps pre-Iftar light:'
        : 'Bismillah! Here is a focused, prayer-anchored study plan that pairs your hardest revision with high-barakah morning hours:',
      encouragement:
        'Consistency beats cramming. Even 2 focused blocks done with Ihsan will compound rapidly, inshaAllah.',
      suggestedTasks: tasks,
    };
  }

  if (lower.includes('fajr') || lower.includes('morning') || lower.includes('wake')) {
    const tasks: AiSuggestedTask[] = [
      {
        title: 'Sleep wind-down: phone away & Wudu before bed',
        anchor: 'Isha',
        category: 'personal',
        durationMins: 15,
      },
      {
        title: 'Fajr prayer + 10 mins Quran recitation',
        anchor: 'Fajr',
        category: 'spiritual',
        durationMins: 20,
      },
      {
        title: 'Single Most Important Task (MIT) for 30 mins post-Fajr',
        anchor: 'Fajr',
        category: 'work',
        durationMins: 30,
      },
    ];
    return {
      text: 'A strong Fajr routine actually starts right after Isha. Here is a gentle 3-step loop to build momentum without burnout:',
      encouragement:
        'The Prophet ﷺ asked Allah to bless the early mornings of his Ummah. Start small and protect the streak!',
      suggestedTasks: tasks,
    };
  }

  if (lower.includes('ramadan') || lower.includes('fast') || lower.includes('juz') || lower.includes('quran')) {
    const tasks: AiSuggestedTask[] = [
      {
        title: 'Suhoor hydration + 4 pages of Quran before Fajr',
        anchor: 'Suhoor',
        category: 'spiritual',
        durationMins: 25,
      },
      {
        title: 'Core study/work sprint while mind is fresh',
        anchor: 'Fajr',
        category: 'work',
        durationMins: 60,
      },
      {
        title: '4 pages of Quran + 20-min Qailulah (restorative nap)',
        anchor: 'Dhuhr',
        category: 'personal',
        durationMins: 35,
      },
      {
        title: 'Pre-Iftar Dua list & 4 pages of Quran',
        anchor: 'Asr',
        category: 'spiritual',
        durationMins: 20,
      },
    ];
    return {
      text: 'Here is a balanced Ramadan blueprint combining 1 Juz/day (4 pages per prayer) with your daily responsibilities:',
      encouragement:
        'Pace yourself with mercy. Dividing Quran into 4-page anchors after each prayer makes completing a Juz feel peaceful.',
      suggestedTasks: tasks,
    };
  }

  // General intelligent goal breakdown
  const cleanGoal = prompt.trim().replace(/[.?!]+$/, '');
  const shortGoal = cleanGoal.length > 48 ? `${cleanGoal.slice(0, 48)}…` : cleanGoal;

  const tasks: AiSuggestedTask[] = [
    {
      title: `Define 3 clear milestones for: ${shortGoal}`,
      anchor: 'Fajr',
      category: 'work',
      durationMins: 20,
    },
    {
      title: `Deep execution sprint on step 1 of "${shortGoal}"`,
      anchor: 'Dhuhr',
      category: 'work',
      durationMins: 45,
    },
    {
      title: 'Quick progress check-in & adjust next step',
      anchor: 'Asr',
      category: 'personal',
      durationMins: 15,
    },
    {
      title: 'Make dua for barakah & log 1 small win',
      anchor: 'Maghrib',
      category: 'spiritual',
      durationMins: 10,
    },
  ];

  return {
    text: `Let's break "${shortGoal}" into realistic, prayer-anchored blocks so you make steady progress without neglecting your salah:`,
    encouragement:
      'Small, consistent actions loved by Allah build extraordinary outcomes over time. Tap any block below to add it to Today.',
    suggestedTasks: tasks,
  };
}
