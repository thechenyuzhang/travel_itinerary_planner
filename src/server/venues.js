// Keep credentials in the Node process. The browser submits only search fields.
const base = 'https://api.foursquare.com/v2/venues/'

async function findVenues (query, config, request) {
  const { FOURSQUARE_CLIENT_ID: id, FOURSQUARE_CLIENT_SECRET: secret } = config
  if (!id || !secret) return { status: 503 }
  const details = query.id !== undefined
  if (details && (typeof query.id !== 'string' || !/^[a-zA-Z0-9]{1,80}$/.test(query.id))) {
    return { status: 400 }
  }
  const url = new URL(details ? query.id + '/' : 'explore', base)
  if (!details) {
    const { near, day, offset = '0', limit = '10' } = query
    if (typeof near !== 'string' || !near.trim() || near.length > 150 ||
        typeof day !== 'string' || !/^[0-6]$/.test(day) ||
        typeof offset !== 'string' || !/^[0-9]{1,5}$/.test(offset) ||
        !['1', '10'].includes(limit)) return { status: 400 }
    url.search = new URLSearchParams({ near, day, offset, limit, price: '1,2,3,4' })
  }
  url.searchParams.set('v', '20190320')
  url.searchParams.set('client_id', id)
  url.searchParams.set('client_secret', secret)
  try {
    const result = await request(url, { redirect: 'error', signal: AbortSignal.timeout(8000) })
    if (!result.ok) return { status: 502 }
    const { response } = await result.json()
    if (details) return response?.venue ? { status: 200, data: response.venue } : { status: 502 }
    const items = response?.groups?.[0]?.items
    if (!Array.isArray(items)) return { status: 502 }
    return { status: 200, data: items.map(item => item?.venue).filter(Boolean) }
  } catch {
    return { status: 502 }
  }
}

module.exports = { findVenues }
