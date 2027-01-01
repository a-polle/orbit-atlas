// Fetch with a time limit that also covers the body. AbortSignal.timeout()
// would do the same, but browsers from before 2023 do not know it.
export async function request(url, seconds, read, options) {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), seconds * 1000)
  try {
    const response = await fetch(url, { ...options, signal: stop.signal })
    if (!response.ok) throw Error('Server answered ' + response.status)
    return await response[read]()
  } finally { clearTimeout(timer) }
}
