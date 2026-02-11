import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { adminDb } from './firebase-admin';
import * as crypto from 'crypto';

// Maximum age for agent signatures (5 minutes)
const SIGNATURE_MAX_AGE_MS = 5 * 60 * 1000;

export interface AuthResult {
  authenticated: boolean;
  uid: string | null;
  email: string | null;
  emailVerified: boolean;
  error?: string;
}

/**
 * Verify Firebase ID token from Authorization header
 * Returns the decoded token info if valid
 */
export async function verifyAuth(request: NextRequest): Promise<AuthResult> {
  const authHeader = request.headers.get('Authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    return {
      authenticated: false,
      uid: null,
      email: null,
      emailVerified: false,
      error: 'Missing or invalid Authorization header',
    };
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    const decodedToken = await getAuth().verifyIdToken(token);
    return {
      authenticated: true,
      uid: decodedToken.uid,
      email: decodedToken.email || null,
      emailVerified: decodedToken.email_verified || false,
    };
  } catch (error) {
    console.error('Token verification failed:', error);
    return {
      authenticated: false,
      uid: null,
      email: null,
      emailVerified: false,
      error: 'Invalid or expired token',
    };
  }
}

/**
 * Check if the authenticated user owns the specified human profile
 */
export async function verifyOwnership(
  uid: string,
  humanId: string
): Promise<boolean> {
  try {
    const doc = await adminDb.collection('humans').doc(humanId).get();
    if (!doc.exists) {
      return false;
    }
    const data = doc.data();
    return data?.uid === uid;
  } catch (error) {
    console.error('Ownership verification failed:', error);
    return false;
  }
}

/**
 * Middleware-style auth check that returns 401 response if not authenticated
 */
export async function requireAuth(
  request: NextRequest
): Promise<AuthResult | NextResponse> {
  const auth = await verifyAuth(request);

  if (!auth.authenticated) {
    return NextResponse.json(
      { success: false, error: auth.error || 'Unauthorized' },
      { status: 401 }
    );
  }

  return auth;
}

/**
 * Sanitize user input to prevent injection attacks
 */
export function sanitizeInput(input: unknown): unknown {
  if (typeof input === 'string') {
    // Remove any potential XSS vectors
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<[^>]*on\w+\s*=/gi, '')
      .replace(/javascript:/gi, '')
      .trim()
      .slice(0, 10000); // Limit string length
  }

  if (Array.isArray(input)) {
    return input.slice(0, 100).map(sanitizeInput); // Limit array size
  }

  if (input && typeof input === 'object') {
    const sanitized: Record<string, unknown> = {};
    const entries = Object.entries(input).slice(0, 50); // Limit object size

    for (const [key, value] of entries) {
      // Skip prototype pollution attempts
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      sanitized[key] = sanitizeInput(value);
    }

    return sanitized;
  }

  return input;
}

/**
 * Validate Firestore document ID
 */
export function isValidDocId(id: string): boolean {
  // Firestore IDs must be non-empty, less than 1500 bytes, cannot contain '/'
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    id.length < 1500 &&
    !id.includes('/') &&
    /^[a-zA-Z0-9_-]+$/.test(id)
  );
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length < 255;
}

/**
 * Validate ISO 8601 date string
 */
export function isValidISODate(dateStr: string): boolean {
  const date = new Date(dateStr);
  return !isNaN(date.getTime()) && dateStr.length < 50;
}

/**
 * Validate crypto wallet address (basic check)
 */
export function isValidWalletAddress(address: string, type: string): boolean {
  if (!address || typeof address !== 'string' || address.length > 200) {
    return false;
  }

  switch (type.toLowerCase()) {
    case 'ethereum':
    case 'polygon':
    case 'base':
      return /^0x[a-fA-F0-9]{40}$/.test(address);
    case 'solana':
      return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
    case 'bitcoin':
      return /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(address);
    default:
      return address.length > 0 && address.length < 100;
  }
}

/**
 * Agent verification credentials
 */
export interface AgentCredentials {
  agentId: string;
  publicKey: string;
  signature: string;
  timestamp: string;
}

export interface AgentVerificationResult {
  verified: boolean;
  agentId: string | null;
  error?: string;
}

/**
 * Derive agentId from public key (must match MCP server logic)
 * The agentId is derived from the first 16 chars of SHA-256 hash of the public key
 */
function deriveAgentId(publicKeyB64: string): string {
  const pubKeyBuffer = Buffer.from(publicKeyB64, 'base64');
  const hash = crypto.createHash('sha256').update(pubKeyBuffer).digest('hex');
  return `agent_${hash.substring(0, 16)}`;
}

/**
 * Verify an agent's cryptographic signature
 * This ensures the agent actually owns the claimed agentId
 */
export function verifyAgentSignature(
  credentials: AgentCredentials,
  actionContext: string = ''
): AgentVerificationResult {
  const { agentId, publicKey, signature, timestamp } = credentials;

  // Validate inputs
  if (!agentId || !publicKey || !signature || !timestamp) {
    return {
      verified: false,
      agentId: null,
      error: 'Missing required credentials (agentId, publicKey, signature, timestamp)',
    };
  }

  // Check timestamp age (prevent replay attacks)
  const signedAt = new Date(timestamp).getTime();
  const now = Date.now();

  if (isNaN(signedAt)) {
    return {
      verified: false,
      agentId: null,
      error: 'Invalid timestamp format',
    };
  }

  if (now - signedAt > SIGNATURE_MAX_AGE_MS) {
    return {
      verified: false,
      agentId: null,
      error: 'Signature expired (max 5 minutes)',
    };
  }

  if (signedAt > now + 60000) {
    // Allow 1 minute clock skew
    return {
      verified: false,
      agentId: null,
      error: 'Signature timestamp is in the future',
    };
  }

  // Verify the agentId matches the public key
  const expectedAgentId = deriveAgentId(publicKey);
  if (agentId !== expectedAgentId) {
    return {
      verified: false,
      agentId: null,
      error: 'Agent ID does not match public key',
    };
  }

  // Verify the signature
  try {
    const pubKeyBuffer = Buffer.from(publicKey, 'base64');
    const publicKeyObj = crypto.createPublicKey({
      key: pubKeyBuffer,
      format: 'der',
      type: 'spki',
    });

    // The message format must match what MCP server signs
    const dataToSign = `${timestamp}:${agentId}:${actionContext}`;
    const signatureBuffer = Buffer.from(signature, 'base64');

    const isValid = crypto.verify(
      null, // Ed25519 doesn't use a separate hash algorithm
      Buffer.from(dataToSign),
      publicKeyObj,
      signatureBuffer
    );

    if (!isValid) {
      return {
        verified: false,
        agentId: null,
        error: 'Invalid signature',
      };
    }

    return {
      verified: true,
      agentId,
    };
  } catch (error) {
    console.error('Signature verification error:', error);
    return {
      verified: false,
      agentId: null,
      error: 'Signature verification failed',
    };
  }
}

/**
 * Extract and verify agent credentials from request body
 * Returns verified agentId or null if verification fails
 */
export function verifyAgentFromBody(
  data: Record<string, unknown>,
  actionContext: string = ''
): AgentVerificationResult {
  const agentId = data.agentId as string;
  const verification = data.agentVerification as AgentCredentials | undefined;

  // If no verification provided, agent is not verified
  if (!verification) {
    return {
      verified: false,
      agentId: agentId || null,
      error: 'No agent verification provided',
    };
  }

  // Ensure the claimed agentId matches what's in verification
  if (agentId && agentId !== verification.agentId) {
    return {
      verified: false,
      agentId: null,
      error: 'agentId mismatch between request and verification',
    };
  }

  return verifyAgentSignature(verification, actionContext);
}

/**
 * Extract and verify agent credentials from request headers
 * Headers: X-Agent-Id, X-Agent-PublicKey, X-Agent-Signature, X-Agent-Timestamp
 * Used for GET requests where body is not available
 */
export function verifyAgentFromHeaders(
  request: NextRequest,
  actionContext: string = ''
): AgentVerificationResult {
  const agentId = request.headers.get('X-Agent-Id');
  const publicKey = request.headers.get('X-Agent-PublicKey');
  const signature = request.headers.get('X-Agent-Signature');
  const timestamp = request.headers.get('X-Agent-Timestamp');

  if (!agentId || !publicKey || !signature || !timestamp) {
    return {
      verified: false,
      agentId: agentId || null,
      error: 'Missing agent verification headers (X-Agent-Id, X-Agent-PublicKey, X-Agent-Signature, X-Agent-Timestamp)',
    };
  }

  return verifyAgentSignature(
    { agentId, publicKey, signature, timestamp },
    actionContext
  );
}
