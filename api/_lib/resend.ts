export type TransactionalEmailTemplate =
  | 'welcome'
  | 'daily_plan_summary'
  | 'reflection_note'

export interface SendTransactionalEmailInput {
  to: string
  template: TransactionalEmailTemplate
  userName?: string
  summaryLines?: string[]
  reflectionReference?: string
  reflectionGoal?: string
}

export function getResendConfig() {
  const apiKey = (process.env.RESEND_API_KEY || '').trim()
  const from = (process.env.RESEND_FROM_EMAIL || 'DeenFlow <onboarding@resend.dev>').trim()
  return {
    apiKey,
    from,
    configured: Boolean(apiKey),
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildEmailContent(input: SendTransactionalEmailInput): {
  subject: string
  html: string
  text: string
} {
  const greetingName = input.userName?.trim() ? escapeHtml(input.userName.trim()) : 'Friend'

  if (input.template === 'welcome') {
    const subject = 'Assalamu Alaikum — Welcome to DeenFlow'
    const text = `Assalamu Alaikum ${input.userName || 'Friend'},\n\nWelcome to DeenFlow. Your day is ready to flow around salah, Quran goals, and focused work.\n\n— DeenFlow`
    const html = `<div style="font-family:sans-serif;background:#04231B;color:#ffffff;padding:24px;border-radius:12px;">
      <h2 style="color:#DAF037;margin-top:0;">Assalamu Alaikum, ${greetingName}</h2>
      <p style="line-height:1.6;color:#d6e4de;">Welcome to DeenFlow. Your day is ready to flow around salah, Quran reading goals, and calm focus blocks.</p>
      <p style="color:#84A397;font-size:13px;">Transactional email sent on your request.</p>
    </div>`
    return { subject, html, text }
  }

  if (input.template === 'reflection_note') {
    const ref = input.reflectionReference?.trim() || 'Quranic Reflection'
    const goal = input.reflectionGoal?.trim() || 'Carry today’s reflection into one focused action.'
    const subject = `DeenFlow Reflection · ${ref}`
    const text = `Assalamu Alaikum ${input.userName || 'Friend'},\n\nSaved reflection (${ref}):\n${goal}\n\n— DeenFlow`
    const html = `<div style="font-family:sans-serif;background:#04231B;color:#ffffff;padding:24px;border-radius:12px;">
      <p style="color:#DAF037;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;margin:0 0 8px;">${escapeHtml(ref)}</p>
      <h2 style="margin:0 0 12px;">Your DeenFlow reflection goal</h2>
      <p style="line-height:1.6;color:#d6e4de;">${escapeHtml(goal)}</p>
    </div>`
    return { subject, html, text }
  }

  const lines = (input.summaryLines || []).slice(0, 8).map((l) => l.trim()).filter(Boolean)
  const subject = 'Your DeenFlow prayer-anchored plan'
  const text = `Assalamu Alaikum ${input.userName || 'Friend'},\n\nHere is your DeenFlow plan:\n${lines.map((l) => `- ${l}`).join('\n')}\n\n— DeenFlow`
  const listHtml = lines.map((l) => `<li style="margin-bottom:6px;">${escapeHtml(l)}</li>`).join('')
  const html = `<div style="font-family:sans-serif;background:#04231B;color:#ffffff;padding:24px;border-radius:12px;">
    <h2 style="color:#DAF037;margin-top:0;">Your DeenFlow Plan</h2>
    <ul style="line-height:1.6;color:#d6e4de;padding-left:18px;">${listHtml}</ul>
  </div>`
  return { subject, html, text }
}

export async function sendTransactionalEmail(input: SendTransactionalEmailInput) {
  const cfg = getResendConfig()
  if (!cfg.configured) {
    return {
      ok: false as const,
      status: 503,
      configured: false,
      error: 'RESEND_API_KEY is not configured. Add it in Vercel Environment Variables or Replit Secrets.',
    }
  }

  const { subject, html, text } = buildEmailContent(input)

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: cfg.from,
      to: [input.to],
      subject,
      html,
      text,
    }),
  })

  const payload = (await res.json().catch(() => ({}))) as { id?: string; message?: string }

  if (!res.ok) {
    return {
      ok: false as const,
      status: res.status === 429 ? 429 : 502,
      configured: true,
      error: payload.message || `Resend returned HTTP ${res.status}.`,
    }
  }

  return {
    ok: true as const,
    status: 200,
    configured: true,
    id: payload.id || null,
  }
}
