import {
  enforceMethod,
  getQueryParam,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import { getQulResourceForTopic } from '../_lib/qul.js'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET'])) return

  const topic = (getQueryParam(req, 'topic') || '').trim() || undefined
  const payload = await getQulResourceForTopic(topic)
  sendJson(res, 200, payload, 'public, max-age=3600')
}
