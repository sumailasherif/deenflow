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
  schedule?: Array<{ time: string; title: string; category?: string; status?: string }>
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

  if (
    /\b(sad|down|depressed|anxious|anxiety|stressed|overwhelmed|tired|exhausted|lonely|upset|hurt|crying|struggling|not okay|bad day|hard day)\b/.test(
      lower
    )
  ) {
    return {
      text: "I'm really sorry you're feeling this way. Take a slow breath — you don't have to carry everything at once, and Allah is closer than we realize in heavy moments. If you want to talk about what's weighing on you, I'm here, or we can keep today extra gentle whenever you're ready.",
      source: 'fallback',
      plan: [],
    }
  }

  if (/^(hi|hey|hello|salam|salaam|assalam|assalamu\s+alaikum|good\s+(morning|afternoon|evening))[\s!.,?]*$/.test(lower.trim())) {
    return {
      text: 'Wa alaikum assalam! How are you feeling today? Tell me what is on your mind, or ask whenever you would like help planning your day around prayer times.',
      source: 'fallback',
      plan: [],
    }
  }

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

export function buildEnglishSnippet(text: string, maxChars = 230): string {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxChars) return normalized

  const slice = normalized.slice(0, maxChars)
  const lastSentence = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '))
  if (lastSentence >= Math.floor(maxChars * 0.55)) {
    return slice.slice(0, lastSentence + 1).trim()
  }

  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace > 40 ? slice.slice(0, lastSpace) : slice
  return `${cut.replace(/[,;:\-–—]+$/, '').trim()}…`
}

export interface TranslatedPassageResult {
  englishText: string
  englishSnippet: string
}

export async function translateArabicPassagesToEnglish(
  passages: Array<{ id: string; text: string; bookTitle?: string; authorName?: string }>
): Promise<Record<string, TranslatedPassageResult>> {
  const { baseUrl, apiKey, model, configured } = getAiConfig()
  if (!configured || passages.length === 0) return {}

  const items = passages.slice(0, 6).map((p) => ({
    id: p.id,
    book: p.bookTitle || '',
    author: p.authorName || '',
    arabic: p.text.slice(0, 1400),
  }))

  const systemPrompt = [
    'You are a careful Islamic studies translator.',
    'Translate each classical Arabic tafsir passage into clear, natural, faithful English.',
    'Keep each translation concise, calm, and easy for everyday readers to understand — do not add commentary that is not in the Arabic text.',
    'Also provide a short 2-sentence English snippet (under 220 characters) summarizing the core point of the passage.',
    'Respond with STRICT valid JSON only (no markdown code fences) matching:',
    '{"translations":[{"id":"<exact id>","englishText":"<full English translation>","englishSnippet":"<concise 1-2 sentence English snippet>"}]}',
  ].join(' ')

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 18000)

    const response = await fetch(buildCompletionsUrl(baseUrl), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'x-opencode-session': `deenflow-tafsir-${globalThis.crypto.randomUUID()}`,
        'User-Agent': 'deenflow/0.1',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 1800,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify({ passages: items }) },
        ],
      }),
      signal: controller.signal,
    })

    clearTimeout(timer)
    if (!response.ok) return {}

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const rawContent = json.choices?.[0]?.message?.content?.trim() || ''
    const cleaned = rawContent
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '')
      .trim()

    const parsed = JSON.parse(cleaned) as {
      translations?: Array<{ id?: unknown; englishText?: unknown; englishSnippet?: unknown }>
    }
    if (!Array.isArray(parsed.translations)) return {}

    const out: Record<string, TranslatedPassageResult> = {}
    for (const entry of parsed.translations) {
      if (!entry || typeof entry !== 'object') continue
      const id = typeof entry.id === 'string' ? entry.id.trim() : ''
      const englishText = typeof entry.englishText === 'string' ? entry.englishText.trim() : ''
      if (!id || !englishText) continue
      const rawSnippet =
        typeof entry.englishSnippet === 'string' && entry.englishSnippet.trim()
          ? entry.englishSnippet.trim()
          : buildEnglishSnippet(englishText, 220)
      out[id] = {
        englishText,
        englishSnippet: buildEnglishSnippet(rawSnippet, 240),
      }
    }
    return out
  } catch {
    return {}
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
    'You are DeenFlow AI, a warm, calm, practical Islamic companion and productivity planner.',
    'Match your response to what the user actually wrote:',
    '1) If the user is sharing feelings or emotions (e.g. sad, stressed, anxious, tired, lonely, grateful), greeting you, or asking a conversational or reflective question WITHOUT asking for a schedule/plan, respond warmly, empathetically, and concisely (2-3 natural sentences, with gentle Islamic comfort only when fitting) and return an empty "plan": []. Do NOT force a schedule onto someone who just needs to be heard.',
    '2) If the user asks for a plan, schedule, routine, or help organizing study, work, or Quran goals (or mode is "lighter"), break their day into 3 to 4 realistic blocks anchored around daily salah times (Fajr 05:10, Dhuhr 12:35, Asr 15:42, Maghrib 18:45, Isha 20:15 unless schedule context specifies otherwise).',
    '3) If the prompt starts with "REBALANCE ONLY THESE UNFINISHED TASKS:", return exactly one plan item for each task in previousPlan, in the same order and with the same task name. Use only the remaining open time, do not add, move, or rename prayer anchors, and never include completed or skipped tasks.',
    'Always respond with STRICT valid JSON only (no markdown code fences) matching this exact schema:',
    '{"text":"Your concise, warm reply","plan":[{"slot":"After Fajr","task":"Short actionable block","time":"05:35","durationLabel":"20 min · Quran","category":"study"}]}',
    'When no schedule is needed, return {"text":"...","plan":[]}.',
    'Allowed category values: "prayer", "study", "work". Use 24h HH:MM for "time".',
    mode === 'lighter'
      ? 'The user asked to make the plan lighter: reduce durations to 10-45 min and keep at most 3 gentle blocks.'
      : 'Keep any suggested blocks realistic and sustainable.',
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
    const timer = setTimeout(() => controller.abort(), 45000)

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
        max_tokens: 1500,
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
            : `AI provider returned HTTP ${response.status} — showing local DeenFlow plan.`,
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

    const jsonStart = cleaned.indexOf('{')
    const jsonEnd = cleaned.lastIndexOf('}')
    const jsonText =
      jsonStart !== -1 && jsonEnd > jsonStart ? cleaned.slice(jsonStart, jsonEnd + 1) : cleaned

    const parsed = JSON.parse(jsonText) as { text?: unknown; plan?: unknown }
    const plan = sanitizePlanItems(parsed.plan)
    const text =
      typeof parsed.text === 'string' && parsed.text.trim()
        ? parsed.text.trim().slice(0, 600)
        : "I'm here with you. Let me know what you'd like to talk through or plan today."

    if (mode === 'lighter' && plan.length === 0) {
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
