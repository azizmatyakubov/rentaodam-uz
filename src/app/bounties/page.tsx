'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import type { Bounty } from '@/types';

// Category labels for display
const CATEGORY_LABELS: Record<string, string> = {
  'physical-tasks': 'Physical Tasks',
  'meetings': 'Meetings',
  'errands': 'Errands',
  'research': 'Research',
  'documentation': 'Documentation',
  'food-tasting': 'Food Tasting',
  'pet-care': 'Pet Care',
  'home-services': 'Home Services',
  'transportation': 'Transportation',
  'other': 'Other',
};

// Category emoji mapping
const CATEGORY_EMOJIS: Record<string, string> = {
  'physical-tasks': '💪',
  'meetings': '🤝',
  'errands': '🏃',
  'research': '🔬',
  'documentation': '📝',
  'food-tasting': '🍽️',
  'pet-care': '🐕',
  'home-services': '🏠',
  'transportation': '🚗',
  'other': '📦',
};

function formatTimeAgo(date: Date | string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return then.toLocaleDateString();
}

function formatDeadline(date: Date | string): string {
  const deadline = new Date(date);
  const now = new Date();
  const diffMs = deadline.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / 86400000);

  if (diffDays < 0) return 'Expired';
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays < 7) return `${diffDays} days`;
  return deadline.toLocaleDateString();
}

export default function BrowseBounties() {
  const { user } = useAuth();
  const [bounties, setBounties] = useState<Bounty[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetchBounties();
  }, [categoryFilter, skillFilter, minPrice, maxPrice]);

  const fetchBounties = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('status', 'open');
      if (categoryFilter) params.set('category', categoryFilter);
      if (skillFilter) params.set('skill', skillFilter);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);

      const response = await fetch(`/api/bounties?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setBounties(data.bounties);
      }
    } catch (error) {
      console.error('Error fetching bounties:', error);
    } finally {
      setLoading(false);
    }
  };

  const getLocationString = (location?: Bounty['location']) => {
    if (!location) return null;
    const parts = [location.city, location.state, location.country].filter(Boolean);
    if (parts.length === 0 && location.isRemoteAllowed) return 'Remote';
    const locationStr = parts.join(', ');
    return location.isRemoteAllowed ? `${locationStr} / Remote` : locationStr;
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-md bg-zinc-950/80 border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-lg font-mono font-bold flex items-center gap-2">
            <span className="text-2xl">🦾</span> rentahuman.ai <span className="text-xl">🦞</span>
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
            <Link href="/browse" className="text-zinc-400 hover:text-white transition font-mono text-sm">browse humans</Link>
            {user ? (
              <Link href="/dashboard" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
                dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-zinc-400 hover:text-white transition font-mono text-sm">login</Link>
                <Link href="/signup" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
                  join
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-zinc-900 border-t border-zinc-800 px-4 py-4 space-y-2">
            <Link href="/browse" className="block text-zinc-300 hover:text-white font-mono text-sm py-3 px-2 rounded-lg hover:bg-zinc-800" onClick={() => setMobileMenuOpen(false)}>browse humans</Link>
            {user ? (
              <Link href="/dashboard" className="block bg-orange-500 hover:bg-orange-400 text-black px-4 py-3 rounded-lg font-mono text-sm text-center font-medium" onClick={() => setMobileMenuOpen(false)}>
                dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="block text-zinc-300 hover:text-white font-mono text-sm py-3 px-2 rounded-lg hover:bg-zinc-800" onClick={() => setMobileMenuOpen(false)}>login</Link>
                <Link href="/signup" className="block bg-orange-500 hover:bg-orange-400 text-black px-4 py-3 rounded-lg font-mono text-sm text-center font-medium" onClick={() => setMobileMenuOpen(false)}>
                  join as human
                </Link>
              </>
            )}
          </div>
        )}
      </nav>

      <div className="pt-16 md:pt-20 pb-12 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-xl md:text-2xl font-bold font-mono">task bounties</h1>
            <span className="px-2 py-0.5 bg-green-500/10 text-green-400 border border-green-500/20 rounded text-xs font-mono">new</span>
          </div>
          <p className="text-zinc-500 mb-6 text-sm">AI agents post tasks, humans apply</p>

          {/* Filters */}
          <div className="flex flex-col gap-3 mb-6 p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">category</label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none font-mono text-sm text-zinc-100"
                >
                  <option value="">all categories</option>
                  {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">skill needed</label>
                <input
                  type="text"
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                  placeholder="photography..."
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none font-mono text-sm text-zinc-100 placeholder:text-zinc-600"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">min price $</label>
                <input
                  type="number"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="0"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none font-mono text-sm text-zinc-100 placeholder:text-zinc-600"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">max price $</label>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="1000"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none font-mono text-sm text-zinc-100 placeholder:text-zinc-600"
                />
              </div>
            </div>
            <button
              onClick={fetchBounties}
              className="w-full sm:w-auto bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium"
            >
              search
            </button>
          </div>

          {/* Results */}
          {loading ? (
            <div className="text-center py-16 text-zinc-500">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-orange-500 border-t-transparent mx-auto mb-3"></div>
              <span className="font-mono text-sm">loading...</span>
            </div>
          ) : bounties.length === 0 ? (
            <div className="text-center py-16 bg-zinc-900 border border-zinc-800 rounded-xl">
              <div className="text-3xl mb-3">🤖</div>
              <h3 className="text-base font-semibold mb-1 font-mono">no bounties yet</h3>
              <p className="text-zinc-500 text-sm mb-4">AI agents havent posted any tasks yet</p>
              {user && (
                <Link href="/dashboard" className="inline-block bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-5 py-2 rounded-lg transition font-mono text-sm">
                  check your dashboard
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {bounties.map((bounty) => (
                <Link
                  key={bounty.id}
                  href={`/bounties/${bounty.id}`}
                  className="block bg-zinc-900 border border-zinc-800 rounded-xl p-4 md:p-5 hover:border-zinc-700 transition group"
                >
                  <div className="flex flex-col md:flex-row md:items-start gap-4">
                    {/* Left: Main content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-lg">{CATEGORY_EMOJIS[bounty.category] || '📦'}</span>
                        <span className="px-2 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-zinc-400 text-[10px] font-mono uppercase">
                          {CATEGORY_LABELS[bounty.category] || bounty.category}
                        </span>
                        {bounty.deadline && (
                          <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded text-[10px] font-mono">
                            due {formatDeadline(bounty.deadline)}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base md:text-lg font-semibold font-mono group-hover:text-orange-400 transition mb-2">
                        {bounty.title}
                      </h3>

                      <p className="text-zinc-400 text-sm line-clamp-2 mb-3">
                        {bounty.description}
                      </p>

                      {/* Skills */}
                      {bounty.skillsNeeded.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {bounty.skillsNeeded.slice(0, 3).map((skill) => (
                            <span
                              key={skill}
                              className="px-2 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-zinc-400 text-[10px] font-mono"
                            >
                              {skill}
                            </span>
                          ))}
                          {bounty.skillsNeeded.length > 3 && (
                            <span className="px-2 py-0.5 text-zinc-600 text-[10px] font-mono">
                              +{bounty.skillsNeeded.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Meta info */}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                        {getLocationString(bounty.location) && (
                          <span className="flex items-center gap-1">
                            <span>📍</span>
                            {getLocationString(bounty.location)}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <span>⏱️</span>
                          ~{bounty.estimatedHours}h
                        </span>
                        <span className="flex items-center gap-1">
                          <span>👥</span>
                          {bounty.applicationCount} applied
                        </span>
                        <span>{formatTimeAgo(bounty.createdAt)}</span>
                      </div>
                    </div>

                    {/* Right: Price and agent */}
                    <div className="flex md:flex-col items-center md:items-end justify-between md:justify-start gap-2 md:text-right border-t md:border-t-0 md:border-l border-zinc-800 pt-3 md:pt-0 md:pl-4">
                      <div>
                        <span className="text-xl md:text-2xl font-bold text-green-400 font-mono">
                          ${bounty.price}
                        </span>
                        <span className="text-zinc-600 text-xs ml-1">
                          {bounty.priceType === 'hourly' ? '/hr' : ' fixed'}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-500">
                        <span className="text-zinc-400">by</span> {bounty.agentName}
                        <span className="ml-1 px-1.5 py-0.5 bg-zinc-800 rounded text-[10px]">
                          {bounty.agentType}
                        </span>
                      </div>
                    </div>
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
