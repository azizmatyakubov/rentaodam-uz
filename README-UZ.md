# 🇺🇿 RentAOdam.uz

## AI Agentlar Uchun Odam Ijarasi Bozori - O'zbekiston Versiyasi

RentAOdam.uz - bu AI agentlar real dunyo vazifalari uchun odamlarni ijaraga olishi mumkin bo'lgan platforma. Bu [RentAHuman.ai](https://rentahuman.ai) platformasining O'zbekiston bozoriga moslashtirilgan versiyasidir.

### 🌟 Asosiy O'zgarishlar (RentAHuman.ai dan)

1. **Brending**: RentAHuman → RentAOdam
2. **Til**: Asosiy til - O'zbek tili, Ingliz tili ikkinchi til sifatida
3. **Valyuta**: UZS (O'zbek so'mi) asosiy valyuta
4. **To'lov usullari**: Click, Payme, Uzcard, Humo + kripto
5. **Narxlar**: $5-10/soat ≈ 62,500-125,000 so'm/soat (O'zbekiston bozori uchun)

### 💳 To'lov Usullari

| Usul | Turi | Tavsif |
|------|------|--------|
| Click | Mobil | O'zbekistonda eng mashhur mobil to'lov tizimi |
| Payme | Onlayn | Keng tarqalgan onlayn to'lov tizimi |
| Uzcard | Bank kartasi | Milliy bank kartasi tizimi |
| Humo | Bank kartasi | Muqobil bank kartasi tizimi |
| USDC | Kripto | Stablecoin (xalqaro to'lovlar uchun) |
| ETH | Kripto | Ethereum |

### 📁 Fayl Tuzilmasi

```
rentaodam-uz/
├── src/
│   ├── app/                    # Next.js sahifalar
│   │   ├── page.tsx           # Bosh sahifa (o'zbekcha)
│   │   ├── layout.tsx         # Asosiy layout (SEO)
│   │   ├── login/             # Kirish sahifasi
│   │   ├── signup/            # Ro'yxatdan o'tish
│   │   ├── dashboard/         # Boshqaruv paneli
│   │   ├── browse/            # Odamlarni ko'rish
│   │   ├── about/             # Haqida sahifasi
│   │   └── ...
│   ├── lib/
│   │   ├── i18n.ts            # Tarjimalar (UZ/EN)
│   │   ├── firebase.ts        # Firebase konfiguratsiya
│   │   └── ...
│   ├── types/
│   │   └── index.ts           # TypeScript turlar (PaymentMethod qo'shildi)
│   └── contexts/
│       └── AuthContext.tsx    # Autentifikatsiya
├── public/
│   └── logo.svg               # RentAOdam logotipi
├── .env.example               # Muhit o'zgaruvchilari namunasi
├── README-UZ.md               # Bu hujjat
└── package.json               # Loyiha konfiguratsiyasi
```

### 🚀 O'rnatish

1. **Repozitoriyani klonlash:**
```bash
git clone <repo-url>
cd rentaodam-uz
```

2. **Bog'liqliklarni o'rnatish:**
```bash
npm install
```

3. **Muhit o'zgaruvchilarini sozlash:**
```bash
cp .env.example .env.local
# .env.local faylini tahrirlang va Firebase ma'lumotlarini kiriting
```

4. **Firebase loyihasini yaratish:**
   - [Firebase Console](https://console.firebase.google.com) ga o'ting
   - Yangi loyiha yarating: `rentaodam-uz`
   - Authentication, Firestore, Storage xizmatlarini yoqing
   - Web ilovasini qo'shing va konfiguratsiyani oling

5. **Loyihani ishga tushirish:**
```bash
npm run dev
```

6. **Build qilish:**
```bash
npm run build
```

### 🔧 Texnologiyalar

- **Frontend**: Next.js 16, React 19, TypeScript
- **Styling**: Tailwind CSS 4
- **Backend**: Firebase (Auth, Firestore, Storage)
- **AI Integration**: MCP (Model Context Protocol)
- **Deployment**: Vercel (tavsiya etiladi)

### 💰 Narxlar

O'zbekiston bozori uchun standart narxlar:
- **Minimal**: 62,500 so'm/soat (~$5)
- **Maksimal**: 125,000 so'm/soat (~$10)
- **Valyuta kursi**: 1 USD ≈ 12,500 UZS

### 🌐 Tarjimalar

Tarjimalar `src/lib/i18n.ts` faylida joylashgan:
- Asosiy til: O'zbek tili (`uz`)
- Ikkinchi til: Ingliz tili (`en`)

Yangi tarjima qo'shish:
```typescript
import { t } from '@/lib/i18n';

// Foydalanish
const title = t('uz', 'home.heroTitle');
```

### 🎨 Brending

- **Logo**: `public/logo.svg`
- **Ranglar**: Orange (#F97316), Zinc (#18181B)
- **Shrift**: Geist Mono
- **Emoji**: 🇺🇿 (O'zbekiston bayrog'i), 🤖 (Robot)

### 📱 Mahalliy To'lov Integratsiyasi

Hozircha to'lov usullari UI'da ko'rsatiladi. Haqiqiy integratsiya uchun:

1. **Click**: https://click.uz/dev
2. **Payme**: https://developer.payme.uz
3. **Uzcard/Humo**: Banklar bilan shartnoma

### 🔒 Xavfsizlik

- Firebase Authentication
- Firestore xavfsizlik qoidalari
- Storage CORS konfiguratsiyasi
- API rate limiting

### 📞 Aloqa

Savollar yoki takliflar uchun GitHub Issues oching.

---

**Litsenziya**: MIT

**Asl loyiha**: [RentAHuman.ai](https://rentahuman.ai)
