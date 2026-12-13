import { supabase } from './supabase'

const GOOGLE_CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events'
const GOOGLE_SCRIPT_ID = 'google-identity-services'

interface GoogleCodeResponse {
  code?: string
  error?: string
  error_description?: string
}

interface GoogleCodeClient {
  requestCode: () => void
}

interface GoogleIdentityServices {
  accounts?: {
    oauth2?: {
      initCodeClient: (options: {
        client_id: string
        scope: string
        ux_mode: 'popup'
        select_account: boolean
        include_granted_scopes: boolean
        callback: (response: GoogleCodeResponse) => void
        error_callback: (error: { type?: string; message?: string }) => void
      }) => GoogleCodeClient
    }
  }
}

declare global {
  interface Window {
    google?: GoogleIdentityServices
  }
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (!supabase) return headers
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

export async function loadGoogleIdentityServices(): Promise<boolean> {
  if (window.google?.accounts?.oauth2) return true
  const existingScript = document.getElementById(GOOGLE_SCRIPT_ID) as HTMLScriptElement | null
  if (existingScript) {
    return new Promise((resolve) => {
      existingScript.addEventListener(
        'load',
        () => resolve(Boolean(window.google?.accounts?.oauth2)),
        { once: true }
      )
      existingScript.addEventListener('error', () => resolve(false), { once: true })
    })
  }
  return new Promise((resolve) => {
    const script = document.createElement('script')
    script.id = GOOGLE_SCRIPT_ID
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve(Boolean(window.google?.accounts?.oauth2))
    script.onerror = () => resolve(false)
    document.head.appendChild(script)
  })
}

export async function fetchGoogleCalendarClientId(): Promise<string | null> {
  try {
    const response = await fetch('/api/google-calendar/config')
    if (!response.ok) return null
    const data = (await response.json()) as { clientId?: string }
    return data.clientId ?? null
  } catch {
    return null
  }
}

export function requestGoogleCalendarAuthorizationCode(clientId: string): Promise<string> {
  const initCodeClient = window.google?.accounts?.oauth2?.initCodeClient
  if (!initCodeClient) {
    return Promise.reject(new Error('Google authorization is still loading. Please try again.'))
  }
  return new Promise((resolve, reject) => {
    const client = initCodeClient({
      client_id: clientId,
      scope: `openid email ${GOOGLE_CALENDAR_SCOPE}`,
      ux_mode: 'popup',
      select_account: true,
      include_granted_scopes: true,
      callback: (response) => {
        if (response.code) resolve(response.code)
        else reject(new Error(response.error_description || 'Google authorization was cancelled.'))
      },
      error_callback: (error) => {
        reject(new Error(error.message || 'Google authorization was cancelled.'))
      },
    })
    client.requestCode()
  })
}

async function fetchCalendarApi<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const headers = await getAuthHeaders()
  const response = await fetch(path, {
    ...init,
    headers: { ...headers, ...init?.headers },
  })
  const data = (await response.json().catch(() => ({}))) as T & { error?: string }
  if (!response.ok) {
    throw new Error(data.error || 'Google Calendar request failed.')
  }
  return data
}

export async function completeGoogleCalendarConnection(code: string): Promise<string> {
  const data = await fetchCalendarApi<{ connected: boolean; googleEmail: string }>(
    '/api/google-calendar/connect',
    {
      method: 'POST',
      headers: { 'X-Requested-With': 'XmlHttpRequest' },
      body: JSON.stringify({ code }),
    }
  )
  return data.googleEmail
}

export async function getGoogleCalendarStatus(): Promise<{
  connected: boolean
  googleEmail?: string | null
  setupRequired?: boolean
  error?: string
}> {
  return fetchCalendarApi('/api/google-calendar/status')
}

export async function syncGoogleCalendarBlocks(
  blockIds: string[]
): Promise<{ syncedBlockIds: number[]; failed: Array<{ id: number; error: string }> }> {
  return fetchCalendarApi('/api/google-calendar/sync', {
    method: 'POST',
    body: JSON.stringify({
      blockIds,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    }),
  })
}

export async function disconnectGoogleCalendar(): Promise<void> {
  await fetchCalendarApi('/api/google-calendar/disconnect', { method: 'POST' })
}
