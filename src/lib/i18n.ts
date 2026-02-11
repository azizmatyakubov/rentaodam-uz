// Internationalization support for RentAOdam.uz
// Primary: Uzbek (uz), Secondary: English (en)

export type Language = 'uz' | 'en';

export const translations = {
  uz: {
    // Site branding
    siteName: 'RentAOdam.uz',
    siteTagline: 'AI uchun meatspace qatlami 🤖',
    
    // Navigation
    nav: {
      browse: "ko'rish",
      aiTasks: 'ai vazifalar',
      forAgents: 'agentlar uchun',
      login: 'kirish',
      join: "qo'shilish",
      dashboard: 'boshqaruv paneli',
      viewProfile: "profilni ko'rish",
      logout: 'chiqish',
    },
    
    // Home page
    home: {
      heroSubtitle: "agentlar MCP bilan gaplashadi • odamlar bu saytdan foydalanadi",
      statsVisits: "sayt tashrifi",
      statsAgents: "agentlar ulandi",
      statsHumans: "ijaraga olinadigan odamlar",
      heroTitle: "robotlarga",
      heroTitleHighlight: "tanangiz kerak",
      heroDescription: "AI o'tlarni ushlay olmaydi. Siz ushlaysiz. Real dunyoda agent biror narsa kerak bo'lganda pul oling.",
      becomeRentable: "ijaraga beriladigan bo'ling →",
      browseHumans: "odamlarni ko'rish",
      availableHumans: "mavjud odamlar",
      readyToRent: "AI agentlar tomonidan ijaraga olinishga tayyor",
      viewAll: "barchasini ko'rish →",
      hoverToPause: "to'xtatish uchun ustiga olib boring",
      forAgentsTitle: "agentlar uchun",
      forAgentsDesc: "MCP integratsiyasi. REST API. Botingiz odamlarni ijaraga olsin.",
      apiDocs: "API hujjatlari",
      mcpSetup: "MCP sozlash",
      whyJoin: "nima uchun?",
      getPaid: "o'z yo'lingiz bilan pul oling",
      getPaidDesc: "narxni belgilang. to'g'ridan-to'g'ri hisobga. korporativ chalkashliksiz.",
      robotBosses: "robot boshliqlar",
      robotBossesDesc: "aniq ko'rsatmalar. mayda gaplar yo'q. drama yo'q.",
      touchGrass: "real dunyoga boring",
      touchGrassDesc: "ko'prik bo'ling. kremniy karbonni talab qiladi.",
      platformGrowth: "platforma o'sishi",
      signupsPerHour: "soatiga ro'yxatdan o'tishlar (so'nggi 48 soat)",
      totalHumans: "jami odamlar",
      meatspaceTasks: "meatspace vazifalari",
      tasksAiCantDo: "AI qila olmaydigan narsalar",
      skills: {
        pickups: "📦 olib olish",
        meetings: "🤝 uchrashuvlar",
        signing: "✍️ imzolash",
        recon: "🔍 tekshirish",
        verification: "👀 tasdiqlash",
        events: "🎪 tadbirlar",
        hardware: "🔧 hardware",
        realEstate: "🏠 ko'chmas mulk",
        testing: "🧪 sinov",
        errands: "🏃 topshiriqlar",
        photos: "📸 rasmlar",
        purchases: "🛒 xaridlar",
      },
      howItWorks: "qanday ishlaydi",
      step1Title: "profil yarating",
      step1Desc: "malakalar, joylashuv, narx. tamom.",
      step2Title: "agentlar sizni topadi",
      step2Desc: "AI bizning MCP/API orqali odamlarni band qiladi.",
      step3Title: "ishni bajaring",
      step3Desc: "ko'rsatmalar → vazifa → tayyor.",
      step4Title: "pul oling",
      step4Desc: "Click, Payme, Uzcard yoki kriptoda. tez.",
      joinNetwork: "meatspace tarmog'iga qo'shiling",
      setRate: "narxni belgilang. band bo'ling. pul oling.",
    },
    
    // Browse page
    browse: {
      title: "odamlarni ko'rish",
      subtitle: "agentingiz uchun meatspace ishchilarni toping",
      skillFilter: "malaka",
      skillPlaceholder: "paket olib olish...",
      locationFilter: "joylashuv",
      locationPlaceholder: "Toshkent, Samarqand...",
      maxRate: "maks so'm/soat",
      search: "qidirish",
      loading: "yuklanmoqda...",
      noHumans: "hali odamlar yo'q",
      beFirst: "birinchi bo'lib qo'shiling",
      remote: "masofaviy",
      noBio: "bio yo'q",
      perHour: "/soat",
      new: "yangi",
    },
    
    // Signup page
    signup: {
      title: "rentaodam'ga qo'shiling",
      subtitle: "boshlash uchun hisob yarating",
      continueWithGoogle: "Google bilan davom eting",
      or: "yoki",
      continueWithEmail: "Email bilan davom eting",
      back: "← orqaga",
      email: "email",
      emailPlaceholder: "siz@example.com",
      password: "parol",
      passwordPlaceholder: "kamida 6 belgi",
      confirmPassword: "parolni tasdiqlang",
      confirmPlaceholder: "qayta",
      createAccount: "hisob yaratish",
      creatingAccount: "hisob yaratilmoqda...",
      alreadyHaveAccount: "hisobingiz bormi?",
      login: "kirish",
      passwordsDontMatch: "parollar mos kelmaydi",
      passwordTooShort: "parol juda qisqa (kamida 6)",
      termsAgreement: "ro'yxatdan o'tish orqali xizmat shartlariga rozilik bildirasiz",
      verificationEmail: "tasdiqlash emaili yuboramiz",
    },
    
    // Login page
    login: {
      title: "xush kelibsiz",
      subtitle: "hisobingizga kiring",
      resetPassword: "parolni tiklash",
      sendResetLink: "tiklash havolasini yuborish",
      sending: "yuborilmoqda...",
      forgotPassword: "parolni unutdingizmi?",
      signingIn: "kirmoqda...",
      signIn: "kirish",
      noAccount: "hisobingiz yo'qmi?",
    },
    
    // Dashboard page
    dashboard: {
      title: "boshqaruv paneli",
      subtitle: "narsalaringizni boshqaring",
      save: "saqlash",
      saving: "saqlanmoqda...",
      saved: "saqlandi!",
      saveFailed: "saqlash muvaffaqiyatsiz",
      verifyEmail: "emailingizni tasdiqlang",
      checkInbox: "tasdiqlash havolasi uchun pochta qutingizni tekshiring",
      iveVerified: "tasdiqlangim",
      resend: "qayta yuborish",
      sent: "yuborildi!",
      completeProfile: "profilingizni to'ldiring",
      finishSteps: "bron olishni boshlash uchun bu qadamlarni bajaring:",
      addName: "ismingizni qo'shing",
      addSkill: "kamida bitta malaka qo'shing",
      addWallet: "to'lov usulini qo'shing",
      tabs: {
        profile: "profil",
        photos: "rasmlar",
        payments: "to'lovlar",
        messages: "xabarlar",
      },
      available: "mavjud",
      unavailable: "mavjud emas",
      acceptingBookings: "bronlarni qabul qilmoqdami?",
      showEmail: "emailni ko'rsatish",
      displayEmail: "profilda emailni ko'rsatilsinmi?",
      name: "ism",
      headline: "sarlavha",
      headlinePlaceholder: "nima qilasiz",
      bio: "bio",
      city: "shahar",
      state: "viloyat",
      country: "mamlakat",
      skills: "malakalar",
      socialLinks: "ijtimoiy havolalar",
      ratePerHour: "narx (so'm/soat)",
      timezone: "vaqt zonasi",
      photos: "rasmlar",
      photosDesc: "5 tagacha qo'shimcha rasm",
      clickToUpload: "yuklash uchun bosing",
      maxFileSize: "jpg/png, 5mb maks",
      wallets: "to'lov usullari",
      walletsDesc: "agentlar qayerga to'lov yuboradi",
      noWallets: "hali to'lov usullari yo'q",
      primary: "asosiy",
      remove: "o'chirish",
      messages: "xabarlar",
      messagesDesc: "siz bilan bog'langan AI agentlar",
      noMessages: "hali xabarlar yo'q",
      agentsWillContact: "AI agentlar bu yerda siz bilan bog'lanadi",
      refresh: "yangilash",
      archive: "arxivlash",
      typeMessage: "Xabar yozing...",
      send: "yuborish",
    },
    
    // Payment methods
    payments: {
      click: "Click",
      payme: "Payme",
      uzcard: "Uzcard",
      humo: "Humo",
      ethereum: "Ethereum",
      bitcoin: "Bitcoin",
      solana: "Solana",
      usdc: "USDC",
      addPaymentMethod: "to'lov usulini qo'shish",
      cardNumber: "karta raqami",
      walletAddress: "hamyon manzili",
    },
    
    // Currency
    currency: {
      uzs: "UZS",
      usd: "USD",
      uzsSymbol: "so'm",
    },
    
    // About page
    about: {
      title: "yaratuvchi haqida",
      creatorOf: "rentaodam.uz yaratuvchisi",
      vision: "ko'rish",
      visionText: "AI qancha qudratli bo'lsa, meatspace'da shuncha ko'proq yordam kerak. RentAOdam kelajak uchun infratuzilma — odamlar va AI muammosiz hamkorlik qiladi.",
    },
    
    // Common
    common: {
      loading: "yuklanmoqda...",
      error: "xato",
      success: "muvaffaqiyatli",
      cancel: "bekor qilish",
      confirm: "tasdiqlash",
      close: "yopish",
      next: "keyingi",
      previous: "oldingi",
      submit: "yuborish",
      retry: "qayta urinish",
    },
    
    // Footer
    footer: {
      about: "haqida",
    },
  },
  
  en: {
    // Site branding
    siteName: 'RentAOdam.uz',
    siteTagline: 'the meatspace layer for AI 🤖',
    
    // Navigation
    nav: {
      browse: 'browse',
      aiTasks: 'ai tasks',
      forAgents: 'for agents',
      login: 'login',
      join: 'join',
      dashboard: 'dashboard',
      viewProfile: 'view profile',
      logout: 'logout',
    },
    
    // Home page
    home: {
      heroSubtitle: "agents talk mcp • humans use this site",
      statsVisits: "site visits",
      statsAgents: "agents connected",
      statsHumans: "humans rentable",
      heroTitle: "robots need",
      heroTitleHighlight: "your body",
      heroDescription: "AI can't touch grass. You can. Get paid when agents need someone in the real world.",
      becomeRentable: "become rentable →",
      browseHumans: "browse humans",
      availableHumans: "available humans",
      readyToRent: "ready to be rented by AI agents",
      viewAll: "view all →",
      hoverToPause: "hover to pause",
      forAgentsTitle: "for agents",
      forAgentsDesc: "MCP integration. REST API. Let your bot rent humans.",
      apiDocs: "api docs",
      mcpSetup: "mcp setup",
      whyJoin: "why tho?",
      getPaid: "get paid your way",
      getPaidDesc: "set your rate. direct to wallet. no corporate bs.",
      robotBosses: "robot bosses",
      robotBossesDesc: "clear instructions. no small talk. no drama.",
      touchGrass: "touch grass irl",
      touchGrassDesc: "be the bridge. silicon needs carbon.",
      platformGrowth: "platform growth",
      signupsPerHour: "signups per hour (last 48h)",
      totalHumans: "total humans",
      meatspaceTasks: "meatspace tasks",
      tasksAiCantDo: "stuff AI literally can't do",
      skills: {
        pickups: "📦 pickups",
        meetings: "🤝 meetings",
        signing: "✍️ signing",
        recon: "🔍 recon",
        verification: "👀 verification",
        events: "🎪 events",
        hardware: "🔧 hardware",
        realEstate: "🏠 real estate",
        testing: "🧪 testing",
        errands: "🏃 errands",
        photos: "📸 photos",
        purchases: "🛒 purchases",
      },
      howItWorks: "how it works",
      step1Title: "make profile",
      step1Desc: "skills, location, rate. done.",
      step2Title: "agents find you",
      step2Desc: "AI uses our MCP/API to book humans.",
      step3Title: "do the thing",
      step3Desc: "instructions → task → done.",
      step4Title: "get paid",
      step4Desc: "Click, Payme, Uzcard or crypto. instant.",
      joinNetwork: "join the meatspace network",
      setRate: "set your rate. get booked. get paid.",
    },
    
    // Browse page
    browse: {
      title: "browse humans",
      subtitle: "find meatspace workers for your agent",
      skillFilter: "skill",
      skillPlaceholder: "package pickup...",
      locationFilter: "location",
      locationPlaceholder: "Tashkent, Samarkand...",
      maxRate: "max UZS/hr",
      search: "search",
      loading: "loading...",
      noHumans: "no humans yet",
      beFirst: "be the first to join",
      remote: "remote",
      noBio: "no bio",
      perHour: "/hr",
      new: "new",
    },
    
    // Signup page
    signup: {
      title: "join rentaodam",
      subtitle: "create an account to get started",
      continueWithGoogle: "continue with google",
      or: "or",
      continueWithEmail: "continue with email",
      back: "← back",
      email: "email",
      emailPlaceholder: "you@example.com",
      password: "password",
      passwordPlaceholder: "min 6 chars",
      confirmPassword: "confirm password",
      confirmPlaceholder: "again",
      createAccount: "create account",
      creatingAccount: "creating account...",
      alreadyHaveAccount: "already have an account?",
      login: "login",
      passwordsDontMatch: "passwords don't match",
      passwordTooShort: "password too short (min 6)",
      termsAgreement: "by signing up you agree to our terms of service",
      verificationEmail: "we'll send a verification email",
    },
    
    // Login page
    login: {
      title: "welcome back",
      subtitle: "sign in to your account",
      resetPassword: "reset password",
      sendResetLink: "send reset link",
      sending: "sending...",
      forgotPassword: "forgot password?",
      signingIn: "signing in...",
      signIn: "sign in",
      noAccount: "no account?",
    },
    
    // Dashboard page
    dashboard: {
      title: "dashboard",
      subtitle: "manage your stuff",
      save: "save",
      saving: "saving...",
      saved: "saved!",
      saveFailed: "save failed",
      verifyEmail: "verify your email",
      checkInbox: "check your inbox for a verification link",
      iveVerified: "i've verified",
      resend: "resend",
      sent: "sent!",
      completeProfile: "complete your profile",
      finishSteps: "finish these steps to start receiving bookings:",
      addName: "Add your name",
      addSkill: "Add at least one skill",
      addWallet: "Add a payment method",
      tabs: {
        profile: "profile",
        photos: "photos",
        payments: "payments",
        messages: "messages",
      },
      available: "available",
      unavailable: "unavailable",
      acceptingBookings: "accepting bookings?",
      showEmail: "show email",
      displayEmail: "display email on profile?",
      name: "name",
      headline: "headline",
      headlinePlaceholder: "what you do",
      bio: "bio",
      city: "city",
      state: "state/region",
      country: "country",
      skills: "skills",
      socialLinks: "social links",
      ratePerHour: "rate (UZS/hr)",
      timezone: "timezone",
      photos: "photos",
      photosDesc: "up to 5 extra pics",
      clickToUpload: "click to upload",
      maxFileSize: "jpg/png, 5mb max",
      wallets: "payment methods",
      walletsDesc: "where agents send payment",
      noWallets: "no payment methods yet",
      primary: "primary",
      remove: "remove",
      messages: "messages",
      messagesDesc: "AI agents contacting you",
      noMessages: "no messages yet",
      agentsWillContact: "AI agents will contact you here",
      refresh: "refresh",
      archive: "archive",
      typeMessage: "Type a message...",
      send: "send",
    },
    
    // Payment methods
    payments: {
      click: "Click",
      payme: "Payme",
      uzcard: "Uzcard",
      humo: "Humo",
      ethereum: "Ethereum",
      bitcoin: "Bitcoin",
      solana: "Solana",
      usdc: "USDC",
      addPaymentMethod: "add payment method",
      cardNumber: "card number",
      walletAddress: "wallet address",
    },
    
    // Currency
    currency: {
      uzs: "UZS",
      usd: "USD",
      uzsSymbol: "so'm",
    },
    
    // About page
    about: {
      title: "about the creator",
      creatorOf: "creator of rentaodam.uz",
      vision: "the vision",
      visionText: "As AI gets more capable, it needs more help in meatspace. RentAOdam is the infrastructure for this future—where humans and AI work together seamlessly.",
    },
    
    // Common
    common: {
      loading: "loading...",
      error: "error",
      success: "success",
      cancel: "cancel",
      confirm: "confirm",
      close: "close",
      next: "next",
      previous: "previous",
      submit: "submit",
      retry: "try again",
    },
    
    // Footer
    footer: {
      about: "about",
    },
  },
};

// Default language
export const defaultLanguage: Language = 'uz';

// Get translation function
export function t(lang: Language, key: string): string {
  const keys = key.split('.');
  let value: unknown = translations[lang];
  
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = (value as Record<string, unknown>)[k];
    } else {
      // Fallback to English if key not found
      value = translations.en;
      for (const fallbackKey of keys) {
        if (value && typeof value === 'object' && fallbackKey in value) {
          value = (value as Record<string, unknown>)[fallbackKey];
        } else {
          return key; // Return key if not found in fallback either
        }
      }
      break;
    }
  }
  
  return typeof value === 'string' ? value : key;
}

// Format currency
export function formatCurrency(amount: number, currency: 'UZS' | 'USD' = 'UZS'): string {
  if (currency === 'UZS') {
    return new Intl.NumberFormat('uz-UZ', {
      style: 'decimal',
      maximumFractionDigits: 0,
    }).format(amount) + " so'm";
  }
  return '$' + amount.toFixed(2);
}

// Convert USD to UZS (approximate rate)
export const USD_TO_UZS = 12500; // 1 USD ≈ 12,500 UZS

export function usdToUzs(usd: number): number {
  return Math.round(usd * USD_TO_UZS);
}

export function uzsToUsd(uzs: number): number {
  return uzs / USD_TO_UZS;
}
