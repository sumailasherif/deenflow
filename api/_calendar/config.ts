import { enforceMethod, sendJson, type ApiRequest, type ApiResponse } from '../_lib/http.js'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET'])) return
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId) {
    sendJson(res, 200, { configured: false })
    return
  }
  sendJson(res, 200, { configured: true, clientId })
}
