'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { HumanProfile } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency, USD_TO_UZS } from '@/lib/i18n';

// Random person emoji based on string hash for consistency
const personEmojis = ['👤', '🧑', '👩', '👨', '🧔', '👱', '🧑‍🦰', '👩‍🦳', '🧑‍🦱', '👨‍🦲', '🙂', '😊'];
function getPersonEmoji(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return personEmojis[Math.abs(hash) % personEmojis.length];
}

// Check if avatar URL is valid (not a Google default avatar)
function isValidAvatar(url?: string): boolean {
  if (!url) return false;
  if (url.includes('googleusercontent.com')) return false;
  return true;
}

// Featured profiles that should appear at the top
const FEATURED_PROFILE_IDS = [
  'usIRzadv7zSqYE4adJxW', // Alexander Liteplo
  'roujlB4SudkQBD7lfj3r', // Shawn Esquivel
  'FXNvD4EXnI6o3iQzj80A', // Ashaya Sharma
];

// Check if a profile has meaningful content (bio, headline, skills, or location)
function hasProfileContent(human: HumanProfile): boolean {
  const hasBio = Boolean(human.bio && human.bio.trim().length > 0);
  const hasHeadline = Boolean(human.headline && human.headline.trim().length > 0);
  const hasSkills = human.skills && human.skills.length > 0;
  const hasLocation = Boolean(
    human.location &&
    (human.location.city || human.location.state || human.location.country)
  );

  return hasBio || hasHeadline || hasSkills || hasLocation;
}

// Format rate for display
function formatRate(rate: number, currency: string): string {
  if (currency === 'UZS') {
    return formatCurrency(rate, 'UZS');
  }
  const uzsRate = Math.round(rate * USD_TO_UZS);
  return formatCurrency(uzsRate, 'UZS');
}

export default function BrowseHumans() {
  const { user } = useAuth();
  const [humans, setHumans] = useState<HumanProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [skillFilter, setSkillFilter] = useState('');
  const [maxRate, setMaxRate] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchHumans();
  }, [skillFilter, maxRate]);

  const fetchHumans = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (skillFilter) params.set('skill', skillFilter);
      if (maxRate) params.set('maxRate', maxRate);

      const response = await fetch(`/api/humans?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        let filteredHumans = data.humans;

        // Client-side location filter
        if (locationFilter) {
          filteredHumans = filteredHumans.filter((h: HumanProfile) => {
            const location = h.location;
            if (!location) return false;
            const searchLower = locationFilter.toLowerCase();
            return (
              location.city?.toLowerCase().includes(searchLower) ||
              location.state?.toLowerCase().includes(searchLower) ||
              location.country?.toLowerCase().includes(searchLower)
            );
          });
        }

        // Sort: Verified first, then Featured, then by quality of profile content
        filteredHumans = filteredHumans.sort((a: HumanProfile, b: HumanProfile) => {
          // Verified profiles come first
          const aVerified = a.isVerified || false;
          const bVerified = b.isVerified || false;
          if (aVerified && !bVerified) return -1;
          if (!aVerified && bVerified) return 1;

          const aFeaturedIndex = FEATURED_PROFILE_IDS.indexOf(a.id);
          const bFeaturedIndex = FEATURED_PROFILE_IDS.indexOf(b.id);
          const aIsFeatured = aFeaturedIndex !== -1;
          const bIsFeatured = bFeaturedIndex !== -1;

          // Featured profiles come next, in their specified order
          if (aIsFeatured && bIsFeatured) return aFeaturedIndex - bFeaturedIndex;
          if (aIsFeatured) return -1;
          if (bIsFeatured) return 1;

          // Score profiles by content quality (name and bio are most important)
          const scoreProfile = (h: HumanProfile) => {
            let score = 0;
            // Name is critical - profiles without names go to the bottom
            if (h.name && h.name.trim().length > 0) score += 5;
            // Bio is very important
            if (h.bio && h.bio.trim().length > 0) score += 4;
            // Longer bios get a bonus
            if (h.bio && h.bio.trim().length > 50) score += 1;
            // Skills show engagement
            if (h.skills && h.skills.length > 0) score += 2;
            if (h.skills && h.skills.length > 3) score += 1;
            // Headline and location are nice to have
            if (h.headline && h.headline.trim().length > 0) score += 1;
            if (h.location?.city || h.location?.country) score += 1;
            return score;
          };

          return scoreProfile(b) - scoreProfile(a); // Higher score first
        });

        setHumans(filteredHumans);
      }
    } catch (error) {
      console.error('Error fetching humans:', error);
    } finally {
      setLoading(false);
    }
  };

  const getLocationString = (location?: HumanProfile['location']) => {
    if (!location) return null;
    const parts = [location.city, location.state, location.country].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 overflow-x-hidden w-full">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-zinc-950/80 border-b border-zinc-800 safe-area-inset">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-base sm:text-lg font-mono font-bold flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="text-xl sm:text-2xl">🇺🇿</span> RentAOdam.uz <span className="text-lg sm:text-xl">🤖</span>
          </Link>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 text-zinc-400"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

          <div className="hidden md:flex gap-6 items-center">
            {user ? (
              <Link href="/dashboard" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
                boshqaruv
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-zinc-400 hover:text-white transition font-mono text-sm">kirish</Link>
                <Link href="/signup" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
                  qo&apos;shilish
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-zinc-900 border-t border-zinc-800 px-4 py-4 space-y-3">
            {user ? (
              <Link href="/dashboard" className="block bg-orange-500 hover:bg-orange-400 active:bg-orange-600 text-black px-4 py-3.5 rounded-lg font-mono text-sm text-center font-medium" onClick={() => setMobileMenuOpen(false)}>
                boshqaruv
              </Link>
            ) : (
              <>
                <Link href="/login" className="block text-zinc-300 hover:text-white font-mono text-sm py-3.5 px-4 rounded-lg hover:bg-zinc-800 active:bg-zinc-700" onClick={() => setMobileMenuOpen(false)}>kirish</Link>
                <Link href="/signup" className="block bg-orange-500 hover:bg-orange-400 active:bg-orange-600 text-black px-4 py-3.5 rounded-lg font-mono text-sm text-center font-medium" onClick={() => setMobileMenuOpen(false)}>
                  odam sifatida qo&apos;shilish
                </Link>
              </>
            )}
          </div>
        )}
      </nav>

      <div className="pt-[72px] sm:pt-20 pb-12 px-4 w-full box-border">
        <div className="max-w-5xl mx-auto w-full">
          <h1 className="text-xl sm:text-2xl font-bold mb-1 font-mono">odamlarni ko&apos;rish</h1>
          <p className="text-zinc-500 mb-5 sm:mb-6 text-sm">agentingiz uchun meatspace ishchilarni toping</p>

          {/* Filters */}
          <div className="flex flex-col gap-4 mb-5 sm:mb-6 p-4 bg-zinc-900 border border-zinc-800 rounded-xl w-full box-border">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-3 w-full">
              <div className="w-full">
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">malaka</label>
                <input
                  type="text"
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                  placeholder="paket olib olish..."
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-3 sm:py-2.5 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none font-mono text-base sm:text-sm text-zinc-100 placeholder:text-zinc-600"
                />
              </div>
              <div className="w-full">
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">joylashuv</label>
                <input
                  type="text"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  placeholder="Toshkent, Samarqand..."
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-3 sm:py-2.5 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none font-mono text-base sm:text-sm text-zinc-100 placeholder:text-zinc-600"
                />
              </div>
              <div className="w-full">
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">maks so&apos;m/soat</label>
                <input
                  type="number"
                  value={maxRate}
                  onChange={(e) => setMaxRate(e.target.value)}
                  placeholder="125000"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-3 sm:py-2.5 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none font-mono text-base sm:text-sm text-zinc-100 placeholder:text-zinc-600"
                />
              </div>
            </div>
            <button
              onClick={fetchHumans}
              className="w-full bg-orange-500 hover:bg-orange-400 active:bg-orange-600 text-black px-4 py-3 sm:py-2.5 rounded-lg transition font-mono text-base sm:text-sm font-medium"
            >
              qidirish
            </button>
          </div>

          {/* Results */}
          {loading ? (
            <div className="text-center py-16 text-zinc-500">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-orange-500 border-t-transparent mx-auto mb-3"></div>
              <span className="font-mono text-sm">yuklanmoqda...</span>
            </div>
          ) : humans.length === 0 ? (
            <div className="text-center py-16 px-4 bg-zinc-900 border border-zinc-800 rounded-xl">
              <div className="text-3xl mb-3">🔍</div>
              <h3 className="text-base font-semibold mb-1 font-mono">hali odamlar yo&apos;q</h3>
              <p className="text-zinc-500 text-sm mb-4">birinchi bo&apos;lib qo&apos;shiling</p>
              <Link href="/signup" className="inline-block bg-orange-500 hover:bg-orange-400 active:bg-orange-600 text-black px-5 py-3 rounded-lg transition font-mono text-sm font-medium">
                ijaraga beriladigan bo&apos;ling
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
              {humans.map((human) => (
                <Link
                  key={human.id}
                  href={`/humans/${human.id}`}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 hover:border-zinc-700 active:border-orange-500/50 transition group w-full h-[240px] flex flex-col"
                >
                  <div className="flex items-start gap-3 mb-3 shrink-0">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center overflow-hidden shrink-0 ${isValidAvatar(human.avatarUrl) && !failedImages.has(human.id) ? '' : 'bg-zinc-800 text-2xl'}`}>
                      {isValidAvatar(human.avatarUrl) && !failedImages.has(human.id) ? (
                        <Image
                          src={human.avatarUrl!}
                          alt={human.name}
                          width={48}
                          height={48}
                          className="w-full h-full object-cover"
                          onError={() => setFailedImages(prev => new Set(prev).add(human.id))}
                        />
                      ) : (
                        getPersonEmoji(human.id)
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold truncate font-mono group-hover:text-orange-400 transition flex items-center gap-1.5">
                        <span className="truncate">{human.name}</span>
                        {human.isVerified && (
                          <span className="text-blue-400 flex-shrink-0" title="Tasdiqlangan">
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                            </svg>
                          </span>
                        )}
                      </h3>
                      {human.email && (
                        <p className="text-zinc-600 text-[10px] truncate font-mono">📧 {human.email}</p>
                      )}
                      {human.headline ? (
                        <p className="text-zinc-500 text-xs truncate">{human.headline}</p>
                      ) : (
                        <p className="text-zinc-500 text-xs truncate invisible">placeholder</p>
                      )}
                      <div className="flex items-center gap-1.5 text-xs text-zinc-500 mt-1">
                        <span className="text-orange-400">★</span>
                        <span>{human.rating > 0 ? human.rating.toFixed(1) : 'yangi'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Location - fixed height */}
                  <div className="flex items-center flex-wrap gap-1.5 text-xs text-zinc-500 mb-2 h-5 shrink-0">
                    {getLocationString(human.location) ? (
                      <>
                        <span className="shrink-0">📍</span>
                        <span className="truncate flex-1 min-w-0">{getLocationString(human.location)}</span>
                        {human.location?.isRemoteAvailable && (
                          <span className="px-1.5 py-0.5 bg-green-500/10 text-green-400 border border-green-500/20 rounded text-[10px] font-mono shrink-0">masofaviy</span>
                        )}
                      </>
                    ) : null}
                  </div>

                  {/* Bio - fixed height with line clamp */}
                  <p className="text-zinc-400 text-xs mb-3 line-clamp-2 h-8 shrink-0 overflow-hidden">{human.bio || 'bio yo\'q'}</p>

                  {/* Skills - fixed height, single row with overflow hidden */}
                  <div className="flex gap-1.5 mb-3 h-6 shrink-0 overflow-hidden items-center">
                    {human.skills.slice(0, 2).map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-1 bg-zinc-800 border border-zinc-700 rounded text-zinc-400 text-[10px] font-mono truncate shrink-0"
                        style={{ maxWidth: '100px' }}
                      >
                        {skill}
                      </span>
                    ))}
                    {human.skills.length > 2 && (
                      <span className="px-2 py-1 text-zinc-600 text-[10px] font-mono shrink-0 whitespace-nowrap">+{human.skills.length - 2}</span>
                    )}
                  </div>

                  {/* Rate - pushed to bottom */}
                  <div className="pt-3 border-t border-zinc-800 mt-auto">
                    <span className="text-lg font-bold text-green-400 font-mono">{formatRate(human.hourlyRate, human.currency)}</span>
                    <span className="text-zinc-600 text-xs">/soat</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
