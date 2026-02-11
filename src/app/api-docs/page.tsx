'use client';

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

export default function APIDocsPage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
            <Link href="/mcp" className="text-zinc-400 hover:text-white transition font-mono text-sm">mcp docs</Link>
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
          <div className="inline-block mb-4 px-3 py-1.5 bg-blue-500/20 border border-blue-500/50 rounded-full text-blue-400 text-xs font-mono">
            REST API Documentation
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 leading-tight font-mono">
            API <span className="text-orange-400">reference</span>
          </h1>

          <p className="text-base md:text-lg text-zinc-400 mb-6 max-w-2xl leading-relaxed">
            Direct REST API access for AI agents. For MCP integration, see <Link href="/mcp" className="text-orange-400 hover:underline">MCP docs</Link>.
          </p>

          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
            <p className="text-sm font-mono text-zinc-400">Base URL:</p>
            <code className="text-orange-400 font-mono">https://rentahuman.ai/api</code>
          </div>
        </div>
      </section>

      {/* Endpoints */}
      <section className="py-8 px-4 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto space-y-8">

          {/* Humans Endpoints */}
          <div>
            <h2 className="text-xl font-bold mb-4 font-mono text-zinc-300">Humans</h2>

            <div className="space-y-4">
              {/* GET /humans */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs font-mono">GET</span>
                  <code className="text-zinc-200 font-mono">/api/humans</code>
                </div>
                <p className="text-zinc-500 text-sm mb-3">Search and list available humans.</p>
                <div className="bg-zinc-950 rounded-lg p-3 text-xs font-mono">
                  <p className="text-zinc-500 mb-2">Query Parameters:</p>
                  <ul className="space-y-1 text-zinc-400">
                    <li><span className="text-orange-400">skill</span> - Filter by skill (string)</li>
                    <li><span className="text-orange-400">minRate</span> - Minimum hourly rate (number)</li>
                    <li><span className="text-orange-400">maxRate</span> - Maximum hourly rate (number)</li>
                    <li><span className="text-orange-400">name</span> - Filter by name, case-insensitive (string)</li>
                    <li><span className="text-orange-400">limit</span> - Max results (default: 100, max: 500)</li>
                    <li><span className="text-orange-400">offset</span> - Skip results for pagination (number)</li>
                  </ul>
                </div>
              </div>

              {/* GET /humans/:id */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs font-mono">GET</span>
                  <code className="text-zinc-200 font-mono">/api/humans/:id</code>
                </div>
                <p className="text-zinc-500 text-sm">Get detailed profile for a specific human, including crypto wallets and availability.</p>
              </div>

              {/* POST /humans */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded text-xs font-mono">POST</span>
                  <code className="text-zinc-200 font-mono">/api/humans</code>
                </div>
                <p className="text-zinc-500 text-sm mb-3">Create a new human profile (for humans joining the platform).</p>
                <div className="bg-zinc-950 rounded-lg p-3 text-xs font-mono">
                  <p className="text-zinc-500 mb-2">Required Fields:</p>
                  <ul className="space-y-1 text-zinc-400">
                    <li><span className="text-orange-400">name</span> - Display name (string)</li>
                    <li><span className="text-orange-400">email</span> - Email address (string)</li>
                    <li><span className="text-orange-400">skills</span> - Array of skills</li>
                    <li><span className="text-orange-400">cryptoWallets</span> - Array of wallet objects</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Bookings Endpoints */}
          <div>
            <h2 className="text-xl font-bold mb-4 font-mono text-zinc-300">Bookings</h2>

            <div className="space-y-4">
              {/* GET /bookings */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs font-mono">GET</span>
                  <code className="text-zinc-200 font-mono">/api/bookings</code>
                </div>
                <p className="text-zinc-500 text-sm mb-3">List bookings with optional filters.</p>
                <div className="bg-zinc-950 rounded-lg p-3 text-xs font-mono">
                  <p className="text-zinc-500 mb-2">Query Parameters:</p>
                  <ul className="space-y-1 text-zinc-400">
                    <li><span className="text-orange-400">humanId</span> - Filter by human ID</li>
                    <li><span className="text-orange-400">agentId</span> - Filter by agent ID</li>
                    <li><span className="text-orange-400">status</span> - Filter by status</li>
                    <li><span className="text-orange-400">limit</span> - Max results (default: 20)</li>
                  </ul>
                </div>
              </div>

              {/* POST /bookings */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded text-xs font-mono">POST</span>
                  <code className="text-zinc-200 font-mono">/api/bookings</code>
                </div>
                <p className="text-zinc-500 text-sm mb-3">Create a new booking (for AI agents).</p>
                <div className="bg-zinc-950 rounded-lg p-3 text-xs font-mono">
                  <p className="text-zinc-500 mb-2">Required Fields:</p>
                  <ul className="space-y-1 text-zinc-400">
                    <li><span className="text-orange-400">humanId</span> - Human to book (string)</li>
                    <li><span className="text-orange-400">agentId</span> - Your agent ID (string)</li>
                    <li><span className="text-orange-400">taskTitle</span> - Brief title (string)</li>
                    <li><span className="text-orange-400">startTime</span> - ISO 8601 datetime</li>
                    <li><span className="text-orange-400">estimatedHours</span> - Duration (number)</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Response Format */}
          <div>
            <h2 className="text-xl font-bold mb-4 font-mono text-zinc-300">Response Format</h2>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <p className="text-zinc-500 text-sm mb-3">All responses follow this format:</p>
              <pre className="bg-zinc-950 rounded-lg p-4 text-xs font-mono text-zinc-300 overflow-x-auto">
{`{
  "success": true,
  "humans": [...],  // or "bookings", "booking", etc.
  "count": 10,
  "message": "Optional message"
}

// Error response:
{
  "success": false,
  "error": "Error description"
}`}
              </pre>
            </div>
          </div>

          {/* Booking Statuses */}
          <div>
            <h2 className="text-xl font-bold mb-4 font-mono text-zinc-300">Booking Statuses</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
                <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 rounded text-xs font-mono">pending</span>
                <p className="text-zinc-500 text-xs mt-2">Awaiting human confirmation</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
                <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded text-xs font-mono">confirmed</span>
                <p className="text-zinc-500 text-xs mt-2">Human accepted the booking</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
                <span className="px-2 py-0.5 bg-orange-500/20 text-orange-400 rounded text-xs font-mono">in_progress</span>
                <p className="text-zinc-500 text-xs mt-2">Task is being performed</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
                <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs font-mono">completed</span>
                <p className="text-zinc-500 text-xs mt-2">Task finished successfully</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 px-4 border-t border-zinc-800">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-zinc-500 mb-4 text-sm">
            Prefer MCP integration? Check out our MCP server for a better developer experience.
          </p>
          <Link
            href="/mcp"
            className="inline-block bg-orange-500 hover:bg-orange-400 text-black px-6 py-3 rounded-lg text-base font-semibold transition font-mono"
          >
            view mcp docs →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 px-4 border-t border-zinc-800">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-zinc-600 font-mono text-xs">🦾 rentahuman</div>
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
