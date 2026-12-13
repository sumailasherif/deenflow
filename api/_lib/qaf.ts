export interface QafConfig {
  baseUrl: string
  apiKey: string
  configured: boolean
}

export function getQafConfig(): QafConfig {
  const baseUrl = (process.env.QAF_API_BASE_URL || 'https://api.qaf.ai/v1').replace(/\/+$/, '')
  const apiKey = (process.env.QAF_API_KEY || '').trim()
  return {
    baseUrl,
    apiKey,
    configured: Boolean(apiKey),
  }
}

export async function searchQafLibrary(query: string, limit = 5) {
  const cfg = getQafConfig()
  if (!cfg.configured) {
    return {
      ok: false as const,
      status: 503,
      configured: false,
      error: 'QAF_API_KEY is not configured. Create a free key in qaf.ai Settings > API.',
    }
  }

  const res = await fetch(`${cfg.baseUrl}/search`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      query: query.trim(),
      limit: Math.min(10, Math.max(1, limit)),
    }),
  })

  if (!res.ok) {
    return {
      ok: false as const,
      status: res.status === 429 ? 429 : 502,
      configured: true,
      error:
        res.status === 429
          ? 'Qaf API rate limit reached. Please retry shortly.'
          : `Qaf API search failed with HTTP ${res.status}.`,
    }
  }

  const data = await res.json()
  return {
    ok: true as const,
    status: 200,
    configured: true,
    data,
  }
}

export async function readQafPassage(passageId: string, radius = 1) {
  const cfg = getQafConfig()
  if (!cfg.configured) {
    return {
      ok: false as const,
      status: 503,
      configured: false,
      error: 'QAF_API_KEY is not configured. Create a free key in qaf.ai Settings > API.',
    }
  }

  const safeRadius = Math.min(3, Math.max(0, radius))
  const res = await fetch(
    `${cfg.baseUrl}/passages/${encodeURIComponent(passageId)}?radius=${safeRadius}`,
    {
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        Accept: 'application/json',
      },
    }
  )

  if (!res.ok) {
    return {
      ok: false as const,
      status: res.status === 404 ? 404 : res.status === 429 ? 429 : 502,
      configured: true,
      error: `Qaf API passage lookup failed with HTTP ${res.status}.`,
    }
  }

  const data = await res.json()
  return {
    ok: true as const,
    status: 200,
    configured: true,
    data,
  }
}
