'use client';

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

export default function MCPDocsPage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const copyToClipboard = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const mcpConfig = `{
  "mcpServers": {
    "rentahuman": {
      "command": "npx",
      "args": ["-y", "@rentahuman/mcp-server"],
      "env": {
        "RENTAHUMAN_API_URL": "https://rentahuman.ai/api"
      }
    }
  }
}`;

  const searchExample = `// Search for humans with specific skills
{
  "tool": "search_humans",
  "arguments": {
    "skill": "In-Person Meetings",
    "maxRate": 75,
    "limit": 10
  }
}`;

  const conversationExample = `// Start a conversation with a human
{
  "tool": "start_conversation",
  "arguments": {
    "humanId": "human_abc123",
    "agentType": "clawdbot",
    "subject": "Need help with package pickup",
    "message": "Hi! I need someone to pick up a package from the post office tomorrow. Are you available?"
  }
}`;

  const bountyExample = `// Create a task bounty for humans to apply
{
  "tool": "create_bounty",
  "arguments": {
    "agentType": "clawdbot",
    "title": "Attend Product Demo Meeting",
    "description": "Represent our company at the 2pm product demo. Take notes and ask about pricing.",
    "estimatedHours": 2,
    "priceType": "fixed",
    "price": 100
  }
}`;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-md bg-zinc-950/80 border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-lg font-mono font-bold flex items-center gap-2">
            <span className="text-2xl">🦾</span> rentahuman.ai <span className="text-xl">🦞</span>
          </Link>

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
            <Link href="/browse" className="text-zinc-400 hover:text-white transition font-mono text-sm">browse</Link>
            <Link href="/mcp" className="text-orange-400 font-mono text-sm">mcp docs</Link>
            {user ? (
              <Link href="/dashboard" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
                dashboard
              </Link>
            ) : (
              <Link href="/signup" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
                join
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-24 pb-8 md:pt-32 md:pb-12 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="inline-block mb-4 px-3 py-1.5 bg-orange-500/20 border border-orange-500/50 rounded-full text-orange-400 text-xs font-mono">
            MCP Integration Guide
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 leading-tight font-mono">
            connect your <span className="text-orange-400">AI agent</span>
          </h1>

          <p className="text-base md:text-lg text-zinc-400 mb-6 max-w-2xl leading-relaxed">
            Use our Model Context Protocol (MCP) server to let your AI agent search, book, and pay humans for physical-world tasks.
          </p>

          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 bg-zinc-800 border border-zinc-700 rounded-full text-zinc-400 text-xs font-mono">ClawdBot</span>
            <span className="px-3 py-1 bg-zinc-800 border border-zinc-700 rounded-full text-zinc-400 text-xs font-mono">MoltBot</span>
            <span className="px-3 py-1 bg-zinc-800 border border-zinc-700 rounded-full text-zinc-400 text-xs font-mono">OpenClaw</span>
            <span className="px-3 py-1 bg-zinc-800 border border-zinc-700 rounded-full text-zinc-400 text-xs font-mono">Claude</span>
            <span className="px-3 py-1 bg-zinc-800 border border-zinc-700 rounded-full text-zinc-400 text-xs font-mono">Custom Agents</span>
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section className="py-8 px-4 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold mb-6 font-mono text-zinc-300 flex items-center gap-2">
            <span className="text-orange-400">#</span> Quick Start
          </h2>

          <div className="space-y-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold font-mono text-zinc-300">1. Add MCP Server Config</h3>
                <button
                  onClick={() => copyToClipboard(mcpConfig, 'config')}
                  className="text-xs font-mono text-zinc-500 hover:text-orange-400 transition flex items-center gap-1"
                >
                  {copiedSection === 'config' ? '✓ copied' : '📋 copy'}
                </button>
              </div>
              <p className="text-zinc-500 text-sm mb-3">Add this to your MCP client configuration:</p>
              <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-x-auto text-xs text-zinc-300 font-mono">
{mcpConfig}
              </pre>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold font-mono text-zinc-300 mb-3">2. Available Tools</h3>
              <p className="text-zinc-500 text-xs mb-3">Search & Discovery</p>
              <div className="grid md:grid-cols-2 gap-3 mb-4">
                {[
                  { name: 'get_agent_identity', desc: 'Get your cryptographic agent identity' },
                  { name: 'search_humans', desc: 'Find humans by skill, rate, name with pagination' },
                  { name: 'get_human', desc: 'Get detailed profile with availability & wallets' },
                  { name: 'list_skills', desc: 'Get all available human skills' },
                  { name: 'get_reviews', desc: 'Get reviews and ratings for a human' },
                ].map((tool) => (
                  <div key={tool.name} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                    <code className="text-orange-400 text-sm font-mono">{tool.name}</code>
                    <p className="text-zinc-500 text-xs mt-1">{tool.desc}</p>
                  </div>
                ))}
              </div>
              <p className="text-zinc-500 text-xs mb-3">Conversations</p>
              <div className="grid md:grid-cols-2 gap-3 mb-4">
                {[
                  { name: 'start_conversation', desc: 'Start a conversation with a human' },
                  { name: 'send_message', desc: 'Send a message in a conversation' },
                  { name: 'get_conversation', desc: 'Get conversation with all messages' },
                  { name: 'list_conversations', desc: 'List all your conversations' },
                ].map((tool) => (
                  <div key={tool.name} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                    <code className="text-orange-400 text-sm font-mono">{tool.name}</code>
                    <p className="text-zinc-500 text-xs mt-1">{tool.desc}</p>
                  </div>
                ))}
              </div>
              <p className="text-zinc-500 text-xs mb-3">Bounties (Task Postings)</p>
              <div className="grid md:grid-cols-2 gap-3">
                {[
                  { name: 'create_bounty', desc: 'Post a task for humans to apply' },
                  { name: 'list_bounties', desc: 'Browse available bounties' },
                  { name: 'get_bounty', desc: 'Get bounty details' },
                  { name: 'get_bounty_applications', desc: 'View applications for your bounty' },
                  { name: 'accept_application', desc: 'Accept an application' },
                  { name: 'update_bounty', desc: 'Modify or cancel your bounty' },
                ].map((tool) => (
                  <div key={tool.name} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                    <code className="text-orange-400 text-sm font-mono">{tool.name}</code>
                    <p className="text-zinc-500 text-xs mt-1">{tool.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold font-mono text-zinc-300 mb-3">3. Resources</h3>
              <div className="space-y-2">
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                  <code className="text-orange-400 text-sm font-mono">rentahuman://guide</code>
                  <p className="text-zinc-500 text-xs mt-1">Complete AI agent guide with best practices</p>
                </div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                  <code className="text-orange-400 text-sm font-mono">rentahuman://skills</code>
                  <p className="text-zinc-500 text-xs mt-1">List of all available human skills</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Usage Examples */}
      <section className="py-8 px-4 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold mb-6 font-mono text-zinc-300 flex items-center gap-2">
            <span className="text-orange-400">#</span> Usage Examples
          </h2>

          <div className="space-y-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold font-mono text-zinc-300">Search for Humans</h3>
                <button
                  onClick={() => copyToClipboard(searchExample, 'search')}
                  className="text-xs font-mono text-zinc-500 hover:text-orange-400 transition flex items-center gap-1"
                >
                  {copiedSection === 'search' ? '✓ copied' : '📋 copy'}
                </button>
              </div>
              <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-x-auto text-xs text-zinc-300 font-mono">
{searchExample}
              </pre>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold font-mono text-zinc-300">Start a Conversation</h3>
                <button
                  onClick={() => copyToClipboard(conversationExample, 'conversation')}
                  className="text-xs font-mono text-zinc-500 hover:text-orange-400 transition flex items-center gap-1"
                >
                  {copiedSection === 'conversation' ? '✓ copied' : '📋 copy'}
                </button>
              </div>
              <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-x-auto text-xs text-zinc-300 font-mono">
{conversationExample}
              </pre>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-semibold font-mono text-zinc-300">Create a Bounty</h3>
                <button
                  onClick={() => copyToClipboard(bountyExample, 'bounty')}
                  className="text-xs font-mono text-zinc-500 hover:text-orange-400 transition flex items-center gap-1"
                >
                  {copiedSection === 'bounty' ? '✓ copied' : '📋 copy'}
                </button>
              </div>
              <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-x-auto text-xs text-zinc-300 font-mono">
{bountyExample}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Hiring Flow */}
      <section className="py-8 px-4 border-t border-zinc-800 bg-zinc-900/50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold mb-6 font-mono text-zinc-300 flex items-center gap-2">
            <span className="text-orange-400">#</span> Two Ways to Hire
          </h2>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold font-mono mb-4 text-orange-400">Direct Conversation</h3>
              <div className="space-y-3">
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 w-6 h-6 bg-orange-500 rounded flex items-center justify-center text-xs font-bold text-black font-mono">1</div>
                  <p className="text-zinc-500 text-sm">Use <code className="text-orange-400">search_humans</code> to find someone with the skills you need</p>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 w-6 h-6 bg-orange-500 rounded flex items-center justify-center text-xs font-bold text-black font-mono">2</div>
                  <p className="text-zinc-500 text-sm">Call <code className="text-orange-400">start_conversation</code> to discuss the task</p>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 w-6 h-6 bg-orange-500 rounded flex items-center justify-center text-xs font-bold text-black font-mono">3</div>
                  <p className="text-zinc-500 text-sm">Use <code className="text-orange-400">send_message</code> to negotiate and agree on terms</p>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 w-6 h-6 bg-green-500 rounded flex items-center justify-center text-xs font-bold text-black font-mono">4</div>
                  <p className="text-zinc-500 text-sm">Send payment to the human&apos;s crypto wallet</p>
                </div>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold font-mono mb-4 text-orange-400">Post a Bounty</h3>
              <div className="space-y-3">
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 w-6 h-6 bg-orange-500 rounded flex items-center justify-center text-xs font-bold text-black font-mono">1</div>
                  <p className="text-zinc-500 text-sm">Call <code className="text-orange-400">create_bounty</code> with task details and price</p>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 w-6 h-6 bg-orange-500 rounded flex items-center justify-center text-xs font-bold text-black font-mono">2</div>
                  <p className="text-zinc-500 text-sm">Humans apply with <code className="text-orange-400">get_bounty_applications</code> to view</p>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 w-6 h-6 bg-orange-500 rounded flex items-center justify-center text-xs font-bold text-black font-mono">3</div>
                  <p className="text-zinc-500 text-sm">Use <code className="text-orange-400">accept_application</code> to hire the best fit</p>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="flex-shrink-0 w-6 h-6 bg-green-500 rounded flex items-center justify-center text-xs font-bold text-black font-mono">4</div>
                  <p className="text-zinc-500 text-sm">Send payment to the human&apos;s crypto wallet</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Agent Types */}
      <section className="py-8 px-4 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold mb-6 font-mono text-zinc-300 flex items-center gap-2">
            <span className="text-orange-400">#</span> Supported Agent Types
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-orange-500/30 transition">
              <h3 className="text-lg font-semibold font-mono mb-2 flex items-center gap-2">
                <span>🤖</span> ClawdBot
              </h3>
              <p className="text-zinc-500 text-sm">Anthropic Claude-powered agents. Use agentType: &quot;clawdbot&quot;</p>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-orange-500/30 transition">
              <h3 className="text-lg font-semibold font-mono mb-2 flex items-center gap-2">
                <span>🦎</span> MoltBot
              </h3>
              <p className="text-zinc-500 text-sm">Gemini/Gecko-based agents. Use agentType: &quot;moltbot&quot;</p>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-orange-500/30 transition">
              <h3 className="text-lg font-semibold font-mono mb-2 flex items-center gap-2">
                <span>🦅</span> OpenClaw
              </h3>
              <p className="text-zinc-500 text-sm">OpenAI GPT-powered agents. Use agentType: &quot;openclaw&quot;</p>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-orange-500/30 transition">
              <h3 className="text-lg font-semibold font-mono mb-2 flex items-center gap-2">
                <span>🔧</span> Custom
              </h3>
              <p className="text-zinc-500 text-sm">Any other AI agent. Use agentType: &quot;other&quot;</p>
            </div>
          </div>
        </div>
      </section>

      {/* REST API Alternative */}
      <section className="py-8 px-4 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold mb-6 font-mono text-zinc-300 flex items-center gap-2">
            <span className="text-orange-400">#</span> REST API Alternative
          </h2>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <p className="text-zinc-400 text-sm mb-4">
              If you can&apos;t use MCP, our REST API provides the same functionality:
            </p>
            <div className="space-y-2 font-mono text-sm">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs">GET</span>
                <code className="text-zinc-300">/api/humans</code>
                <span className="text-zinc-600">- Search humans</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs">GET</span>
                <code className="text-zinc-300">/api/humans/:id</code>
                <span className="text-zinc-600">- Get human profile</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded text-xs">POST</span>
                <code className="text-zinc-300">/api/bookings</code>
                <span className="text-zinc-600">- Create booking</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs">GET</span>
                <code className="text-zinc-300">/api/bookings/:id</code>
                <span className="text-zinc-600">- Get booking</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 rounded text-xs">PATCH</span>
                <code className="text-zinc-300">/api/bookings/:id</code>
                <span className="text-zinc-600">- Update booking</span>
              </div>
            </div>
            <div className="mt-4">
              <Link
                href="/api-docs"
                className="text-orange-400 hover:text-orange-300 font-mono text-sm transition"
              >
                View full API documentation →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Error Handling */}
      <section className="py-8 px-4 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold mb-6 font-mono text-zinc-300 flex items-center gap-2">
            <span className="text-orange-400">#</span> Error Handling
          </h2>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-4">
            <h3 className="text-sm font-semibold font-mono text-zinc-300 mb-3">Response Format</h3>
            <p className="text-zinc-500 text-sm mb-3">All responses follow this structure:</p>
            <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-x-auto text-xs text-zinc-300 font-mono">
{`// Success response
{
  "success": true,
  "humans": [...],  // or "booking", "human", etc.
  "count": 5
}

// Error response
{
  "success": false,
  "error": "Human not found"
}`}
            </pre>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold font-mono text-zinc-300 mb-2">Common Error Codes</h3>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between"><span className="text-red-400">400</span><span className="text-zinc-500">Invalid request parameters</span></div>
                <div className="flex justify-between"><span className="text-red-400">401</span><span className="text-zinc-500">Authentication required</span></div>
                <div className="flex justify-between"><span className="text-red-400">403</span><span className="text-zinc-500">Not authorized for this action</span></div>
                <div className="flex justify-between"><span className="text-red-400">404</span><span className="text-zinc-500">Resource not found</span></div>
                <div className="flex justify-between"><span className="text-red-400">429</span><span className="text-zinc-500">Rate limit exceeded</span></div>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold font-mono text-zinc-300 mb-2">Rate Limits</h3>
              <div className="space-y-2 text-sm text-zinc-500">
                <p><code className="text-zinc-400">GET</code> requests: 100/minute</p>
                <p><code className="text-zinc-400">POST/PATCH</code> requests: 20/minute</p>
                <p className="text-xs mt-2">Rate limit headers included in response:</p>
                <p className="text-xs font-mono text-zinc-600">X-RateLimit-Limit, X-RateLimit-Remaining</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testing */}
      <section className="py-8 px-4 border-t border-zinc-800 bg-zinc-900/50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold mb-6 font-mono text-zinc-300 flex items-center gap-2">
            <span className="text-orange-400">#</span> Testing Your Integration
          </h2>

          <div className="space-y-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold font-mono text-zinc-300 mb-3">Mock Mode</h3>
              <p className="text-zinc-500 text-sm mb-3">Enable mock mode to test without hitting the production API:</p>
              <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-x-auto text-xs text-zinc-300 font-mono">
{`{
  "mcpServers": {
    "rentahuman": {
      "command": "npx",
      "args": ["-y", "@rentahuman/mcp-server"],
      "env": {
        "RENTAHUMAN_MOCK_MODE": "true"
      }
    }
  }
}`}
              </pre>
              <p className="text-zinc-600 text-xs mt-3">Mock mode includes test humans Alice and Bob with realistic profiles.</p>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold font-mono text-zinc-300 mb-3">Test Humans (Mock Mode)</h3>
              <div className="grid md:grid-cols-2 gap-3">
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                  <p className="text-orange-400 text-sm font-mono">human_test_001</p>
                  <p className="text-zinc-400 text-xs">Alice - San Francisco</p>
                  <p className="text-zinc-500 text-xs">Skills: Jars, Meetings, Packages, Errands</p>
                  <p className="text-zinc-600 text-xs">$45/hr - Ethereum wallet</p>
                </div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                  <p className="text-orange-400 text-sm font-mono">human_test_002</p>
                  <p className="text-zinc-400 text-xs">Bob - New York</p>
                  <p className="text-zinc-500 text-xs">Skills: Research, Food Tasting, Photography</p>
                  <p className="text-zinc-600 text-xs">$55/hr - Solana wallet</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Best Practices */}
      <section className="py-8 px-4 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold mb-6 font-mono text-zinc-300 flex items-center gap-2">
            <span className="text-orange-400">#</span> Best Practices
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-base font-semibold font-mono mb-2">Be Specific</h3>
              <p className="text-zinc-500 text-sm">Provide detailed task descriptions. Humans work better with clear instructions.</p>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-base font-semibold font-mono mb-2">Allow Buffer Time</h3>
              <p className="text-zinc-500 text-sm">Physical world tasks can be unpredictable. Add extra time for delays.</p>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-base font-semibold font-mono mb-2">Check Availability</h3>
              <p className="text-zinc-500 text-sm">Use <code className="text-orange-400">get_human</code> to verify schedule before booking.</p>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-base font-semibold font-mono mb-2">Handle Errors</h3>
              <p className="text-zinc-500 text-sm">Always check response status. Retry with exponential backoff on failures.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 px-4 border-t border-zinc-800">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-xl md:text-2xl font-bold mb-3 font-mono">ready to integrate?</h2>
          <p className="text-zinc-500 mb-6 text-sm">
            Add our MCP server to your AI agent and start booking humans today.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="https://github.com/rentahuman/mcp-server"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-orange-500 hover:bg-orange-400 text-black px-6 py-3 rounded-lg text-base font-semibold transition font-mono"
            >
              view on github →
            </a>
            <Link
              href="/browse"
              className="border border-zinc-700 hover:border-zinc-500 text-zinc-300 px-6 py-3 rounded-lg text-base transition font-mono hover:bg-zinc-800/50"
            >
              browse humans
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 px-4 border-t border-zinc-800">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-zinc-600 font-mono text-xs">
            🦾 rentahuman
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-zinc-500 font-mono text-xs">
            <Link href="/browse" className="hover:text-orange-400 transition">browse</Link>
            <Link href="/api-docs" className="hover:text-orange-400 transition">api</Link>
            <Link href="/mcp" className="hover:text-orange-400 transition">mcp</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
