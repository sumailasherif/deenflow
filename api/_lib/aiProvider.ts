export interface AiPlanItemPayload {
  id: string
  slot: string
  task: string
  time: string
  durationLabel: string
  category: 'prayer' | 'study' | 'work'
}

export interface AiPlanContext {
  userName?: string
  focusAreas?: string[]
  goals?: Array<{ title: string; timeLabel?: string; done?: boolean }>
  schedule?: Array<{ time: string; title: string; category?: string }>
  previousPlan?: AiPlanItemPayload[]
}

export interface AiPlanResult {
  text: string
  plan: AiPlanItemPayload[]
  source: 'live' | 'fallback'
  model?: string
  notice?: string
}

const VALID_CATEGORIES = new Set(['prayer', 'study', 'work'])

export function getAiConfig() {
  const baseUrl = (process.env.AI_BASE_URL || 'https://opencode.ai/inference/go/openai/v1').trim()
  const apiKey = (process.env.AI_API_KEY || '').trim()
  const model = (process.env.AI_MODEL || 'deepseek-v4.1-flash').trim()

  return {
    baseUrl,
    apiKey,
    model,
    configured: Boolean(apiKey),
  }
}

function buildCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/+$/, '')
  if (trimmed.endsWith('/chat/completions')) {
    return trimmed
  }
  return `${trimmed}/chat/completions`
}

function sanitizeTime(value: unknown, fallback = '10:00'): string {
  if (typeof value === 'string') {
    const match = value.trim().match(/^(\d{1,2}):(\d{2})$/)
    if (match) {
      const h = Math.min(23, Math.max(0, Number(match[1])))
      const m = Math.min(59, Math.max(0, Number(match[2])))
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    }
  }
  return fallback
}

function sanitizePlanItems(raw: unknown): AiPlanItemPayload[] {
  if (!Array.isArray(raw)) return []
  const now = Date.now()
  return raw
    .slice(0, 5)
    .map((item, idx): AiPlanItemPayload | null => {
      if (!item || typeof item !== 'object') return null
      const obj = item as Record<string, unknown>
      const task = typeof obj.task === 'string' ? obj.task.trim().slice(0, 120) : ''
      if (!task) return null
      const slot =
        typeof obj.slot === 'string' && obj.slot.trim()
          ? obj.slot.trim().slice(0, 40)
          : 'After Dhuhr'
      const time = sanitizeTime(obj.time, idx === 0 ? '05:35' : idx === 1 ? '10:00' : '16:15')
      const rawCat = typeof obj.category === 'string' ? obj.category.toLowerCase().trim() : 'study'
      const category = VALID_CATEGORIES.has(rawCat)
        ? (rawCat as 'prayer' | 'study' | 'work')
        : 'study'
      const durationLabel =
        typeof obj.durationLabel === 'string' && obj.durationLabel.trim()
          ? obj.durationLabel.trim().slice(0, 40)
          : category === 'work'
            ? '45 min · Work'
            : '25 min · Study'

      return {
        id: `ai-${now}-${idx + 1}`,
        slot,
        task,
        time,
        durationLabel,
        category,
      }
    })
    .filter((item): item is AiPlanItemPayload => item !== null)
}

export function buildFallbackPlan(
  prompt: string,
  mode: 'plan' | 'lighter' = 'plan'
): AiPlanResult {
  const now = Date.now()
  if (mode === 'lighter') {
    return {
      text: "Let's dial it back so your day stays calm, realistic, and anchored around prayer:",
      source: 'fallback',
      plan: [
        {
          id: `lp-${now}-1`,
          slot: 'After Fajr',
          task: 'Al-Kahf · 1–2 pages with quiet reflection',
          time: '05:35',
          durationLabel: '10 min · Quran',
          category: 'study',
        },
        {
          id: `lp-${now}-2`,
          slot: '10:00 – 11:00',
          task: 'One focused sprint on your top priority',
          time: '10:00',
          durationLabel: '60 min · Study',
          category: 'study',
        },
        {
          id: `lp-${now}-3`,
          slot: 'After Asr',
          task: 'Quick review & 10-min walk before Maghrib',
          time: '16:15',
          durationLabel: '20 min · Study',
          category: 'study',
        },
      ],
    }
  }

  const lower = prompt.toLowerCase()
  if (lower.includes('work') || lower.includes('project') || lower.includes('deadline')) {
    return {
      text: "Let's protect your focus around salah so you make steady progress without burning out:",
      source: 'fallback',
      plan: [
        {
          id: `p-${now}-1`,
          slot: 'After Fajr',
          task: '10 min Quran & set top 1 priority',
          time: '05:35',
          durationLabel: '10 min · Quran',
          category: 'study',
        },
        {
          id: `p-${now}-2`,
          slot: '09:30 – 11:30',
          task: 'Deep work block (notifications silenced)',
          time: '09:30',
          durationLabel: '2 hours · Work',
          category: 'work',
        },
        {
          id: `p-${now}-3`,
          slot: 'After Dhuhr',
          task: 'Admin, emails & quick wrap-up',
          time: '13:15',
          durationLabel: '45 min · Work',
          category: 'work',
        },
      ],
    }
  }

  if (lower.includes('quran') || lower.includes('surah') || lower.includes('memoriz')) {
    return {
      text: 'Small, consistent anchors around prayer make Quran goals much easier to keep:',
      source: 'fallback',
      plan: [
        {
          id: `p-${now}-1`,
          slot: 'After Fajr',
          task: '2 pages recitation with reflection',
          time: '05:30',
          durationLabel: '15 min · Quran',
          category: 'study',
        },
        {
          id: `p-${now}-2`,
          slot: 'After Asr',
          task: 'Listen & review 1 page',
          time: '16:10',
          durationLabel: '10 min · Quran',
          category: 'study',
        },
        {
          id: `p-${now}-3`,
          slot: 'After Isha',
          task: 'Surah Al-Mulk before sleep',
          time: '20:45',
          durationLabel: '10 min · Quran',
          category: 'study',
        },
      ],
    }
  }

  return {
    text: "Here's a balanced, realistic plan anchored around your prayer times:",
    source: 'fallback',
    plan: [
      {
        id: `p-${now}-1`,
        slot: 'After Fajr',
        task: '15 min Quran & quiet start',
        time: '05:30',
        durationLabel: '15 min · Quran',
        category: 'study',
      },
      {
        id: `p-${now}-2`,
        slot: '10:00 – 11:30',
        task: 'Focused session on your main goal',
        time: '10:00',
        durationLabel: '90 min · Study',
        category: 'study',
      },
      {
        id: `p-${now}-3`,
        slot: 'After Asr',
        task: 'Light review & evening adhkar',
        time: '16:15',
        durationLabel: '30 min · Study',
        category: 'study',
      },
    ],
  }
}

export async function generateAiPlan(
  prompt: string,
  mode: 'plan' | 'lighter',
  context?: AiPlanContext
): Promise<AiPlanResult> {
  const { baseUrl, apiKey, model, configured } = getAiConfig()

  if (!configured) {
    return {
      ...buildFallbackPlan(prompt, mode),
      notice: 'AI_API_KEY is not configured yet — showing local DeenFlow plan.',
    }
  }

  const systemPrompt = [
    'You are DeenFlow AI, a calm, practical Islamic productivity planning companion.',
    'Help the user break study, work, and Quran goals into 3 to 4 realistic blocks anchored around daily salah times (Fajr 05:10, Dhuhr 12:35, Asr 15:42, Maghrib 18:45, Isha 20:15 unless schedule context specifies otherwise).',
    'Always respond with STRICT valid JSON only (no markdown code fences) matching this exact schema:',
    '{"text":"1-2 concise encouraging sentences","plan":[{"slot":"After Fajr","task":"Short actionable block","time":"05:35","durationLabel":"20 min · Quran","category":"study"}]}',
    'Allowed category values: "prayer", "study", "work". Use 24h HH:MM for "time".',
    mode === 'lighter'
      ? 'The user asked to make the plan lighter: reduce durations to 10-45 min and keep at most 3 gentle blocks.'
      : 'Keep blocks realistic and sustainable.',
  ].join(' ')

  const userPayload = JSON.stringify({
    prompt,
    mode,
    userName: context?.userName,
    focusAreas: context?.focusAreas?.slice(0, 6),
    existingGoals: context?.goals?.slice(0, 6),
    existingSchedule: context?.schedule?.slice(0, 8),
    previousPlan: context?.previousPlan?.slice(0, 5),
  })

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 20000)

    const response = await fetch(buildCompletionsUrl(baseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'x-opencode-session': `deenflow-${globalThis.crypto.randomUUID()}`,
        'User-Agent': 'deenflow/0.1',
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 600,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPayload },
        ],
      }),
      signal: controller.signal,
    })

    clearTimeout(timer)

    if (!response.ok) {
      const fallback = buildFallbackPlan(prompt, mode)
      return {
        ...fallback,
        notice:
          response.status === 429
            ? 'AI provider rate limit reached — showing local DeenFlow plan.'
            : `AI provider returned HTTP ${response.status} — showing local DeenFlow plan. ${(await response.text().catch(() => '')).slice(0, 300)}`,
      }
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const rawContent = json.choices?.[0]?.message?.content?.trim() || ''
    const cleaned = rawContent
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim()

    const parsed = JSON.parse(cleaned) as { text?: unknown; plan?: unknown }
    const plan = sanitizePlanItems(parsed.plan)
    const text =
      typeof parsed.text === 'string' && parsed.text.trim()
        ? parsed.text.trim().slice(0, 500)
        : "Here's a realistic plan anchored around your salah times:"

    if (plan.length === 0) {
      return {
        ...buildFallbackPlan(prompt, mode),
        text,
        model,
      }
    }

    return {
      text,
      plan,
      source: 'live',
      model,
    }
  } catch {
    return {
      ...buildFallbackPlan(prompt, mode),
      notice: 'Could not reach AI provider right now — showing local DeenFlow plan.',
    }
  }
}
