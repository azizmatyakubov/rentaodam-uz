import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { sanitizeInput, isValidEmail, isValidWalletAddress, requireAuth } from '@/lib/auth';
import { moderateFields } from '@/lib/content-moderation';
import type { HumanProfile } from '@/types';

// GET /api/humans - List all available humans (public)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const skill = searchParams.get('skill');
    const minRate = searchParams.get('minRate');
    const maxRate = searchParams.get('maxRate');
    const limitParam = searchParams.get('limit');
    const offsetParam = searchParams.get('offset');
    const nameParam = searchParams.get('name');

    // Validate and sanitize parameters
    const limit = Math.min(Math.max(1, parseInt(limitParam || '100')), 500);
    const offset = Math.max(0, parseInt(offsetParam || '0'));
    const nameFilter = nameParam ? String(sanitizeInput(nameParam)).slice(0, 100).toLowerCase() : null;

    // Validate rate parameters
    let minRateNum: number | undefined;
    let maxRateNum: number | undefined;

    if (minRate) {
      minRateNum = parseFloat(minRate);
      if (isNaN(minRateNum) || minRateNum < 0 || minRateNum > 10000) {
        return NextResponse.json(
          { success: false, error: 'Invalid minRate parameter' },
          { status: 400 }
        );
      }
    }

    if (maxRate) {
      maxRateNum = parseFloat(maxRate);
      if (isNaN(maxRateNum) || maxRateNum < 0 || maxRateNum > 10000) {
        return NextResponse.json(
          { success: false, error: 'Invalid maxRate parameter' },
          { status: 400 }
        );
      }
    }

    // Sanitize skill parameter
    const sanitizedSkill = skill ? String(sanitizeInput(skill)).slice(0, 100) : null;

    // First, fetch featured profiles to ensure they're always included
    const featuredSnapshot = await adminDb.collection('humans')
      .where('isAvailable', '==', true)
      .where('isFeatured', '==', true)
      .get();

    const featuredIds = new Set(featuredSnapshot.docs.map(doc => doc.id));

    let query = adminDb.collection('humans').where('isAvailable', '==', true);

    // Filter by skill if provided
    if (sanitizedSkill) {
      query = query.where('skills', 'array-contains', sanitizedSkill);
    }

    // Order by creation date (newest first) so results are consistent
    query = query.orderBy('createdAt', 'desc');

    // When filtering by name, rate, or using offset, we need to fetch more records
    // since Firestore can't filter by name (text search) server-side
    const needsClientFiltering = nameFilter || minRateNum !== undefined || maxRateNum !== undefined || offset > 0;
    const fetchLimit = needsClientFiltering ? 500 : limit; // Fetch more if we need to filter client-side

    const snapshot = await query.limit(fetchLimit).get();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mapDocToProfile = (doc: any) => {
      const data = doc.data()!;
      // Skip banned profiles
      if (data.banned) return null;
      return {
        id: doc.id,
        name: data.name,
        email: data.showEmail ? data.email : undefined, // Only if user opted in
        headline: data.headline,
        bio: data.bio,
        avatarUrl: data.avatarUrl,
        skills: data.skills,
        expertise: data.expertise,
        location: data.location,
        languages: data.languages,
        hourlyRate: data.hourlyRate,
        currency: data.currency,
        cryptoWallets: data.cryptoWallets,
        availability: data.availability,
        timezone: data.timezone,
        totalBookings: data.totalBookings,
        rating: data.rating,
        reviewCount: data.reviewCount,
        isAvailable: data.isAvailable,
        isVerified: data.isVerified,
        isProfileComplete: data.isProfileComplete ?? false,
        isFeatured: data.isFeatured ?? false,
      };
    };

    // Map featured profiles first (filter out banned)
    const featuredHumans = featuredSnapshot.docs.map(mapDocToProfile).filter(Boolean);

    // Map regular profiles, excluding duplicates (featured ones) and banned
    const regularHumans = snapshot.docs
      .filter(doc => !featuredIds.has(doc.id))
      .map(mapDocToProfile)
      .filter(Boolean);

    // Combine: featured first, then regular
    let humans = [...featuredHumans, ...regularHumans] as (HumanProfile & { isFeatured?: boolean })[];

    // Filter by rate (client-side since Firestore doesn't support multiple range queries)
    if (minRateNum !== undefined) {
      humans = humans.filter(h => h.hourlyRate >= minRateNum!);
    }
    if (maxRateNum !== undefined) {
      humans = humans.filter(h => h.hourlyRate <= maxRateNum!);
    }

    // Filter by name (case-insensitive partial match)
    if (nameFilter) {
      humans = humans.filter(h => h.name?.toLowerCase().includes(nameFilter));
    }

    // Get total count before pagination
    const totalCount = humans.length;

    // Apply pagination (offset and limit)
    if (offset > 0) {
      humans = humans.slice(offset);
    }
    humans = humans.slice(0, limit);

    return NextResponse.json({
      success: true,
      humans,
      count: humans.length,
      totalCount,
      offset,
      limit,
    });
  } catch (error) {
    console.error('Error fetching humans:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch humans' },
      { status: 500 }
    );
  }
}

// POST /api/humans - Create a new human profile (requires authentication)
export async function POST(request: NextRequest) {
  try {
    // Require authentication for profile creation
    const authResult = await requireAuth(request);
    if (authResult instanceof NextResponse) {
      return authResult;
    }

    const { uid, email: authEmail, emailVerified } = authResult;
    if (!uid) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // For OAuth users (Google/LinkedIn), email is already verified
    // For email/password users, we allow profile creation but they need to verify for full features

    const rawData = await request.json();
    const data = sanitizeInput(rawData) as Record<string, unknown>;

    // Name is optional for initial creation (OAuth can provide displayName)
    const name = data.name ? String(data.name).slice(0, 100) : '';

    // Use email from auth token, not from request body (prevent spoofing)
    const email = authEmail || data.email;
    if (!email || !isValidEmail(String(email))) {
      return NextResponse.json(
        { success: false, error: 'Valid email is required' },
        { status: 400 }
      );
    }

    // Skills are now OPTIONAL - can be added later
    const skills = Array.isArray(data.skills) ? (data.skills as string[]).slice(0, 50).map(s => String(s).slice(0, 100)) : [];

    // Crypto wallets are now OPTIONAL - can be added later
    const cryptoWallets = Array.isArray(data.cryptoWallets) ? data.cryptoWallets as Array<{ type: string; address: string; isPreferred?: boolean }> : [];

    // Validate each wallet if any are provided
    for (const wallet of cryptoWallets) {
      if (!wallet.type || !wallet.address) {
        return NextResponse.json(
          { success: false, error: 'Each wallet must have type and address' },
          { status: 400 }
        );
      }
      if (!isValidWalletAddress(wallet.address, wallet.type)) {
        return NextResponse.json(
          { success: false, error: `Invalid ${wallet.type} wallet address` },
          { status: 400 }
        );
      }
    }

    // Content moderation
    const moderation = moderateFields({
      name: String(data.name || ''),
      headline: String(data.headline || ''),
      bio: String(data.bio || ''),
    });
    if (!moderation.isClean) {
      return NextResponse.json(
        { success: false, error: `${moderation.reason}. Please revise your ${moderation.field}.` },
        { status: 400 }
      );
    }

    // Check if user already has a profile
    const existingProfile = await adminDb
      .collection('humans')
      .where('uid', '==', uid)
      .limit(1)
      .get();

    if (!existingProfile.empty) {
      return NextResponse.json(
        { success: false, error: 'You already have a profile' },
        { status: 409 }
      );
    }

    // Check if email already exists (for a different user)
    const existingEmail = await adminDb
      .collection('humans')
      .where('email', '==', email)
      .limit(1)
      .get();

    if (!existingEmail.empty) {
      return NextResponse.json(
        { success: false, error: 'Email already registered' },
        { status: 409 }
      );
    }

    // Validate hourly rate
    const hourlyRate = Number(data.hourlyRate) || 50;
    if (hourlyRate < 0 || hourlyRate > 10000) {
      return NextResponse.json(
        { success: false, error: 'Hourly rate must be between 0 and 10000' },
        { status: 400 }
      );
    }

    // Profile is complete only if they have name, skills, and at least one wallet
    const isProfileComplete = Boolean(name) && skills.length > 0 && cryptoWallets.length > 0;

    // Create the human profile with validated data
    // NOTE: Firestore doesn't accept undefined - use null or omit field
    const humanProfile: Omit<HumanProfile, 'id'> & { isProfileComplete: boolean; avatarUrl?: string } = {
      uid: uid, // Use authenticated UID
      email: String(email),
      emailVerified: emailVerified || false,
      name,
      headline: String(data.headline || '').slice(0, 200),
      bio: String(data.bio || '').slice(0, 2000),
      photoUrls: Array.isArray(data.photoUrls) ? (data.photoUrls as string[]).slice(0, 10).map(u => String(u).slice(0, 500)) : [],
      skills: skills.map(s => String(s).slice(0, 100)),
      expertise: Array.isArray(data.expertise) ? (data.expertise as string[]).slice(0, 20).map(e => String(e).slice(0, 100)) : [],
      location: data.location ? {
        city: String((data.location as Record<string, unknown>).city || '').slice(0, 100),
        state: String((data.location as Record<string, unknown>).state || '').slice(0, 100),
        country: String((data.location as Record<string, unknown>).country || '').slice(0, 100),
        isRemoteAvailable: Boolean((data.location as Record<string, unknown>).isRemoteAvailable),
        serviceRadius: Math.min(Math.max(0, Number((data.location as Record<string, unknown>).serviceRadius) || 25), 500),
      } : {
        city: '',
        state: '',
        country: '',
        isRemoteAvailable: true,
        serviceRadius: 25,
      },
      languages: Array.isArray(data.languages) ? (data.languages as string[]).slice(0, 10).map(l => String(l).slice(0, 50)) : ['English'],
      education: String(data.education || '').slice(0, 500),
      workHistory: String(data.workHistory || '').slice(0, 2000),
      certifications: Array.isArray(data.certifications) ? (data.certifications as string[]).slice(0, 20).map(c => String(c).slice(0, 200)) : [],
      hourlyRate,
      currency: (['USD', 'EUR', 'ETH', 'BTC', 'USDC'].includes(String(data.currency))
        ? String(data.currency)
        : 'USD') as 'USD' | 'EUR' | 'ETH' | 'BTC' | 'USDC',
      cryptoWallets: cryptoWallets.slice(0, 10).map(w => ({
        type: (['ethereum', 'bitcoin', 'solana', 'polygon', 'base'].includes(String(w.type).toLowerCase())
          ? String(w.type).toLowerCase()
          : 'ethereum') as 'ethereum' | 'bitcoin' | 'solana' | 'polygon' | 'base',
        address: String(w.address).slice(0, 200),
        isPreferred: Boolean(w.isPreferred),
      })),
      availability: (data.availability && typeof data.availability === 'object' && 'monday' in data.availability)
        ? data.availability as { monday: []; tuesday: []; wednesday: []; thursday: []; friday: []; saturday: []; sunday: [] }
        : {
            monday: [],
            tuesday: [],
            wednesday: [],
            thursday: [],
            friday: [],
            saturday: [],
            sunday: [],
          },
      timezone: String(data.timezone || 'UTC').slice(0, 50),
      totalBookings: 0,
      rating: 0,
      reviewCount: 0,
      isAvailable: true,
      isVerified: false, // Always false on creation, admin verifies
      isProfileComplete,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Add optional fields only if they have values (Firestore doesn't accept undefined)
    if (data.avatarUrl) {
      humanProfile.avatarUrl = String(data.avatarUrl).slice(0, 500);
    }

    // Add social links if provided
    if (data.socialLinks && typeof data.socialLinks === 'object') {
      const links = data.socialLinks as Record<string, unknown>;
      const socialLinks: Record<string, string> = {};
      if (links.twitter) socialLinks.twitter = String(links.twitter).slice(0, 200);
      if (links.linkedin) socialLinks.linkedin = String(links.linkedin).slice(0, 200);
      if (links.github) socialLinks.github = String(links.github).slice(0, 200);
      if (links.website) socialLinks.website = String(links.website).slice(0, 200);
      if (links.instagram) socialLinks.instagram = String(links.instagram).slice(0, 200);
      if (links.youtube) socialLinks.youtube = String(links.youtube).slice(0, 200);
      if (Object.keys(socialLinks).length > 0) {
        (humanProfile as Record<string, unknown>).socialLinks = socialLinks;
      }
    }

    const docRef = await adminDb.collection('humans').add(humanProfile);

    return NextResponse.json({
      success: true,
      id: docRef.id,
      message: 'Profile created successfully',
    });
  } catch (error) {
    console.error('Error creating human profile:', error);
    // Log more details for debugging
    if (error instanceof Error) {
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create profile' },
      { status: 500 }
    );
  }
}
