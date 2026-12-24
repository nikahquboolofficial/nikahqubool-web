import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * ⚡ Ultra-fast (<0.01ms) In-Memory JWT Payload Decoder
 * Decodes claims directly without external libraries or API calls
 */
function decodeJwtPayload(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = Buffer.from(base64, 'base64').toString('utf8');
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

// 🛡️ LAYER 3 EDGE SHIELD: Verified SEO / Social / Ad Bots (ALWAYS ALLOWED)
const ALLOWED_BOT_PATTERN =
  /googlebot|adsbot-google|mediapartners-google|bingbot|duckduckbot|applebot|whatsapp|facebookexternalhit|facebot|instagram|twitterbot|linkedinbot|telegrambot|slackbot|vercel/i;

// 🚫 WEBSITE RIPPERS, OFFLINE CLONERS & SCRAPERS (INSTANT 403 BLOCK)
const BLOCKED_RIPPER_PATTERN =
  /cyotek|webcopy|httrack|webcopier|teleport|sitesucker|wget|scrapy|offline explorer|webstripper|webzip|grabnet|blackwidow|webwhacker|superbot|webcapture|sitegrabber|websitesucker|pagegrabber|python-requests|python-urllib|aiohttp|go-http-client|libwww-perl|lwp-trivial|curl\/|nikto|sqlmap|zgrab|masscan|dirbuster|gobuster/i;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 🔗 Always allow Android App Links / iOS Universal Links verification files directly (HTTP 200, zero redirects)
  if (pathname.startsWith('/.well-known/')) {
    return NextResponse.next();
  }

  const userAgent = (request.headers.get('user-agent') || '').trim();

  // 🛡️ Block Cyotek WebCopy, HTTrack, Wget, SiteSucker, Scrapy, etc. BEFORE serving any HTML/assets
  if (!ALLOWED_BOT_PATTERN.test(userAgent)) {
    const isRipperUa = BLOCKED_RIPPER_PATTERN.test(userAgent);
    const isEmptyUaOnPage =
      userAgent.length === 0 &&
      !pathname.startsWith('/_next') &&
      !pathname.startsWith('/api') &&
      !pathname.includes('.');

    if (isRipperUa || isEmptyUaOnPage) {
      return new NextResponse('Access Denied — Automated site downloading is prohibited.', {
        status: 403,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }
  }

  const token = request.cookies.get('user_token')?.value;
  const cookieProfileStatus = request.cookies.get('is_profile_completed')?.value;

  // 1. Static files, Next.js internal files, images aur API calls ko skip karein
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Public pages list (Sabhi users ke liye accessible)
  const publicRoutes = [
    '/',
    '/login',
    '/register',
    '/about-us',
    '/contact-us',
    '/faq',
    '/privacy-policy',
    '/safety-tips',
    '/terms-conditions'
  ];

  const isPublicRoute = 
    publicRoutes.includes(pathname) || 
    pathname.startsWith('/matrimony') ||
    pathname.startsWith('/verify-selfie') ||
    pathname.startsWith('/refund-policy') ||
    pathname.startsWith('/pricing-policy');

  // 2. Decode Token Claims & Validate JWT Expiry (Zero API Hit, prevents expired/fake-token redirect loops)
  const payload = token ? decodeJwtPayload(token) : null;
  const isTokenExpired = Boolean(payload?.exp && Date.now() / 1000 >= Number(payload.exp));
  const hasValidToken = Boolean(token && payload && !isTokenExpired);

  // CASE 1: Agar Token nahi hai ya expire/invalid ho gaya hai (User Unauthenticated hai)
  if (!hasValidToken) {
    if (!isPublicRoute) {
      const res = NextResponse.redirect(new URL('/', request.url));
      if (token) {
        res.cookies.delete('user_token');
        res.cookies.delete('is_profile_completed');
      }
      return res;
    }
    if (token) {
      const res = NextResponse.next();
      res.cookies.delete('user_token');
      res.cookies.delete('is_profile_completed');
      return res;
    }
    return NextResponse.next();
  }

  const tokenProfileStatus = payload?.IsProfileCompleted ?? payload?.isProfileCompleted;

  // 🛡️ CRITICAL AUTH LOGIC:
  const isCookieIncomplete = cookieProfileStatus === '0' || cookieProfileStatus === 'false';
  const isCookieDone = cookieProfileStatus === '1' || cookieProfileStatus === 'true';
  const isTokenDone = tokenProfileStatus === '1' || tokenProfileStatus === 'true' || tokenProfileStatus === true;

  // If cookie explicitly flags profile as incomplete ('0' / 'false'), user MUST complete profile first!
  const isDone = isCookieIncomplete ? false : (isTokenDone || isCookieDone);

  if (!isDone) {
    // 🔒 Profile incomplete: User can ONLY stay on '/complete-profile'
    if (pathname !== '/complete-profile') {
      return NextResponse.redirect(new URL('/complete-profile', request.url));
    }
  } else {
    // 🔒 Profile complete: User can NEVER open '/', '/login', '/register' or '/complete-profile'
    if (pathname === '/' || pathname === '/login' || pathname === '/register' || pathname === '/complete-profile') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};