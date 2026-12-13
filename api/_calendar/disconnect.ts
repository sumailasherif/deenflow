import {
  enforceMethod,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import { removeGoogleConnection } from '../_lib/googleCalendar.js'
import { verifySupabaseUser } from '../_lib/supabaseServer.js'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['POST'])) return
  const user = await verifySupabaseUser(req)
  if (!user) {
    sendJson(res, 401, { error: 'Sign in to disconnect Google Calendar.' })
    return
  }
  const result = await removeGoogleConnection(user)
  if (!result.ok) {
    sendJson(res, 503, { error: result.error })
    return
  }
  sendJson(res, 200, { connected: false })
}
