import config from '../_calendar/config.js'
import connect from '../_calendar/connect.js'
import disconnect from '../_calendar/disconnect.js'
import status from '../_calendar/status.js'
import sync from '../_calendar/sync.js'
import { sendJson, type ApiRequest, type ApiResponse } from '../_lib/http.js'

// Keep the existing public URLs while sharing one Vercel function.
const routes = new Map(Object.entries({ config, connect, disconnect, status, sync }))

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const path = new URL(req.url || '/', 'http://localhost').pathname
  const action = /^\/api\/google-calendar\/([^/]+)\/?$/.exec(path)?.[1]
  const route = action && routes.get(action)
  if (!route) return sendJson(res, 404, { error: 'Calendar route not found.' })
  return route(req, res)
}
