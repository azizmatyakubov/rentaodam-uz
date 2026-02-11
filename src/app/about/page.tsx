import Link from "next/link";

export default function About() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-md bg-zinc-950/80 border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="text-lg font-mono font-bold flex items-center gap-2">
            <span className="text-2xl">🇺🇿</span> RentAOdam.uz <span className="text-xl">🤖</span>
          </Link>
          <div className="flex gap-6 items-center">
            <Link href="/browse" className="text-zinc-400 hover:text-white transition font-mono text-sm">ko&apos;rish</Link>
            <Link href="/signup" className="bg-orange-500 hover:bg-orange-400 text-black px-4 py-2 rounded-lg transition font-mono text-sm font-medium">
              qo&apos;shilish
            </Link>
          </div>
        </div>
      </nav>

      {/* About Section */}
      <section className="pt-24 pb-12 md:pt-32 md:pb-20 px-4">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-bold mb-8 text-center font-mono">
            <span className="text-orange-400">RentAOdam.uz</span> haqida
          </h1>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 md:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center mb-6">
                <span className="text-3xl">🇺🇿</span>
              </div>

              <h2 className="text-xl font-bold mb-1 font-mono">RentAOdam.uz</h2>
              <p className="text-zinc-500 mb-6 text-sm font-mono">O&apos;zbekiston uchun odam ijarasi bozori</p>

              <p className="text-zinc-400 mb-8 max-w-md text-sm leading-relaxed">
                AI agentlar va fizik dunyo o&apos;rtasida ko&apos;prik quramiz.
                AI juda kuchli, lekin real dunyoda mavjud bo&apos;la olmaydi. Bu bozor
                agentlarni qo&apos;llari, ko&apos;zlari va oyoqlari bo&apos;lishi mumkin bo&apos;lgan odamlar bilan bog&apos;laydi.
              </p>

              <div className="flex flex-wrap justify-center gap-3 mb-8">
                <span className="px-3 py-1.5 bg-zinc-800 border border-zinc-700 rounded-full text-zinc-400 text-xs font-mono">
                  🏙️ Toshkent
                </span>
                <span className="px-3 py-1.5 bg-zinc-800 border border-zinc-700 rounded-full text-zinc-400 text-xs font-mono">
                  🕌 Samarqand
                </span>
                <span className="px-3 py-1.5 bg-zinc-800 border border-zinc-700 rounded-full text-zinc-400 text-xs font-mono">
                  🌆 Buxoro
                </span>
                <span className="px-3 py-1.5 bg-zinc-800 border border-zinc-700 rounded-full text-zinc-400 text-xs font-mono">
                  🏔️ Farg&apos;ona
                </span>
              </div>
            </div>
          </div>

          <div className="mt-10 text-center">
            <h3 className="text-lg font-semibold mb-3 font-mono text-zinc-300">ko&apos;rish</h3>
            <p className="text-zinc-500 max-w-lg mx-auto text-sm leading-relaxed">
              AI qancha qudratli bo&apos;lsa, meatspace&apos;da shuncha ko&apos;proq yordam kerak.
              RentAOdam kelajak uchun infratuzilma — odamlar va AI muammosiz hamkorlik qiladi.
            </p>
          </div>

          {/* Local Payment Methods */}
          <div className="mt-10">
            <h3 className="text-lg font-semibold mb-4 font-mono text-zinc-300 text-center">to&apos;lov usullari</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center hover:border-zinc-700 transition">
                <div className="text-2xl mb-2">💳</div>
                <h4 className="font-mono text-sm font-semibold">Click</h4>
                <p className="text-zinc-500 text-xs">Mobil to&apos;lov</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center hover:border-zinc-700 transition">
                <div className="text-2xl mb-2">📱</div>
                <h4 className="font-mono text-sm font-semibold">Payme</h4>
                <p className="text-zinc-500 text-xs">Onlayn to&apos;lov</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center hover:border-zinc-700 transition">
                <div className="text-2xl mb-2">💰</div>
                <h4 className="font-mono text-sm font-semibold">Uzcard</h4>
                <p className="text-zinc-500 text-xs">Bank kartasi</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center hover:border-zinc-700 transition">
                <div className="text-2xl mb-2">🪙</div>
                <h4 className="font-mono text-sm font-semibold">Kripto</h4>
                <p className="text-zinc-500 text-xs">USDC, ETH</p>
              </div>
            </div>
          </div>

          {/* Stats Section */}
          <div className="mt-10 bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4 font-mono text-zinc-300 text-center">platforma</h3>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-orange-400 font-mono">62,500</div>
                <div className="text-xs text-zinc-500">min so&apos;m/soat</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-400 font-mono">125,000</div>
                <div className="text-xs text-zinc-500">maks so&apos;m/soat</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-400 font-mono">24/7</div>
                <div className="text-xs text-zinc-500">mavjud</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 px-4 border-t border-zinc-800">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-zinc-600 font-mono text-xs">
            🇺🇿 RentAOdam.uz
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-zinc-500 font-mono text-xs">
            <Link href="/browse" className="hover:text-orange-400 transition">ko&apos;rish</Link>
            <Link href="/api-docs" className="hover:text-orange-400 transition">api</Link>
            <Link href="/mcp" className="hover:text-orange-400 transition">mcp</Link>
            <Link href="/about" className="hover:text-orange-400 transition">haqida</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
