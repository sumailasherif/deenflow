import { enforceMethod, sendJson, type ApiRequest, type ApiResponse } from './_lib/http.js'
import { getAiConfig } from './_lib/aiProvider.js'
import { getQafConfig } from './_lib/qaf.js'
import { getQulConfig } from './_lib/qul.js'
import { getQuranFoundationConfig } from './_lib/quranFoundation.js'
import { getResendConfig } from './_lib/resend.js'
import { getSupabaseServerConfig } from './_lib/supabaseServer.js'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET'])) return

  const supabase = getSupabaseServerConfig()
  const ai = getAiConfig()
  const quranFoundation = getQuranFoundationConfig()
  const qaf = getQafConfig()
  const qul = getQulConfig()
  const resend = getResendConfig()

  sendJson(res, 200, {
    ok: true,
    service: 'deenflow-api',
    timestamp: new Date().toISOString(),
    providers: {
      supabase: {
        configured: supabase.configured,
        tierNote: 'Free tier includes Postgres + Auth (Google OAuth supported via Supabase dashboard).',
      },
      ai: {
        configured: ai.configured,
        model: ai.model,
        envVars: ['AI_BASE_URL', 'AI_API_KEY', 'AI_MODEL'],
        tierNote: 'OpenCode Go requires an active API key/plan; falls back locally when AI_API_KEY is unset.',
      },
      quranFoundation: {
        oauthConfigured: quranFoundation.oauthConfigured,
        publicFallbackEnabled: true,
        tierNote: 'Free Quran Foundation Content API via OAuth2 client credentials (falls back to public Quran.com v4 read API).',
      },
      qaf: {
        configured: qaf.configured,
        tierNote: 'Free API access on every Qaf plan via Bearer QAF_API_KEY.',
      },
      tarteelQul: {
        datasetConfigured: qul.configured,
        liveApiAvailable: qul.liveApiAvailable,
        tierNote: 'QUL live REST API is marked Coming Soon; supports downloaded QUL JSON datasets via QUL_DATASET_PATH.',
      },
      resend: {
        configured: resend.configured,
        tierNote: 'Free tier supports up to 3,000 transactional emails/month (100/day). Authenticated users only.',
      },
    },
  })
}
