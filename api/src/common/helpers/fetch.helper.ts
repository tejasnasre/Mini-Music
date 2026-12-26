import { Endpoints, userAgents } from '#common/constants'
import type { ApiContextEnum } from '#common/enums'

type EndpointValue = (typeof Endpoints)[keyof typeof Endpoints]

interface FetchParams {
  endpoint: EndpointValue
  params: Record<string, string | number>
  context?: ApiContextEnum
  headers?: Record<string, string>
}

interface FetchResponse<T> {
  data: T
  ok: Response['ok']
}

const KEEP_MS = 5 * 60_000
const KEEP_MAX = 300

// Radio stations belong to one request, so their answers can't be shared
const neverKept: EndpointValue[] = [Endpoints.songs.station, Endpoints.songs.suggestions]

/** Good answers from JioSaavn by address, oldest first. Kept as text, so every caller gets its own copy. */
const answers = new Map<string, { at: number; text: string }>()

export const useFetch = async <T>({ endpoint, params, context, headers }: FetchParams): Promise<FetchResponse<T>> => {
  const url = new URL('https://www.jiosaavn.com/api.php')

  url.searchParams.append('__call', endpoint.toString())
  url.searchParams.append('_format', 'json')
  url.searchParams.append('_marker', '0')
  url.searchParams.append('api_version', '4')
  url.searchParams.append('ctx', context || 'web6dot0')

  Object.keys(params).forEach((key) => url.searchParams.append(key, String(params[key])))

  // Headers can change the answer (Home sends its languages in one)
  const key = `${url} ${JSON.stringify(headers ?? {})}`
  const known = answers.get(key)

  if (known && Date.now() - known.at < KEEP_MS) return { data: JSON.parse(known.text) as T, ok: true }

  const randomUserAgent = userAgents[Math.floor(Math.random() * userAgents.length)]

  const response = await fetch(url.toString(), {
    headers: { 'Content-Type': 'application/json', 'User-Agent': randomUserAgent, ...headers }
  })

  const text = await response.text()
  const data = JSON.parse(text) as T

  if (response.ok && !neverKept.includes(endpoint)) {
    answers.delete(key)
    answers.set(key, { at: Date.now(), text })
    if (answers.size > KEEP_MAX) answers.delete(answers.keys().next().value as string)
  }

  return { data, ok: response.ok }
}
