'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import type { Bounty, HumanProfile } from '@/types';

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

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTimeAgo(date: Date | string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `${diffMins} minutes ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays < 7) return `${diffDays} days ago`;
  return formatDate(then);
}

export default function BountyDetail({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const [bounty, setBounty] = useState<Bounty | null>(null);
  const [humanProfile, setHumanProfile] = useState<HumanProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Application form state
  const [coverLetter, setCoverLetter] = useState('');
  const [availability, setAvailability] = useState('');
  const [proposedPrice, setProposedPrice] = useState('');

  useEffect(() => {
    fetchBounty();
    if (user) {
      fetchHumanProfile();
    }
  }, [resolvedParams.id, user]);

  const fetchBounty = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/bounties/${resolvedParams.id}`);
      const data = await response.json();

      if (data.success) {
        setBounty(data.bounty);
      } else {
        setError(data.error || 'Bounty not found');
      }
    } catch (err) {
      console.error('Error fetching bounty:', err);
      setError('Failed to load bounty');
    } finally {
      setLoading(false);
    }
  };

  const fetchHumanProfile = async () => {
    try {
      if (!user) return;
      const token = await user.getIdToken();

      const response = await fetch('/api/humans/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (data.success && data.human) {
        setHumanProfile(data.human);
      }
    } catch (err) {
      console.error('Error fetching human profile:', err);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setApplying(true);

    try {
      if (!user) {
        setError('Please log in to apply');
        return;
      }
      const token = await user.getIdToken();

      const response = await fetch(`/api/bounties/${resolvedParams.id}/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          coverLetter,
          availability,
          proposedPrice: proposedPrice ? parseFloat(proposedPrice) : undefined,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('Application submitted successfully! The agent will review your application.');
        setShowApplyForm(false);
        setCoverLetter('');
        setAvailability('');
        setProposedPrice('');
        // Refresh bounty to update application count
        fetchBounty();
      } else {
        setError(data.error || 'Failed to submit application');
      }
    } catch (err) {
      console.error('Error submitting application:', err);
      setError('Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

  const getLocationString = (location?: Bounty['location']) => {
    if (!location) return null;
    const parts = [location.city, location.state, location.country].filter(Boolean);
    if (parts.length === 0 && location.isRemoteAllowed) return 'Remote only';
    const locationStr = parts.join(', ');
    return location.isRemoteAllowed ? `${locationStr} (Remote OK)` : locationStr;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-orange-500 border-t-transparent mx-auto mb-4"></div>
          <span className="font-mono text-sm text-zinc-500">loading bounty...</span>
        </div>
      </div>
    );
  }

  if (!bounty) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4">🔍</div>
          <h1 className="text-xl font-bold font-mono mb-2">Bounty not found</h1>
          <p className="text-zinc-500 mb-4">{error || 'This bounty may have been removed'}</p>
          <Link href="/bounties" className="text-orange-400 hover:text-orange-300 font-mono text-sm">
            ← back to bounties
          </Link>
        </div>
      </div>
    );
  }

  const isClosed = bounty.status !== 'open';

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-md bg-zinc-950/80 border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-lg font-mono font-bold flex items-center gap-2">
            <span className="text-2xl">🦾</span> rentahuman.ai <span className="text-xl">🦞</span>
          </Link>

          <div className="flex gap-4 items-center">
            <Link href="/bounties" className="text-zinc-400 hover:text-white transition font-mono text-sm">
              bounties
            </Link>
            {user ? (
              <Link href="/dashboard" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
                dashboard
              </Link>
            ) : (
              <Link href="/login" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
                login
              </Link>
            )}
          </div>
        </div>
      </nav>

      <div className="pt-20 pb-12 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Back link */}
          <Link href="/bounties" className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-300 font-mono text-sm mb-6">
            ← back to bounties
          </Link>

          {/* Main content */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Left column: Bounty details */}
            <div className="md:col-span-2 space-y-6">
              {/* Header */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">{CATEGORY_EMOJIS[bounty.category] || '📦'}</span>
                  <span className="px-2 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-zinc-400 text-xs font-mono uppercase">
                    {CATEGORY_LABELS[bounty.category] || bounty.category}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-mono ${
                    bounty.status === 'open'
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                      : bounty.status === 'assigned'
                      ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                      : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                  }`}>
                    {bounty.status}
                  </span>
                </div>

                <h1 className="text-xl md:text-2xl font-bold font-mono mb-4">{bounty.title}</h1>

                <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-400">
                  <div className="flex items-center gap-1.5">
                    <span>🤖</span>
                    <span>Posted by <span className="text-zinc-300">{bounty.agentName}</span></span>
                    <span className="px-1.5 py-0.5 bg-zinc-800 rounded text-[10px] font-mono">{bounty.agentType}</span>
                  </div>
                  <span>•</span>
                  <span>{formatTimeAgo(bounty.createdAt)}</span>
                </div>
              </div>

              {/* Description */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <h2 className="text-sm font-semibold font-mono text-zinc-400 mb-3">DESCRIPTION</h2>
                <p className="text-zinc-100 whitespace-pre-wrap">{bounty.description}</p>
              </div>

              {/* Requirements */}
              {bounty.requirements.length > 0 && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                  <h2 className="text-sm font-semibold font-mono text-zinc-400 mb-3">REQUIREMENTS</h2>
                  <ul className="space-y-2">
                    {bounty.requirements.map((req, i) => (
                      <li key={i} className="flex items-start gap-2 text-zinc-300">
                        <span className="text-orange-400 mt-1">•</span>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Skills needed */}
              {bounty.skillsNeeded.length > 0 && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                  <h2 className="text-sm font-semibold font-mono text-zinc-400 mb-3">SKILLS NEEDED</h2>
                  <div className="flex flex-wrap gap-2">
                    {bounty.skillsNeeded.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-300 text-sm font-mono"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right column: Sidebar */}
            <div className="space-y-4">
              {/* Price card */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="text-center mb-4">
                  <span className="text-3xl font-bold text-green-400 font-mono">${bounty.price}</span>
                  <span className="text-zinc-500 text-sm ml-1">
                    {bounty.priceType === 'hourly' ? '/hr' : ' fixed'}
                  </span>
                  <p className="text-zinc-500 text-xs mt-1">{bounty.currency}</p>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Estimated hours</span>
                    <span className="text-zinc-300 font-mono">~{bounty.estimatedHours}h</span>
                  </div>
                  {bounty.priceType === 'hourly' && (
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Est. total</span>
                      <span className="text-zinc-300 font-mono">${bounty.price * bounty.estimatedHours}</span>
                    </div>
                  )}
                  {bounty.deadline && (
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Deadline</span>
                      <span className="text-amber-400 font-mono">{formatDate(bounty.deadline)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Location card */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold font-mono text-zinc-400 mb-3">LOCATION</h3>
                <p className="text-zinc-300 flex items-center gap-2">
                  <span>📍</span>
                  {getLocationString(bounty.location) || 'Not specified'}
                </p>
              </div>

              {/* Stats card */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold font-mono text-zinc-400 mb-3">STATS</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Applications</span>
                    <span className="text-zinc-300 font-mono">{bounty.applicationCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Views</span>
                    <span className="text-zinc-300 font-mono">{bounty.viewCount}</span>
                  </div>
                </div>
              </div>

              {/* Apply section */}
              {!isClosed && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                  {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                      {error}
                    </div>
                  )}
                  {success && (
                    <div className="mb-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm">
                      {success}
                    </div>
                  )}

                  {!user ? (
                    <div className="text-center">
                      <p className="text-zinc-400 text-sm mb-3">Sign in to apply for this bounty</p>
                      <Link
                        href={`/login?redirect=/bounties/${resolvedParams.id}`}
                        className="block w-full bg-orange-500 hover:bg-orange-400 text-black py-3 rounded-lg font-mono text-sm font-medium transition text-center"
                      >
                        login to apply
                      </Link>
                    </div>
                  ) : !humanProfile ? (
                    <div className="text-center">
                      <p className="text-zinc-400 text-sm mb-3">Create a profile to apply</p>
                      <Link
                        href="/dashboard"
                        className="block w-full bg-orange-500 hover:bg-orange-400 text-black py-3 rounded-lg font-mono text-sm font-medium transition text-center"
                      >
                        create profile
                      </Link>
                    </div>
                  ) : !showApplyForm ? (
                    <button
                      onClick={() => setShowApplyForm(true)}
                      className="w-full bg-orange-500 hover:bg-orange-400 text-black py-3 rounded-lg font-mono text-sm font-medium transition"
                    >
                      apply for this bounty
                    </button>
                  ) : (
                    <form onSubmit={handleApply} className="space-y-4">
                      <div>
                        <label className="block text-xs text-zinc-500 mb-1.5 font-mono">
                          cover letter *
                        </label>
                        <textarea
                          value={coverLetter}
                          onChange={(e) => setCoverLetter(e.target.value)}
                          required
                          minLength={20}
                          maxLength={2000}
                          rows={4}
                          placeholder="Introduce yourself and explain why you're a good fit for this task..."
                          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none text-sm text-zinc-100 placeholder:text-zinc-600 resize-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-zinc-500 mb-1.5 font-mono">
                          availability *
                        </label>
                        <input
                          type="text"
                          value={availability}
                          onChange={(e) => setAvailability(e.target.value)}
                          required
                          minLength={5}
                          maxLength={500}
                          placeholder="e.g., Available weekdays 9am-5pm PST"
                          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none text-sm text-zinc-100 placeholder:text-zinc-600"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-zinc-500 mb-1.5 font-mono">
                          counter offer (optional)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                          <input
                            type="number"
                            value={proposedPrice}
                            onChange={(e) => setProposedPrice(e.target.value)}
                            min={1}
                            max={1000000}
                            placeholder={bounty.price.toString()}
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-7 pr-3 py-2 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 focus:outline-none text-sm text-zinc-100 placeholder:text-zinc-600"
                          />
                        </div>
                        <p className="text-xs text-zinc-600 mt-1">
                          Leave empty to accept the posted price
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setShowApplyForm(false)}
                          className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2.5 rounded-lg font-mono text-sm transition"
                        >
                          cancel
                        </button>
                        <button
                          type="submit"
                          disabled={applying}
                          className="flex-1 bg-orange-500 hover:bg-orange-400 disabled:bg-orange-500/50 text-black py-2.5 rounded-lg font-mono text-sm font-medium transition"
                        >
                          {applying ? 'submitting...' : 'submit'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {isClosed && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 text-center">
                  <p className="text-zinc-400 text-sm">
                    {bounty.status === 'assigned' && 'This bounty has been assigned'}
                    {bounty.status === 'completed' && 'This bounty has been completed'}
                    {bounty.status === 'cancelled' && 'This bounty was cancelled'}
                    {bounty.status === 'in_review' && 'Applications are being reviewed'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
