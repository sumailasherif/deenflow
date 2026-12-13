import { createClient } from '@supabase/supabase-js'
import type { ApiRequest } from './http.js'

export interface VerifiedSupabaseUser {
  id: string
  email: string | null
  accessToken: string
}

export function getSupabaseServerConfig(): {
  url: string | null
  publishableKey: string | null
  configured: boolean
} {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || null
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    null

  return {
    url,
    publishableKey,
    configured: Boolean(url && publishableKey),
  }
}

export function extractBearerToken(req: ApiRequest): string | null {
  const header = req.headers.authorization
  if (typeof header !== 'string') return null
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match ? match[1].trim() : null
}

export function createUserSupabaseClient(user: VerifiedSupabaseUser) {
  const { url, publishableKey, configured } = getSupabaseServerConfig()
  if (!configured || !url || !publishableKey) return null
  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${user.accessToken}` } },
  })
}

export async function verifySupabaseUser(
  req: ApiRequest
): Promise<VerifiedSupabaseUser | null> {
  const token = extractBearerToken(req)
  if (!token) return null

  const { url, publishableKey, configured } = getSupabaseServerConfig()
  if (!configured || !url || !publishableKey) return null

  try {
    const client = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    })

    const { data, error } = await client.auth.getUser(token)
    if (error || !data.user) return null

    return {
      id: data.user.id,
      email: data.user.email ?? null,
      accessToken: token,
    }
  } catch {
    return null
  }
}

export async function persistAiExchange(
  user: VerifiedSupabaseUser,
  userPrompt: string,
  assistantReply: string,
  planJson: unknown
): Promise<boolean> {
  const { url, publishableKey, configured } = getSupabaseServerConfig()
  if (!configured || !url || !publishableKey) return false

  try {
    const client = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${user.accessToken}` } },
    })

    const { error } = await client.from('ai_messages').insert([
      {
        user_id: user.id,
        role: 'user',
        content: userPrompt,
        plan_json: null,
      },
      {
        user_id: user.id,
        role: 'assistant',
        content: assistantReply,
        plan_json: planJson,
      },
    ])

    return !error
  } catch {
    return false
  }
}
