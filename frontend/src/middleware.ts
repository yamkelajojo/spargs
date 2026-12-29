import { NextRequest, NextResponse } from 'next/server'



const PROTECTED_ROUTES = ['/account', '/admin', '/rider', '/operations']



export function middleware(request: NextRequest) {

  const { pathname } = request.nextUrl



  const isProtected = PROTECTED_ROUTES.some(route => pathname.startsWith(route))

  if (!isProtected) {

    return NextResponse.next()

  }



  // Laravel derives the cookie name from APP_NAME (`backend/.env` → Spargs),

  // so the live session cookie is `spargs_session`. The older names are kept

  // as fallbacks for sessions issued before the rename.

  const session = request.cookies.get('spargs_session')?.value

    || request.cookies.get('laravel_session')?.value

    || request.cookies.get('sanctum_session')?.value



  if (!session) {

    const loginUrl = new URL('/auth/login', request.url)

    loginUrl.searchParams.set('redirect', pathname)

    return NextResponse.redirect(loginUrl)

  }



  return NextResponse.next()

}



export const config = {

  matcher: ['/account/:path*', '/admin/:path*', '/rider/:path*', '/operations/:path*'],

}

