import type { IncomingMessage, ServerResponse } from 'node:http'

export interface ApiRequest extends IncomingMessage {
  body?: unknown
  query?: Record<string, string | string[] | undefined>
}

export type ApiResponse = ServerResponse & {
  status?: (code: number) => ApiResponse
  json?: (body: unknown) => void
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>()

export function getClientIp(req: ApiRequest): string {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim()
  }
  return req.socket?.remoteAddress || 'unknown'
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now()
  const existing = rateBuckets.get(key)

  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 }
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }

  existing.count += 1
  return { allowed: true, remaining: limit - existing.count, retryAfterSeconds: 0 }
}

export function sendJson(
  res: ApiResponse,
  statusCode: number,
  payload: unknown,
  cacheControl = 'no-store'
): void {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', cacheControl)
  res.end(JSON.stringify(payload))
}

export function enforceMethod(
  req: ApiRequest,
  res: ApiResponse,
  allowed: string[]
): boolean {
  const method = (req.method || 'GET').toUpperCase()
  if (method === 'OPTIONS') {
    res.statusCode = 204
    res.setHeader('Allow', allowed.join(', '))
    res.end()
    return false
  }
  if (!allowed.includes(method)) {
    res.setHeader('Allow', allowed.join(', '))
    sendJson(res, 405, {
      error: `Method ${method} not allowed. Expected: ${allowed.join(', ')}`,
    })
    return false
  }
  return true
}

export function getQueryParam(req: ApiRequest, name: string): string | undefined {
  if (req.query && name in req.query) {
    const val = req.query[name]
    return Array.isArray(val) ? val[0] : val
  }
  const url = new URL(req.url || '/', 'http://localhost')
  return url.searchParams.get(name) ?? undefined
}

export async function readJsonBody<T = Record<string, unknown>>(
  req: ApiRequest,
  maxBytes = 64 * 1024
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try {
        return { ok: true, data: JSON.parse(req.body) as T }
      } catch {
        return { ok: false, status: 400, error: 'Invalid JSON request body.' }
      }
    }
    if (typeof req.body === 'object' && req.body !== null) {
      return { ok: true, data: req.body as T }
    }
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = []
    let total = 0
    let done = false

    req.on('data', (chunk: Buffer) => {
      if (done) return
      total += chunk.length
      if (total > maxBytes) {
        done = true
        resolve({ ok: false, status: 413, error: 'Request payload is too large.' })
        return
      }
      chunks.push(chunk)
    })

    req.on('end', () => {
      if (done) return
      done = true
      if (chunks.length === 0) {
        resolve({ ok: true, data: {} as T })
        return
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve({ ok: true, data: JSON.parse(raw) as T })
      } catch {
        resolve({ ok: false, status: 400, error: 'Invalid JSON request body.' })
      }
    })

    req.on('error', () => {
      if (done) return
      done = true
      resolve({ ok: false, status: 400, error: 'Failed to read request body.' })
    })
  })
}
