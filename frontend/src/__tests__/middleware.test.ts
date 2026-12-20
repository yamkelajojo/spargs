import { describe, it, expect } from 'vitest'
import { NextRequest } from 'next/server'
import { middleware } from '../middleware'

function requestWithCookies(path: string, cookies: Record<string, string>) {
  const cookie = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ')
  return new NextRequest(`http://localhost${path}`, { headers: { cookie } })
}

describe('middleware session gate', () => {
  it('lets a signed-in Spargs user through to a protected route', () => {
    const response = middleware(requestWithCookies('/account', { spargs_session: 'valid-session' }))

    expect(response.status).toBe(200)
    expect(response.headers.get('location')).toBeNull()
  })

  it('redirects a guest with no session cookie to login', () => {
    const response = middleware(requestWithCookies('/account/orders', {}))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toContain('/auth/login')
    expect(response.headers.get('location')).toContain('redirect=%2Faccount%2Forders')
  })

  it('still accepts the legacy laravel_session cookie', () => {
    const response = middleware(requestWithCookies('/admin', { laravel_session: 'legacy-session' }))

    expect(response.status).toBe(200)
  })

  it('does not gate public routes', () => {
    const response = middleware(requestWithCookies('/products', {}))

    expect(response.status).toBe(200)
  })
})
