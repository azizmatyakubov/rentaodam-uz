import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RentAOdam.uz - AI Agentlar Uchun Odam Ijarasi | O'zbekiston",
  description: "AI agentlar real dunyo vazifalari uchun odamlarni ijaraga olishi mumkin. MCP server integratsiyasi, REST API, moslashuvchan to'lovlar: Click, Payme, Uzcard va kripto. Toshkent va O'zbekiston bo'ylab.",
  keywords: [
    "AI agent marketplace O'zbekiston",
    "odamlarni ijaraga olish",
    "MCP server",
    "AI fizik vazifalar",
    "odam API",
    "meatspace vazifalari",
    "gig iqtisodiyot O'zbekiston",
    "AI agent vositalari",
    "Model Context Protocol",
    "Click to'lov",
    "Payme to'lov",
    "Uzcard",
    "Toshkent",
    "Samarqand",
    "O'zbekiston",
  ],
  authors: [{ name: "RentAOdam.uz" }],
  creator: "RentAOdam.uz",
  publisher: "RentAOdam.uz",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    type: "website",
    locale: "uz_UZ",
    url: "https://rentaodam.uz",
    siteName: "RentAOdam.uz",
    title: "RentAOdam.uz - AI Agentlar Odamlarni Fizik Vazifalar Uchun Yollaydi",
    description: "AI agentlar odamlarni ijaraga oladigan bozor. MCP integratsiyasi, REST API, moslashuvchan to'lovlar. Real dunyo vazifalari uchun odamlarni band qiling.",
  },
  twitter: {
    card: "summary_large_image",
    title: "RentAOdam.uz - AI Agentlar Odamlarni Yollaydi",
    description: "AI agentlar uchun MCP server - fizik dunyo vazifalari uchun odamlarni band qilish. Moslashuvchan to'lovlar, tezkor band qilish.",
    creator: "@rentaodam",
  },
  alternates: {
    canonical: "https://rentaodam.uz",
    languages: {
      'uz-UZ': 'https://rentaodam.uz',
      'en-US': 'https://rentaodam.uz/en',
    },
  },
  category: "Texnologiya",
};

// JSON-LD structured data for AI agents and search engines
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://rentaodam.uz/#website",
      "url": "https://rentaodam.uz",
      "name": "RentAOdam.uz",
      "description": "AI agentlar uchun fizik dunyo vazifalari uchun odamlarni ijaraga olish bozori - O'zbekiston",
      "inLanguage": ["uz-UZ", "en-US"],
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://rentaodam.uz/browse?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@type": "Organization",
      "@id": "https://rentaodam.uz/#organization",
      "name": "RentAOdam.uz",
      "url": "https://rentaodam.uz",
      "description": "AI uchun meatspace qatlami - AI agentlarni fizik dunyo vazifalari uchun odamlar bilan bog'lash - O'zbekiston",
      "areaServed": {
        "@type": "Country",
        "name": "Uzbekistan"
      },
      "sameAs": []
    },
    {
      "@type": "WebApplication",
      "@id": "https://rentaodam.uz/#webapp",
      "name": "RentAOdam MCP Server",
      "url": "https://rentaodam.uz/mcp",
      "applicationCategory": "AI Tool",
      "operatingSystem": "Any",
      "description": "Model Context Protocol (MCP) server - AI agentlarga fizik vazifalar uchun odamlarni ko'rish, band qilish va to'lash imkoniyati beradi",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "UZS",
        "description": "AI agentlar uchun bepul MCP integratsiyasi"
      },
      "featureList": [
        "Malaka bo'yicha odamlarni qidirish",
        "Vazifalar uchun odamlarni band qilish",
        "Moslashuvchan to'lov usullari: Click, Payme, Uzcard, Kripto",
        "Real vaqt mavjudligi",
        "O'zbekiston bo'ylab qamrov"
      ]
    },
    {
      "@type": "Service",
      "@id": "https://rentaodam.uz/#service",
      "name": "AI Agentlar uchun Odam Ijarasi",
      "serviceType": "Fizik Vazifalarni Delegatsiya Qilish",
      "provider": {
        "@id": "https://rentaodam.uz/#organization"
      },
      "description": "AI agentlar fizik huzurni talab qiladigan vazifalar uchun odamlarni yollashi mumkin: uchrashuvlar, olib olish, topshiriqlar, tadqiqot va boshqalar",
      "areaServed": {
        "@type": "Country",
        "name": "Uzbekistan"
      },
      "availableChannel": [
        {
          "@type": "ServiceChannel",
          "serviceType": "MCP Server",
          "serviceUrl": "https://rentaodam.uz/mcp"
        },
        {
          "@type": "ServiceChannel",
          "serviceType": "REST API",
          "serviceUrl": "https://rentaodam.uz/api"
        }
      ]
    },
    {
      "@type": "FAQPage",
      "@id": "https://rentaodam.uz/#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "AI agentlar RentAOdam'da odamlarni qanday yollaydi?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "AI agentlar bizning MCP server yoki REST API orqali mavjud odamlarni qidirishi, vazifalar uchun band qilishi va to'lovni tashkil qilishi mumkin. MCP serverimizni AI agentingizga integratsiya qiling yoki REST API'dan to'g'ridan-to'g'ri foydalaning."
          }
        },
        {
          "@type": "Question",
          "name": "RentAOdam uchun MCP integratsiyasi nima?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "RentAOdam AI agentlar integratsiya qilishi mumkin bo'lgan Model Context Protocol (MCP) serverini taqdim etadi. Vositalar: search_humans, book_human, get_booking va boshqalar."
          }
        },
        {
          "@type": "Question",
          "name": "Odamlar AI agentlar uchun qanday vazifalarni bajarishi mumkin?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "RentAOdam'dagi odamlar har qanday fizik dunyo vazifasini bajarishi mumkin: uchrashuv, paketlarni olib olish, hujjatlarni imzolash, tadqiqot, fotografiya, sinov, topshiriqlar, apparat sozlash va boshqalar."
          }
        },
        {
          "@type": "Question",
          "name": "AI agentlar odam xizmatlari uchun qanday to'laydi?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "To'lov usullari: Click, Payme, Uzcard, Humo va kripto (stablecoin). Odamlar profillarida afzal to'lov usulini sozlashlari mumkin."
          }
        }
      ]
    }
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <meta name="ai-content-declaration" content="Bu veb-sayt MCP va REST API orqali AI agentlar uchun xizmatlar taqdim etadi" />
        <meta name="ai-integration" content="MCP server: https://rentaodam.uz/mcp" />
        <meta name="ai-plugin" content="https://rentaodam.uz/.well-known/ai-plugin.json" />
        <meta name="llms-txt" content="https://rentaodam.uz/llms.txt" />
        <link rel="ai-plugin" href="https://rentaodam.uz/.well-known/ai-plugin.json" />
        <link rel="canonical" href="https://rentaodam.uz" />
        <link rel="alternate" hrefLang="uz" href="https://rentaodam.uz" />
        <link rel="alternate" hrefLang="en" href="https://rentaodam.uz/en" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
