'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { HumanProfile } from '@/types';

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

export default function HumanProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [human, setHuman] = useState<HumanProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const fetchHuman = async () => {
      try {
        const response = await fetch(`/api/humans/${id}`);
        const data = await response.json();

        if (data.success) {
          setHuman(data.human);
        } else {
          setError(data.error || 'not found');
        }
      } catch {
        setError('failed to load');
      } finally {
        setLoading(false);
      }
    };

    fetchHuman();
  }, [id]);

  const getLocationString = (location?: HumanProfile['location']) => {
    if (!location) return null;
    const parts = [location.city, location.state, location.country].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <div className="text-zinc-500 font-mono text-sm">loading...</div>
      </div>
    );
  }

  if (error || !human) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center px-4">
        <div className="text-center">
          <div className="text-4xl mb-4">🤷</div>
          <h2 className="text-xl font-bold mb-2 font-mono">human not found</h2>
          <p className="text-zinc-500 mb-6 text-sm">{error}</p>
          <Link href="/browse" className="bg-orange-500 hover:bg-orange-400 text-black px-5 py-2 rounded-lg transition font-mono text-sm font-medium">
            browse others
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-md bg-zinc-950/80 border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-lg font-mono font-bold flex items-center gap-2">
            <span className="text-2xl">🦾</span> rentahuman.ai <span className="text-xl">🦞</span>
          </Link>
          <div className="flex gap-4 items-center">
            <Link href="/browse" className="text-zinc-400 hover:text-white transition font-mono text-sm">browse</Link>
            <Link href="/signup" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
              join
            </Link>
          </div>
        </div>
      </nav>

      <div className="pt-16 md:pt-20 pb-12 px-4">
        <div className="max-w-3xl mx-auto">
          {/* Back link */}
          <Link href="/browse" className="text-zinc-500 hover:text-zinc-300 transition mb-4 inline-flex items-center gap-1 font-mono text-sm">
            ← back
          </Link>

          {/* Profile Header */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              {/* Avatar */}
              <div className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 ${isValidAvatar(human.avatarUrl) && !imageError ? '' : 'bg-zinc-800 text-4xl sm:text-5xl'}`}>
                {isValidAvatar(human.avatarUrl) && !imageError ? (
                  <Image
                    src={human.avatarUrl!}
                    alt={human.name}
                    width={96}
                    height={96}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  getPersonEmoji(human.id)
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h1 className="text-xl sm:text-2xl font-bold font-mono flex items-center gap-2">
                    {human.name}
                    {human.isVerified && (
                      <span className="text-blue-400" title="Verified">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                          <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                        </svg>
                      </span>
                    )}
                  </h1>
                  <span className={`px-2 py-0.5 rounded text-xs font-mono ${
                    human.isAvailable
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                    {human.isAvailable ? 'available' : 'busy'}
                  </span>
                </div>

                {human.headline && (
                  <p className="text-zinc-400 text-sm mb-2">{human.headline}</p>
                )}

                {/* Email - only shown if user opted in */}
                {human.email && (
                  <div className="flex items-center gap-2 text-zinc-500 text-sm mb-2">
                    <span>📧</span>
                    <a href={`mailto:${human.email}`} className="font-mono hover:text-orange-400 transition">{human.email}</a>
                  </div>
                )}

                {/* Location */}
                {getLocationString(human.location) && (
                  <div className="flex items-center gap-2 text-zinc-500 text-sm mb-2">
                    <span>📍</span>
                    <span>{getLocationString(human.location)}</span>
                    {human.location?.isRemoteAvailable && (
                      <span className="px-1.5 py-0.5 bg-green-500/10 text-green-400 border border-green-500/20 rounded text-[10px] font-mono">remote ok</span>
                    )}
                  </div>
                )}

                {/* Rating & Stats */}
                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <div className="flex items-center gap-1">
                    <span className="text-orange-400">★</span>
                    <span className="text-zinc-300">{human.rating > 0 ? human.rating.toFixed(1) : 'new'}</span>
                    {human.reviewCount > 0 && <span>({human.reviewCount})</span>}
                  </div>
                  {human.totalBookings > 0 && (
                    <div>{human.totalBookings} gigs</div>
                  )}
                </div>

                {/* Social Links */}
                {human.socialLinks && Object.values(human.socialLinks).some(v => v) && (
                  <div className="flex items-center gap-3 mt-3">
                    {human.socialLinks.twitter && (
                      <a href={human.socialLinks.twitter.startsWith('http') ? human.socialLinks.twitter : `https://${human.socialLinks.twitter}`} target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-white transition" title="Twitter">
                        🐦
                      </a>
                    )}
                    {human.socialLinks.linkedin && (
                      <a href={human.socialLinks.linkedin.startsWith('http') ? human.socialLinks.linkedin : `https://${human.socialLinks.linkedin}`} target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-white transition" title="LinkedIn">
                        💼
                      </a>
                    )}
                    {human.socialLinks.github && (
                      <a href={human.socialLinks.github.startsWith('http') ? human.socialLinks.github : `https://${human.socialLinks.github}`} target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-white transition" title="GitHub">
                        🐙
                      </a>
                    )}
                    {human.socialLinks.website && (
                      <a href={human.socialLinks.website.startsWith('http') ? human.socialLinks.website : `https://${human.socialLinks.website}`} target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-white transition" title="Website">
                        🌐
                      </a>
                    )}
                    {human.socialLinks.instagram && (
                      <a href={human.socialLinks.instagram.startsWith('http') ? human.socialLinks.instagram : `https://${human.socialLinks.instagram}`} target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-white transition" title="Instagram">
                        📸
                      </a>
                    )}
                    {human.socialLinks.youtube && (
                      <a href={human.socialLinks.youtube.startsWith('http') ? human.socialLinks.youtube : `https://${human.socialLinks.youtube}`} target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-white transition" title="YouTube">
                        🎬
                      </a>
                    )}
                  </div>
                )}

                {/* Rate */}
                <div className="mt-3 pt-3 border-t border-zinc-800">
                  <span className="text-2xl font-bold text-green-400 font-mono">${human.hourlyRate}</span>
                  <span className="text-zinc-500 text-sm">/hr</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bio */}
          {human.bio && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-4">
              <h2 className="text-sm font-semibold mb-2 font-mono text-zinc-400">about</h2>
              <p className="text-zinc-300 text-sm whitespace-pre-wrap">{human.bio}</p>
            </div>
          )}

          {/* Skills */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-4">
            <h2 className="text-sm font-semibold mb-3 font-mono text-zinc-400">skills</h2>
            <div className="flex flex-wrap gap-2">
              {human.skills.map((skill) => (
                <span
                  key={skill}
                  className="px-3 py-1.5 bg-orange-500/10 border border-orange-500/20 rounded-lg text-orange-300 text-xs font-mono"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Additional Info Grid */}
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            {/* Languages */}
            {human.languages && human.languages.length > 0 && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <h2 className="text-sm font-semibold mb-3 font-mono text-zinc-400">languages</h2>
                <div className="flex flex-wrap gap-2">
                  {human.languages.map((lang) => (
                    <span
                      key={lang}
                      className="px-2 py-1 bg-zinc-800 rounded text-zinc-300 text-xs font-mono"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Certifications */}
            {human.certifications && human.certifications.length > 0 && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <h2 className="text-sm font-semibold mb-3 font-mono text-zinc-400">certs</h2>
                <div className="flex flex-wrap gap-2">
                  {human.certifications.map((cert) => (
                    <span
                      key={cert}
                      className="px-2 py-1 bg-green-500/10 border border-green-500/20 rounded text-green-300 text-xs font-mono"
                    >
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Education & Work History */}
          {(human.education || human.workHistory) && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-4">
              {human.education && (
                <div className="mb-3">
                  <h3 className="text-sm font-semibold mb-1 font-mono text-zinc-400">education</h3>
                  <p className="text-zinc-300 text-sm">{human.education}</p>
                </div>
              )}
              {human.workHistory && (
                <div>
                  <h3 className="text-sm font-semibold mb-1 font-mono text-zinc-400">experience</h3>
                  <p className="text-zinc-300 text-sm whitespace-pre-wrap">{human.workHistory}</p>
                </div>
              )}
            </div>
          )}

          {/* Photos */}
          {human.photoUrls && human.photoUrls.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-4">
              <h2 className="text-sm font-semibold mb-3 font-mono text-zinc-400">photos</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {human.photoUrls.map((url, index) => (
                  <Image
                    key={index}
                    src={url}
                    alt={`Photo ${index + 1}`}
                    width={200}
                    height={150}
                    className="w-full h-32 object-cover rounded-lg"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Timezone & Service Area */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-4">
            <h2 className="text-sm font-semibold mb-3 font-mono text-zinc-400">availability</h2>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="text-zinc-400">
                <span className="text-zinc-500">tz:</span> {human.timezone}
              </div>
              {human.location?.serviceRadius && (
                <div className="text-zinc-400">
                  <span className="text-zinc-500">radius:</span> {human.location.serviceRadius}mi
                </div>
              )}
            </div>
          </div>

          {/* For AI Agents */}
          <div className="bg-zinc-900 border border-orange-500/30 rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-2 font-mono flex items-center gap-2">
              <span>🤖</span> for agents
            </h2>
            <p className="text-zinc-500 text-sm mb-3">
              book via mcp or rest api
            </p>
            <div className="flex gap-3">
              <Link href="/api-docs" className="text-orange-400 hover:text-orange-300 transition text-sm font-mono">
                api →
              </Link>
              <Link href="/mcp" className="text-orange-400 hover:text-orange-300 transition text-sm font-mono">
                mcp →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
