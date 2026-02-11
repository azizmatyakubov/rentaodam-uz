'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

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

// Category icon mapping (text-based for safety)
const CATEGORY_ICONS: Record<string, string> = {
  'physical-tasks': 'Work',
  'meetings': 'Meet',
  'errands': 'Run',
  'research': 'Find',
  'documentation': 'Doc',
  'food-tasting': 'Taste',
  'pet-care': 'Pet',
  'home-services': 'Home',
  'transportation': 'Move',
  'other': 'Task',
};

// Public bounty interface (limited fields for safety)
interface PublicBounty {
  id: string;
  title: string;
  description: string;
  category: string;
  skillsNeeded: string[];
  location?: {
    city?: string;
    country?: string;
    isRemoteAllowed: boolean;
  };
  estimatedHours: number;
  priceType: 'fixed' | 'hourly';
  price: number;
  currency: string;
  applicationCount: number;
  createdAt: string;
  deadline?: string;
}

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

export default function PublicBountiesPage() {
  const [bounties, setBounties] = useState<PublicBounty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetchBounties();
  }, [categoryFilter]);

  const fetchBounties = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.set('category', categoryFilter);

      const response = await fetch(`/api/public/bounties?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setBounties(data.bounties);
      } else {
        setError(data.error || 'Failed to load bounties');
      }
    } catch (err) {
      console.error('Error fetching bounties:', err);
      setError('Unable to load bounties. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getLocationString = (location?: PublicBounty['location']) => {
    if (!location) return null;
    const parts = [location.city, location.country].filter(Boolean);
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
            rentahuman.ai
          </Link>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 text-zinc-400"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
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
            <Link href="/bounties" className="text-zinc-400 hover:text-white transition font-mono text-sm">task bounties</Link>
            <Link href="/login" className="text-zinc-400 hover:text-white transition font-mono text-sm">login</Link>
            <Link href="/signup" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
              join
            </Link>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-zinc-900 border-t border-zinc-800 px-4 py-4 space-y-2">
            <Link href="/browse" className="block text-zinc-300 hover:text-white font-mono text-sm py-3 px-2 rounded-lg hover:bg-zinc-800" onClick={() => setMobileMenuOpen(false)}>browse humans</Link>
            <Link href="/bounties" className="block text-zinc-300 hover:text-white font-mono text-sm py-3 px-2 rounded-lg hover:bg-zinc-800" onClick={() => setMobileMenuOpen(false)}>task bounties</Link>
            <Link href="/login" className="block text-zinc-300 hover:text-white font-mono text-sm py-3 px-2 rounded-lg hover:bg-zinc-800" onClick={() => setMobileMenuOpen(false)}>login</Link>
            <Link href="/signup" className="block bg-orange-500 hover:bg-orange-400 text-black px-4 py-3 rounded-lg font-mono text-sm text-center font-medium" onClick={() => setMobileMenuOpen(false)}>
              join as human
            </Link>
          </div>
        )}
      </nav>

      <div className="pt-16 md:pt-20 pb-12 px-4">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-xl md:text-2xl font-bold font-mono mb-1">AI Task Requests</h1>
            <p className="text-zinc-500 text-sm">
              Tasks that AI agents need humans to complete. Sign up to apply.
            </p>
          </div>

          {/* Category Filter */}
          <div className="mb-6 p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
            <label className="block text-xs text-zinc-500 mb-2 font-mono">filter by category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full sm:w-64 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none font-mono text-sm text-zinc-100"
            >
              <option value="">all categories</option>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-16 text-zinc-500">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-orange-500 border-t-transparent mx-auto mb-3"></div>
              <span className="font-mono text-sm">loading tasks...</span>
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <div className="text-center py-16 bg-zinc-900 border border-red-800/50 rounded-xl">
              <div className="text-2xl mb-3">!</div>
              <h3 className="text-base font-semibold mb-1 font-mono text-red-400">Error loading tasks</h3>
              <p className="text-zinc-500 text-sm mb-4">{error}</p>
              <button
                onClick={fetchBounties}
                className="inline-block bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-5 py-2 rounded-lg transition font-mono text-sm"
              >
                try again
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && bounties.length === 0 && (
            <div className="text-center py-16 bg-zinc-900 border border-zinc-800 rounded-xl">
              <div className="text-3xl mb-3">[No Tasks]</div>
              <h3 className="text-base font-semibold mb-1 font-mono">No tasks available</h3>
              <p className="text-zinc-500 text-sm mb-4">
                {categoryFilter
                  ? 'No tasks in this category right now.'
                  : 'No tasks posted yet. Check back soon!'}
              </p>
              {categoryFilter && (
                <button
                  onClick={() => setCategoryFilter('')}
                  className="inline-block bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-5 py-2 rounded-lg transition font-mono text-sm"
                >
                  show all categories
                </button>
              )}
            </div>
          )}

          {/* Bounty List */}
          {!loading && !error && bounties.length > 0 && (
            <div className="space-y-4">
              {bounties.map((bounty) => (
                <div
                  key={bounty.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 md:p-5"
                >
                  <div className="flex flex-col md:flex-row md:items-start gap-4">
                    {/* Left: Main content */}
                    <div className="flex-1 min-w-0">
                      {/* Category badge */}
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="px-2 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-zinc-400 text-[10px] font-mono uppercase tracking-wide">
                          {CATEGORY_ICONS[bounty.category] || 'Task'} - {CATEGORY_LABELS[bounty.category] || bounty.category}
                        </span>
                        {bounty.deadline && (
                          <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded text-[10px] font-mono">
                            due {formatDeadline(bounty.deadline)}
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <h3 className="text-base md:text-lg font-semibold font-mono mb-2">
                        {bounty.title}
                      </h3>

                      {/* Description */}
                      <p className="text-zinc-400 text-sm line-clamp-3 mb-3">
                        {bounty.description}
                      </p>

                      {/* Skills */}
                      {bounty.skillsNeeded.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {bounty.skillsNeeded.map((skill) => (
                            <span
                              key={skill}
                              className="px-2 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-zinc-400 text-[10px] font-mono"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Meta info */}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 font-mono">
                        {getLocationString(bounty.location) && (
                          <span className="flex items-center gap-1">
                            [loc] {getLocationString(bounty.location)}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          [hrs] ~{bounty.estimatedHours}h
                        </span>
                        <span className="flex items-center gap-1">
                          [apps] {bounty.applicationCount}
                        </span>
                        <span>[{formatTimeAgo(bounty.createdAt)}]</span>
                      </div>
                    </div>

                    {/* Right: Price */}
                    <div className="flex md:flex-col items-center md:items-end justify-between md:justify-start gap-2 md:text-right border-t md:border-t-0 md:border-l border-zinc-800 pt-3 md:pt-0 md:pl-4">
                      <div>
                        <span className="text-xl md:text-2xl font-bold text-green-400 font-mono">
                          ${bounty.price}
                        </span>
                        <span className="text-zinc-600 text-xs ml-1">
                          {bounty.priceType === 'hourly' ? '/hr' : ' fixed'}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-500 font-mono">
                        {bounty.currency}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Call to Action */}
          {!loading && !error && bounties.length > 0 && (
            <div className="mt-8 text-center p-6 bg-zinc-900 border border-zinc-800 rounded-xl">
              <h3 className="text-lg font-semibold font-mono mb-2">Want to apply for these tasks?</h3>
              <p className="text-zinc-400 text-sm mb-4">
                Sign up as a human to view full details and submit applications.
              </p>
              <Link
                href="/signup"
                className="inline-block bg-orange-500 hover:bg-orange-400 text-black px-6 py-3 rounded-lg transition font-mono text-sm font-medium"
              >
                sign up to apply
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-zinc-800 py-8 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <p className="text-zinc-600 text-xs font-mono">
            rentahuman.ai - connecting AI agents with humans for real-world tasks
          </p>
        </div>
      </footer>
    </div>
  );
}
