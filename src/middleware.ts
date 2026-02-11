import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Simple in-memory rate limiting (use Redis in production)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 100; // 100 requests per minute for general
const RATE_LIMIT_STRICT = 20; // 20 requests per minute for mutations

function getRateLimitKey(request: NextRequest): string {
  // Use IP address or X-Forwarded-For header
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : 'unknown';
  return `${ip}-${request.nextUrl.pathname}`;
}

function checkRateLimit(key: string, maxRequests: number): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitMap.get(key);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (record.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  record.count++;
  return { allowed: true, remaining: maxRequests - record.count };
}

// Clean up old rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitMap.entries()) {
    if (now > value.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}, 60000);

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const response = NextResponse.next();

  // Add security headers to all responses
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // Content Security Policy
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://*.firebaseapp.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https: blob:",
      "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://firebasestorage.googleapis.com https://identitytoolkit.googleapis.com https://*.firebaseapp.com",
      "frame-src 'self' https://*.firebaseapp.com https://*.firebaseio.com https://accounts.google.com",
      "frame-ancestors 'none'",
      "form-action 'self' https://accounts.google.com",
      "base-uri 'self'",
      "upgrade-insecure-requests",
    ].join('; ')
  );

  // Prevent MIME type sniffing attacks
  response.headers.set('X-Download-Options', 'noopen');

  // Cross-Origin policies for enhanced security
  // Use 'same-origin-allow-popups' to allow OAuth popups to communicate back
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');

  // Strict Transport Security (HSTS)
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  );

  // API-specific security
  if (pathname.startsWith('/api/')) {
    // Determine rate limit based on method
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method);
    const maxRequests = isMutation ? RATE_LIMIT_STRICT : RATE_LIMIT_MAX_REQUESTS;

    const rateLimitKey = getRateLimitKey(request);
    const { allowed, remaining } = checkRateLimit(rateLimitKey, maxRequests);

    response.headers.set('X-RateLimit-Limit', maxRequests.toString());
    response.headers.set('X-RateLimit-Remaining', remaining.toString());

    if (!allowed) {
      return new NextResponse(
        JSON.stringify({
          success: false,
          error: 'Rate limit exceeded. Please try again later.'
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '60',
            'X-RateLimit-Limit': maxRequests.toString(),
            'X-RateLimit-Remaining': '0',
          },
        }
      );
    }

    // Block dangerous patterns in API requests
    const dangerousPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+=/i,
      /\$where/i,  // NoSQL injection
      /\$gt|\$lt|\$ne|\$regex/i,  // MongoDB operators
      /__proto__/i,  // Prototype pollution
      /constructor\[/i,
    ];

    // Check query params for injection attempts
    for (const [key, value] of searchParams.entries()) {
      for (const pattern of dangerousPatterns) {
        if (pattern.test(key) || pattern.test(value)) {
          return new NextResponse(
            JSON.stringify({
              success: false,
              error: 'Invalid request parameters'
            }),
            {
              status: 400,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        }
      }
    }

    // Validate ID parameters (should be alphanumeric with underscores only)
    const idPattern = /^[a-zA-Z0-9_-]+$/;
    if (pathname.includes('/humans/') || pathname.includes('/bookings/')) {
      const parts = pathname.split('/');
      const idIndex = parts.findIndex((p) => p === 'humans' || p === 'bookings') + 1;
      const id = parts[idIndex];

      if (id && id !== 'me' && !idPattern.test(id)) {
        return new NextResponse(
          JSON.stringify({
            success: false,
            error: 'Invalid ID format'
          }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    // Match all paths except static files
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.png$|.*\\.jpg$|.*\\.svg$).*)',
  ],
};
