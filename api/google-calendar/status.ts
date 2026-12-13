import {
  enforceMethod,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import { getGoogleConnection } from '../_lib/googleCalendar.js'
import { verifySupabaseUser } from '../_lib/supabaseServer.js'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET'])) return
  const user = await verifySupabaseUser(req)
  if (!user) {
    sendJson(res, 401, { connected: false, error: 'Sign in to check Google Calendar.' })
    return
  }

  const result = await getGoogleConnection(user)
  if (result.error) {
    sendJson(res, 200, { connected: false, setupRequired: true, error: result.error })
    return
  }
  sendJson(res, 200, {
    connected: Boolean(result.connection),
    googleEmail: result.connection?.google_email ?? null,
  })
}
