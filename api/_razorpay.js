/**
 * Talks to Razorpay. The secret stays on the server, in the environment:
 * RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET, in .env.local here and in the project settings on Vercel.
 */
export function keys() {
  const id = process.env.RAZORPAY_KEY_ID?.trim()
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim()
  // Prices are still samples, so only test keys are accepted. Remove the test_ check to go live.
  return id?.startsWith('rzp_test_') && secret ? { id, secret } : null
}

export async function razorpay(path, body) {
  const k = keys()
  const res = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Basic ${Buffer.from(`${k.id}:${k.secret}`).toString('base64')}`, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(9000),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(`Razorpay ${res.status}: ${data?.error?.description ?? 'no answer'}`)
  return data
}

export const reply = (status, data) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } })

/** The request's JSON, or null when it is too long or not JSON. */
export async function read(request, max = 8000) {
  const text = await request.text()
  if (text.length > max) return null
  try {
    const data = JSON.parse(text)
    return data && typeof data === 'object' ? data : null
  } catch {
    return null
  }
}
