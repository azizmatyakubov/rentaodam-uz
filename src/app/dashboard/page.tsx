'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext';
import { uploadProfilePhoto, uploadMultiplePhotos } from '@/lib/storage';
import type { HumanProfile, CryptoWallet, Conversation, Message } from '@/types';

type WalletType = CryptoWallet['type'];

// Format agent type with emoji
function formatAgentType(type: string): string {
  switch (type) {
    case 'moltbot': return '🦞 moltbot';
    case 'clawdbot': return '🤖 clawdbot';
    case 'openclaw': return '🦀 openclaw';
    default: return type;
  }
}

// Check if avatar URL is valid (not a Google default avatar)
function isValidAvatar(url?: string): boolean {
  if (!url) return false;
  if (url.includes('googleusercontent.com')) return false;
  return true;
}

export default function DashboardPage() {
  const { user, signOut, loading: authLoading, resendVerificationEmail, refreshUser } = useAuth();
  const [profile, setProfile] = useState<HumanProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'profile' | 'photos' | 'payments' | 'messages'>('profile');
  const [verificationSent, setVerificationSent] = useState(false);

  // Paid verification state
  const [checkingOut, setCheckingOut] = useState(false);
  const [verificationSuccess, setVerificationSuccess] = useState(false);

  // Conversations state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      window.location.href = '/login';
      return;
    }

    if (user) {
      fetchProfile();
    }

    // Check for verification success from Stripe redirect
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('verified') === 'success') {
      setVerificationSuccess(true);
      setMessage('Verification successful! Your blue checkmark will appear shortly...');
      // Clean up URL
      window.history.replaceState({}, '', '/dashboard');
      // Poll for verification status (webhook may take a few seconds)
      const pollForVerification = async (attempts = 0) => {
        if (attempts >= 10) {
          setMessage('Verification is processing. Please refresh the page in a moment.');
          return;
        }
        const idToken = await user?.getIdToken();
        const response = await fetch(`/api/humans/me`, {
          headers: { 'Authorization': `Bearer ${idToken}` },
        });
        if (response.ok) {
          const data = await response.json();
          if (data.human?.isVerified) {
            setProfile(data.human);
            setMessage('Verification successful! Your blue checkmark is now active.');
            return;
          }
        }
        // Try again after 2 seconds
        setTimeout(() => pollForVerification(attempts + 1), 2000);
      };
      // Start polling after initial 2 second delay
      setTimeout(() => pollForVerification(0), 2000);
    }
  }, [user, authLoading]);

  const fetchProfile = async () => {
    try {
      const idToken = await user?.getIdToken();
      const response = await fetch(`/api/humans/me`, {
        headers: {
          'Authorization': `Bearer ${idToken}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setProfile(data.human);
      } else if (response.status === 404) {
        // No profile exists - auto-create one
        await createInitialProfile();
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const createInitialProfile = async () => {
    if (!user) return;
    setCreatingProfile(true);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/humans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          name: user.displayName || '',
          email: user.email,
          avatarUrl: user.photoURL || undefined,
        }),
      });

      if (response.ok) {
        // Fetch the newly created profile
        const meResponse = await fetch('/api/humans/me', {
          headers: {
            'Authorization': `Bearer ${idToken}`,
          },
        });
        if (meResponse.ok) {
          const data = await meResponse.json();
          setProfile(data.human);
        }
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to create profile');
      }
    } catch (err) {
      console.error('Error creating profile:', err);
      setError('Failed to create profile');
    } finally {
      setCreatingProfile(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      setVerificationSent(true);
      setMessage('Verification email sent! Check your inbox.');
      setTimeout(() => setVerificationSent(false), 60000); // Allow resend after 1 minute
    } catch (err) {
      setError('Failed to send verification email');
    }
  };

  const handleRefreshVerification = async () => {
    try {
      await refreshUser();
      if (user?.emailVerified) {
        setMessage('Email verified!');
      }
    } catch {
      // Ignore errors
    }
  };

  const handleGetVerified = async () => {
    if (!user) return;
    setCheckingOut(true);
    setError('');
    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
        },
      });
      const data = await response.json();
      if (data.success && data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || 'Failed to start checkout');
      }
    } catch (err) {
      console.error('Error starting checkout:', err);
      setError('Failed to start checkout');
    } finally {
      setCheckingOut(false);
    }
  };

  const fetchConversations = async () => {
    if (!profile || !user) return;
    setLoadingConversations(true);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/conversations?humanId=${profile.id}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setConversations(data.conversations || []);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setLoadingConversations(false);
    }
  };

  const fetchMessages = async (conversationId: string) => {
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/conversations/${conversationId}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setSelectedConversation(data.conversation);
        setMessages(data.messages || []);

        // Mark as read
        if (data.conversation.unreadByHuman > 0) {
          await fetch(`/api/conversations/${conversationId}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${idToken}`,
            },
            body: JSON.stringify({ markReadByHuman: true }),
          });
          // Update local state
          setConversations(prev => prev.map(c =>
            c.id === conversationId ? { ...c, unreadByHuman: 0 } : c
          ));
        }
      }
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  };

  const sendMessage = async () => {
    if (!selectedConversation || !newMessage.trim() || !profile || !user) return;
    setSendingMessage(true);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/conversations/${selectedConversation.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          senderType: 'human',
          senderId: profile.id,
          senderName: profile.name,
          content: newMessage.trim(),
          messageType: 'text',
        }),
      });
      if (response.ok) {
        const data = await response.json();
        setMessages(prev => [...prev, data.message]);
        setNewMessage('');
        // Update conversation list
        setConversations(prev => prev.map(c =>
          c.id === selectedConversation.id
            ? { ...c, messageCount: c.messageCount + 1, lastMessageAt: new Date() }
            : c
        ));
      }
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSendingMessage(false);
    }
  };

  const archiveConversation = async (conversationId: string) => {
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/conversations/${conversationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({ status: 'archived' }),
      });
      if (response.ok) {
        setConversations(prev => prev.filter(c => c.id !== conversationId));
        if (selectedConversation?.id === conversationId) {
          setSelectedConversation(null);
          setMessages([]);
        }
      }
    } catch (err) {
      console.error('Error archiving conversation:', err);
    }
  };

  // Fetch conversations when messages tab is active
  useEffect(() => {
    if (activeTab === 'messages' && profile) {
      fetchConversations();
    }
  }, [activeTab, profile]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSave = async () => {
    if (!profile || !user) return;

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`/api/humans/${profile.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify(profile),
      });

      if (response.ok) {
        setMessage('saved!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        const data = await response.json();
        setError(data.error || 'save failed');
      }
    } catch {
      setError('save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !profile) return;

    setSaving(true);
    try {
      const avatarUrl = await uploadProfilePhoto(user.uid, file, 'avatar');
      setProfile({ ...profile, avatarUrl });
      setMessage('photo uploaded! save to apply.');
    } catch {
      setError('upload failed');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotosUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !user || !profile) return;

    const currentPhotos = profile.photoUrls || [];
    if (currentPhotos.length + files.length > 5) {
      setError('max 5 photos');
      return;
    }

    setSaving(true);
    try {
      const newUrls = await uploadMultiplePhotos(user.uid, files);
      setProfile({ ...profile, photoUrls: [...currentPhotos, ...newUrls] });
      setMessage('photos uploaded! save to apply.');
    } catch {
      setError('upload failed');
    } finally {
      setSaving(false);
    }
  };

  const removePhoto = (index: number) => {
    if (!profile) return;
    const newPhotos = (profile.photoUrls || []).filter((_, i) => i !== index);
    setProfile({ ...profile, photoUrls: newPhotos });
  };

  const addWallet = (type: WalletType, address: string) => {
    if (!profile || !address.trim()) return;
    const wallet: CryptoWallet = {
      type,
      address: address.trim(),
      isPreferred: profile.cryptoWallets.length === 0,
    };
    setProfile({ ...profile, cryptoWallets: [...profile.cryptoWallets, wallet] });
  };

  const removeWallet = (index: number) => {
    if (!profile) return;
    const wallets = profile.cryptoWallets.filter((_, i) => i !== index);
    if (wallets.length > 0 && !wallets.some(w => w.isPreferred)) {
      wallets[0].isPreferred = true;
    }
    setProfile({ ...profile, cryptoWallets: wallets });
  };

  const handleSignOut = async () => {
    await signOut();
    window.location.href = '/';
  };

  if (authLoading || loading || creatingProfile) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center">
        <div className="text-zinc-500 font-mono text-sm">
          {creatingProfile ? 'setting up your profile...' : 'loading...'}
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center px-4">
        <div className="text-center">
          <div className="text-4xl mb-4">🤷</div>
          <h2 className="text-xl font-bold mb-2 font-mono">something went wrong</h2>
          <p className="text-zinc-500 mb-6 text-sm">couldn&apos;t load your profile</p>
          <button
            onClick={() => { setLoading(true); fetchProfile(); }}
            className="bg-orange-500 hover:bg-orange-400 text-black px-5 py-2 rounded-lg transition font-mono text-sm font-medium"
          >
            try again
          </button>
        </div>
      </div>
    );
  }

  // Calculate profile completion
  const isProfileComplete = Boolean(profile.name) &&
    Array.isArray(profile.skills) && profile.skills.length > 0 &&
    Array.isArray(profile.cryptoWallets) && profile.cryptoWallets.length > 0;

  const completionSteps = [
    { done: Boolean(profile.name), label: 'Add your name' },
    { done: Array.isArray(profile.skills) && profile.skills.length > 0, label: 'Add at least one skill' },
    { done: Array.isArray(profile.cryptoWallets) && profile.cryptoWallets.length > 0, label: 'Add a payment wallet' },
  ];

  const needsEmailVerification = user && !user.emailVerified;

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-md bg-zinc-950/80 border-b border-zinc-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-lg font-mono font-bold flex items-center gap-2">
            <span className="text-2xl">🦾</span> rentahuman.ai <span className="text-xl">🦞</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href={`/humans/${profile.id}`} className="text-zinc-400 hover:text-white transition font-mono text-xs hidden sm:block">
              view profile
            </Link>
            <button
              onClick={handleSignOut}
              className="text-zinc-500 hover:text-zinc-300 transition font-mono text-xs"
            >
              logout
            </button>
          </div>
        </div>
      </nav>

      <div className="pt-16 md:pt-20 pb-12 px-4">
        <div className="max-w-3xl mx-auto">
          {/* Email Verification Banner */}
          {needsEmailVerification && (
            <div className="mb-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-yellow-400 font-mono text-sm">verify your email</h3>
                  <p className="text-zinc-400 text-xs mt-0.5">check your inbox for a verification link</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleRefreshVerification}
                    className="text-zinc-400 hover:text-white text-xs font-mono transition"
                  >
                    i&apos;ve verified
                  </button>
                  <button
                    onClick={handleResendVerification}
                    disabled={verificationSent}
                    className="bg-yellow-500 hover:bg-yellow-400 disabled:bg-zinc-700 text-black disabled:text-zinc-400 px-3 py-1.5 rounded-lg font-mono text-xs font-medium transition"
                  >
                    {verificationSent ? 'sent!' : 'resend'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Profile Completion Banner */}
          {!isProfileComplete && (
            <div className="mb-4 p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl">
              <h3 className="font-semibold text-orange-400 font-mono text-sm mb-2">complete your profile</h3>
              <p className="text-zinc-400 text-xs mb-3">finish these steps to start receiving bookings:</p>
              <div className="space-y-1.5">
                {completionSteps.map((step, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className={step.done ? 'text-green-400' : 'text-zinc-600'}>
                      {step.done ? '✓' : '○'}
                    </span>
                    <span className={step.done ? 'text-zinc-500 line-through' : 'text-zinc-300'}>
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Verified Badge Upsell - hidden for now */}
          {false && !profile?.isVerified && (
            <div className="mb-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="text-blue-400 mt-0.5">
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                      <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-blue-400 font-mono text-sm">get verified</h3>
                    <p className="text-zinc-400 text-xs mt-0.5">
                      blue checkmark + priority listing for $9.99/month
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleGetVerified}
                  disabled={checkingOut}
                  className="bg-blue-500 hover:bg-blue-400 disabled:bg-zinc-700 text-white disabled:text-zinc-400 px-4 py-2 rounded-lg font-mono text-sm font-medium transition whitespace-nowrap"
                >
                  {checkingOut ? 'loading...' : 'get verified →'}
                </button>
              </div>
            </div>
          )}

          {/* Verified Badge Status - hidden for now */}
          {false && profile?.isVerified && (
            <div className="mb-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="text-blue-400">
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                    <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-blue-400 font-mono text-sm flex items-center gap-2">
                    verified
                    <span className="text-xs text-zinc-500 font-normal">active subscription</span>
                  </h3>
                  <p className="text-zinc-400 text-xs mt-0.5">
                    your profile shows at the top of search results
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h1 className="text-xl font-bold font-mono">dashboard</h1>
              <p className="text-zinc-500 text-sm">manage your stuff</p>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-orange-500 hover:bg-orange-400 disabled:bg-zinc-700 text-black disabled:text-zinc-400 px-5 py-2 rounded-lg font-mono text-sm font-medium transition w-full sm:w-auto"
            >
              {saving ? 'saving...' : 'save'}
            </button>
          </div>

          {/* Messages */}
          {message && (
            <div className="mb-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm font-mono">
              {message}
            </div>
          )}
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm font-mono">
              {error}
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-1 mb-4 bg-zinc-900 border border-zinc-800 rounded-lg p-1 overflow-x-auto">
            {(['profile', 'photos', 'payments', 'messages'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 min-w-[70px] px-3 py-2 rounded-lg font-mono text-xs transition whitespace-nowrap relative ${
                  activeTab === tab
                    ? 'bg-orange-500 text-black font-medium'
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                {tab}
                {tab === 'messages' && conversations.reduce((sum, c) => sum + c.unreadByHuman, 0) > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center">
                    {conversations.reduce((sum, c) => sum + c.unreadByHuman, 0)}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5 space-y-5">
              {/* Avatar */}
              <div className="flex items-center gap-4">
                <div
                  onClick={() => avatarInputRef.current?.click()}
                  className="w-16 h-16 rounded-full bg-zinc-800 border-2 border-dashed border-zinc-700 hover:border-orange-500 cursor-pointer flex items-center justify-center overflow-hidden transition flex-shrink-0"
                >
                  {isValidAvatar(profile.avatarUrl) ? (
                    <Image
                      src={profile.avatarUrl!}
                      alt="Avatar"
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-zinc-500 text-xs text-center font-mono">add</span>
                  )}
                </div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <div className="min-w-0">
                  <h3 className="font-semibold font-mono truncate">{profile.name}</h3>
                  <p className="text-zinc-500 text-xs truncate">{profile.email}</p>
                  <p className="text-xs mt-1">
                    <span className={profile.isAvailable ? 'text-green-400' : 'text-red-400'}>
                      {profile.isAvailable ? 'available' : 'unavailable'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Basic Info */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1.5 font-mono">name</label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1.5 font-mono">headline</label>
                  <input
                    type="text"
                    value={profile.headline || ''}
                    onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                    placeholder="what you do"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">bio</label>
                <textarea
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  rows={3}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none resize-none font-mono text-sm"
                />
              </div>

              {/* Location */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1.5 font-mono">city</label>
                  <input
                    type="text"
                    value={profile.location?.city || ''}
                    onChange={(e) => setProfile({
                      ...profile,
                      location: { ...profile.location, city: e.target.value }
                    })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1.5 font-mono">state</label>
                  <input
                    type="text"
                    value={profile.location?.state || ''}
                    onChange={(e) => setProfile({
                      ...profile,
                      location: { ...profile.location, state: e.target.value }
                    })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs text-zinc-500 mb-1.5 font-mono">country</label>
                  <input
                    type="text"
                    value={profile.location?.country || ''}
                    onChange={(e) => setProfile({
                      ...profile,
                      location: { ...profile.location, country: e.target.value }
                    })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                  />
                </div>
              </div>

              {/* Availability Toggle */}
              <div className="flex items-center justify-between p-3 bg-zinc-800 rounded-lg">
                <div>
                  <h4 className="font-medium font-mono text-sm">available</h4>
                  <p className="text-zinc-500 text-xs">accepting bookings?</p>
                </div>
                <button
                  onClick={() => setProfile({ ...profile, isAvailable: !profile.isAvailable })}
                  className={`relative w-12 h-6 rounded-full transition ${
                    profile.isAvailable ? 'bg-green-500' : 'bg-zinc-700'
                  }`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 bg-white rounded-full transition ${
                      profile.isAvailable ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              {/* Show Email Toggle */}
              <div className="flex items-center justify-between p-3 bg-zinc-800 rounded-lg">
                <div>
                  <h4 className="font-medium font-mono text-sm">show email</h4>
                  <p className="text-zinc-500 text-xs">display email on profile?</p>
                </div>
                <button
                  onClick={() => setProfile({ ...profile, showEmail: !profile.showEmail })}
                  className={`relative w-12 h-6 rounded-full transition ${
                    profile.showEmail ? 'bg-green-500' : 'bg-zinc-700'
                  }`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 bg-white rounded-full transition ${
                      profile.showEmail ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              {/* Skills */}
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">skills</label>
                <SkillsInput
                  skills={profile.skills || []}
                  onChange={(skills) => setProfile({ ...profile, skills })}
                />
              </div>

              {/* Social Links */}
              <div>
                <label className="block text-xs text-zinc-500 mb-1.5 font-mono">social links</label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500 text-sm">🐦</span>
                    <input
                      type="text"
                      value={profile.socialLinks?.twitter || ''}
                      onChange={(e) => setProfile({
                        ...profile,
                        socialLinks: { ...profile.socialLinks, twitter: e.target.value }
                      })}
                      className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                      placeholder="twitter.com/username"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500 text-sm">💼</span>
                    <input
                      type="text"
                      value={profile.socialLinks?.linkedin || ''}
                      onChange={(e) => setProfile({
                        ...profile,
                        socialLinks: { ...profile.socialLinks, linkedin: e.target.value }
                      })}
                      className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                      placeholder="linkedin.com/in/username"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500 text-sm">🐙</span>
                    <input
                      type="text"
                      value={profile.socialLinks?.github || ''}
                      onChange={(e) => setProfile({
                        ...profile,
                        socialLinks: { ...profile.socialLinks, github: e.target.value }
                      })}
                      className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                      placeholder="github.com/username"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500 text-sm">🌐</span>
                    <input
                      type="text"
                      value={profile.socialLinks?.website || ''}
                      onChange={(e) => setProfile({
                        ...profile,
                        socialLinks: { ...profile.socialLinks, website: e.target.value }
                      })}
                      className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                      placeholder="yoursite.com"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500 text-sm">📸</span>
                    <input
                      type="text"
                      value={profile.socialLinks?.instagram || ''}
                      onChange={(e) => setProfile({
                        ...profile,
                        socialLinks: { ...profile.socialLinks, instagram: e.target.value }
                      })}
                      className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                      placeholder="instagram.com/username"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500 text-sm">🎬</span>
                    <input
                      type="text"
                      value={profile.socialLinks?.youtube || ''}
                      onChange={(e) => setProfile({
                        ...profile,
                        socialLinks: { ...profile.socialLinks, youtube: e.target.value }
                      })}
                      className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                      placeholder="youtube.com/@channel"
                    />
                  </div>
                </div>
              </div>

              {/* Hourly Rate */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1.5 font-mono">rate ($/hr)</label>
                  <input
                    type="number"
                    value={profile.hourlyRate}
                    onChange={(e) => setProfile({ ...profile, hourlyRate: Number(e.target.value) })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                    min={1}
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1.5 font-mono">timezone</label>
                  <input
                    type="text"
                    value={profile.timezone}
                    onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Photos Tab */}
          {activeTab === 'photos' && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5">
              <h3 className="text-sm font-semibold mb-1 font-mono">photos</h3>
              <p className="text-zinc-500 text-xs mb-4">
                up to 5 extra pics
              </p>

              <div
                onClick={() => photosInputRef.current?.click()}
                className="border-2 border-dashed border-zinc-700 hover:border-orange-500 rounded-lg p-6 text-center cursor-pointer transition mb-4"
              >
                <p className="text-zinc-400 text-sm font-mono">click to upload</p>
                <p className="text-zinc-600 text-xs">jpg/png, 5mb max</p>
              </div>
              <input
                ref={photosInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotosUpload}
                className="hidden"
              />

              {(profile.photoUrls?.length || 0) > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {profile.photoUrls?.map((url, index) => (
                    <div key={index} className="relative group">
                      <Image
                        src={url}
                        alt={`Photo ${index + 1}`}
                        width={150}
                        height={150}
                        className="w-full h-28 object-cover rounded-lg"
                      />
                      <button
                        onClick={() => removePhoto(index)}
                        className="absolute top-1.5 right-1.5 bg-red-500 text-white rounded-full w-6 h-6 opacity-0 group-hover:opacity-100 transition text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Payments Tab */}
          {activeTab === 'payments' && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5">
              <h3 className="text-sm font-semibold mb-1 font-mono">wallets</h3>
              <p className="text-zinc-500 text-xs mb-4">
                where agents send payment
              </p>

              {/* Add Wallet Form */}
              <WalletForm onAdd={addWallet} />

              {/* Wallet List */}
              <div className="space-y-2 mt-4">
                {profile.cryptoWallets.map((wallet, index) => (
                  <div
                    key={index}
                    className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 rounded-lg border ${
                      wallet.isPreferred
                        ? 'bg-green-500/10 border-green-500/20'
                        : 'bg-zinc-800 border-zinc-700'
                    }`}
                  >
                    <div className="flex-shrink-0 text-xs font-medium font-mono capitalize text-zinc-400">
                      {wallet.type}
                    </div>
                    <div className="flex-1 font-mono text-xs text-zinc-500 truncate">
                      {wallet.address}
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      {wallet.isPreferred && (
                        <span className="text-green-400 text-xs font-mono">primary</span>
                      )}
                      <button
                        onClick={() => removeWallet(index)}
                        className="text-zinc-600 hover:text-red-400 transition text-xs font-mono"
                      >
                        remove
                      </button>
                    </div>
                  </div>
                ))}

                {profile.cryptoWallets.length === 0 && (
                  <div className="text-center py-6 text-zinc-600 text-sm font-mono">
                    no wallets yet
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Messages Tab */}
          {activeTab === 'messages' && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="flex h-[500px]">
                {/* Conversation List */}
                <div className={`${selectedConversation ? 'hidden sm:block' : ''} w-full sm:w-1/3 border-r border-zinc-800 overflow-y-auto`}>
                  <div className="p-3 border-b border-zinc-800">
                    <h3 className="text-sm font-semibold font-mono">messages</h3>
                    <p className="text-zinc-500 text-xs">AI agents contacting you</p>
                  </div>

                  {loadingConversations ? (
                    <div className="p-4 text-center text-zinc-500 text-sm font-mono">loading...</div>
                  ) : conversations.length === 0 ? (
                    <div className="p-6 text-center text-zinc-600">
                      <p className="text-2xl mb-2">💬</p>
                      <p className="font-mono text-xs">no messages yet</p>
                      <p className="text-xs mt-1">AI agents will contact you here</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-zinc-800">
                      {conversations.map((conv) => (
                        <button
                          key={conv.id}
                          onClick={() => fetchMessages(conv.id)}
                          className={`w-full p-3 text-left hover:bg-zinc-800/50 transition ${
                            selectedConversation?.id === conv.id ? 'bg-zinc-800' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-sm truncate">{conv.agentName}</span>
                                <span className="text-[10px] px-1.5 py-0.5 bg-zinc-700 text-zinc-400 rounded font-mono">
                                  {formatAgentType(conv.agentType)}
                                </span>
                              </div>
                              <p className="text-zinc-400 text-xs truncate mt-0.5">{conv.subject}</p>
                              <p className="text-zinc-600 text-[10px] mt-1 font-mono">
                                {conv.messageCount} msg{conv.messageCount !== 1 ? 's' : ''} · {new Date(conv.lastMessageAt).toLocaleDateString()}
                              </p>
                            </div>
                            {conv.unreadByHuman > 0 && (
                              <span className="w-5 h-5 bg-orange-500 text-black text-[10px] rounded-full flex items-center justify-center font-bold flex-shrink-0">
                                {conv.unreadByHuman}
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Chat View */}
                <div className={`${selectedConversation ? '' : 'hidden sm:flex'} flex-1 flex flex-col`}>
                  {selectedConversation ? (
                    <>
                      {/* Chat Header */}
                      <div className="p-3 border-b border-zinc-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => { setSelectedConversation(null); setMessages([]); }}
                            className="sm:hidden text-zinc-400 hover:text-white"
                          >
                            ←
                          </button>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm">{selectedConversation.agentName}</span>
                              <span className="text-[10px] px-1.5 py-0.5 bg-zinc-700 text-zinc-400 rounded font-mono">
                                {formatAgentType(selectedConversation.agentType)}
                              </span>
                            </div>
                            <p className="text-zinc-500 text-xs">{selectedConversation.subject}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => fetchMessages(selectedConversation.id)}
                            className="text-zinc-500 hover:text-orange-400 text-xs font-mono"
                          >
                            refresh
                          </button>
                          <button
                            onClick={() => archiveConversation(selectedConversation.id)}
                            className="text-zinc-500 hover:text-red-400 text-xs font-mono"
                          >
                            archive
                          </button>
                        </div>
                      </div>

                      {/* Messages */}
                      <div className="flex-1 overflow-y-auto p-3 space-y-3">
                        {messages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`flex ${msg.senderType === 'human' ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[80%] p-3 rounded-lg ${
                                msg.senderType === 'human'
                                  ? 'bg-orange-500 text-black'
                                  : 'bg-zinc-800 text-white'
                              }`}
                            >
                              {msg.messageType === 'task_request' && msg.metadata && (
                                <div className="mb-2 p-2 bg-black/20 rounded text-xs">
                                  <p className="font-semibold">{msg.metadata.taskTitle}</p>
                                  {msg.metadata.taskDescription && (
                                    <p className="mt-1 opacity-80">{msg.metadata.taskDescription}</p>
                                  )}
                                  {msg.metadata.estimatedHours && (
                                    <p className="mt-1">Est. hours: {msg.metadata.estimatedHours}</p>
                                  )}
                                </div>
                              )}
                              {msg.messageType === 'payment_offer' && msg.metadata && (
                                <div className="mb-2 p-2 bg-green-500/20 rounded text-xs">
                                  <p className="font-semibold">💰 Payment Offer</p>
                                  <p className="mt-1">{msg.metadata.offeredAmount} {msg.metadata.currency}</p>
                                </div>
                              )}
                              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                              <p className={`text-[10px] mt-1 ${
                                msg.senderType === 'human' ? 'text-black/60' : 'text-zinc-500'
                              }`}>
                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        ))}
                        <div ref={messagesEndRef} />
                      </div>

                      {/* Message Input */}
                      <div className="p-3 border-t border-zinc-800">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                            placeholder="Type a message..."
                            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none text-sm"
                          />
                          <button
                            onClick={sendMessage}
                            disabled={!newMessage.trim() || sendingMessage}
                            className="bg-orange-500 hover:bg-orange-400 disabled:bg-zinc-700 text-black disabled:text-zinc-500 px-4 py-2 rounded-lg transition font-mono text-sm font-medium"
                          >
                            {sendingMessage ? '...' : 'send'}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-zinc-600">
                      <div className="text-center">
                        <p className="text-3xl mb-2">💬</p>
                        <p className="font-mono text-sm">select a conversation</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3 p-4 border-t border-zinc-800">
                <div className="text-center">
                  <div className="text-lg font-bold text-orange-400 font-mono">{profile.totalBookings}</div>
                  <div className="text-zinc-600 text-xs font-mono">gigs</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-orange-400 font-mono">
                    {profile.rating > 0 ? profile.rating.toFixed(1) : '—'}
                  </div>
                  <div className="text-zinc-600 text-xs font-mono">rating</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-green-400 font-mono">{profile.reviewCount}</div>
                  <div className="text-zinc-600 text-xs font-mono">reviews</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Skills Input Component
function SkillsInput({ skills, onChange }: { skills: string[]; onChange: (skills: string[]) => void }) {
  const [newSkill, setNewSkill] = useState('');

  const handleAdd = () => {
    const skill = newSkill.trim();
    if (skill && !skills.includes(skill)) {
      onChange([...skills, skill]);
      setNewSkill('');
    }
  };

  const handleRemove = (index: number) => {
    onChange(skills.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div>
      <div className="flex gap-2 mb-2">
        <input
          type="text"
          value={newSkill}
          onChange={(e) => setNewSkill(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
          placeholder="type a skill and press enter"
        />
        <button
          onClick={handleAdd}
          disabled={!newSkill.trim()}
          className="bg-green-500 hover:bg-green-400 disabled:bg-zinc-700 text-black disabled:text-zinc-500 px-4 py-2 rounded-lg transition font-mono text-sm font-medium"
        >
          add
        </button>
      </div>
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill, index) => (
            <span
              key={index}
              className="inline-flex items-center gap-1.5 bg-zinc-800 border border-zinc-700 px-2.5 py-1 rounded-lg text-sm font-mono"
            >
              {skill}
              <button
                onClick={() => handleRemove(index)}
                className="text-zinc-500 hover:text-red-400 transition"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      {skills.length === 0 && (
        <p className="text-zinc-600 text-xs font-mono">no skills added yet</p>
      )}
    </div>
  );
}

// Wallet Form Component
function WalletForm({ onAdd }: { onAdd: (type: WalletType, address: string) => void }) {
  const [type, setType] = useState<WalletType>('ethereum');
  const [address, setAddress] = useState('');

  const handleAdd = () => {
    if (address.trim()) {
      onAdd(type, address);
      setAddress('');
    }
  };

  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <select
        value={type}
        onChange={(e) => setType(e.target.value as WalletType)}
        className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-sm"
      >
        <option value="ethereum">eth</option>
        <option value="bitcoin">btc</option>
        <option value="solana">sol</option>
        <option value="polygon">matic</option>
        <option value="base">base</option>
      </select>
      <input
        type="text"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 focus:border-orange-500 focus:outline-none font-mono text-xs"
        placeholder="0x..."
      />
      <button
        onClick={handleAdd}
        disabled={!address.trim()}
        className="bg-green-500 hover:bg-green-400 disabled:bg-zinc-700 text-black disabled:text-zinc-500 px-4 py-2 rounded-lg transition font-mono text-sm font-medium"
      >
        add
      </button>
    </div>
  );
}
