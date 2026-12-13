import {
  checkRateLimit,
  enforceMethod,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import {
  sendTransactionalEmail,
  type TransactionalEmailTemplate,
} from '../_lib/resend.js'
import { verifySupabaseUser } from '../_lib/supabaseServer.js'

const ALLOWED_TEMPLATES = new Set<TransactionalEmailTemplate>([
  'welcome',
  'daily_plan_summary',
  'reflection_note',
])

interface SendEmailBody {
  template?: unknown
  userName?: unknown
  summaryLines?: unknown
  reflectionReference?: unknown
  reflectionGoal?: unknown
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['POST'])) return

  // Require an authenticated Supabase user and send only to their own verified account email
  const user = await verifySupabaseUser(req)
  if (!user || !user.email) {
    sendJson(res, 401, {
      error: 'Authentication required. Sign in with Supabase to send a transactional email.',
    })
    return
  }

  const limit = checkRateLimit(`resend:${user.id}`, 5, 10 * 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Email rate limit reached. Please wait before sending another email.' })
    return
  }

  const parsed = await readJsonBody<SendEmailBody>(req, 16 * 1024)
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error })
    return
  }

  const template = parsed.data.template as TransactionalEmailTemplate
  if (!ALLOWED_TEMPLATES.has(template)) {
    sendJson(res, 400, {
      error: 'Invalid template. Expected one of: welcome, daily_plan_summary, reflection_note.',
    })
    return
  }

  const summaryLines = Array.isArray(parsed.data.summaryLines)
    ? parsed.data.summaryLines.filter((x): x is string => typeof x === 'string').slice(0, 8)
    : undefined

  const result = await sendTransactionalEmail({
    to: user.email,
    template,
    userName: typeof parsed.data.userName === 'string' ? parsed.data.userName.slice(0, 80) : undefined,
    summaryLines,
    reflectionReference:
      typeof parsed.data.reflectionReference === 'string'
        ? parsed.data.reflectionReference.slice(0, 120)
        : undefined,
    reflectionGoal:
      typeof parsed.data.reflectionGoal === 'string'
        ? parsed.data.reflectionGoal.slice(0, 300)
        : undefined,
  })

  sendJson(res, result.status, result)
}
