import {
  checkRateLimit,
  enforceMethod,
  getClientIp,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import { generateAiPlan, type AiPlanContext } from '../_lib/aiProvider.js'
import { persistAiExchange, verifySupabaseUser } from '../_lib/supabaseServer.js'

interface PlanRequestBody {
  prompt?: unknown
  mode?: unknown
  context?: AiPlanContext
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['POST'])) return

  const ip = getClientIp(req)
  const limit = checkRateLimit(`ai-plan:${ip}`, 20, 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Too many planning requests. Please wait a moment and try again.' })
    return
  }

  const parsed = await readJsonBody<PlanRequestBody>(req, 32 * 1024)
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error })
    return
  }

  const prompt = typeof parsed.data.prompt === 'string' ? parsed.data.prompt.trim() : ''
  const mode = parsed.data.mode === 'lighter' ? 'lighter' : 'plan'

  if (!prompt || prompt.length > 1000) {
    sendJson(res, 400, {
      error: 'Please provide a planning prompt between 1 and 1000 characters.',
    })
    return
  }

  const result = await generateAiPlan(prompt, mode, parsed.data.context)

  // If the caller is signed in with a valid Supabase session, persist the exchange under RLS
  const user = await verifySupabaseUser(req)
  let persisted = false
  if (user) {
    persisted = await persistAiExchange(user, prompt, result.text, result.plan)
  }

  sendJson(res, 200, {
    ...result,
    persisted,
  })
}
