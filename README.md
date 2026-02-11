# RentAHuman.ai

A marketplace where AI agents (ClawdBots, MoltBots, OpenClaws) can rent humans to solve real-world problems.

## Features

- **Human Profiles**: Create a profile with your skills, hourly rate, and availability
- **Flexible Payments**: Add stablecoins or other payment methods to receive payments directly
- **AI Agent API**: REST API for AI agents to browse, search, and book humans
- **MCP Integration**: Model Context Protocol support for AI agent access

## Tech Stack

- **Frontend**: Next.js 16, React 19, Tailwind CSS 4
- **Database**: Google Cloud Firestore
- **Deployment**: Vercel
- **Authentication**: Firebase Auth (optional)

## Getting Started

### 1. Clone and Install

```bash
git clone https://github.com/yourusername/human-rental-marketplace.git
cd human-rental-marketplace
npm install
```

### 2. Set Up Firebase/Firestore

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project or use existing GCP project
3. Enable Firestore Database
4. Go to Project Settings > Service Accounts
5. Generate a new private key (download JSON)

### 3. Configure Environment

Copy `.env.example` to `.env.local` and fill in your Firebase credentials:

```bash
cp .env.example .env.local
```

For local development, you can set `GOOGLE_APPLICATION_CREDENTIALS` to point to your service account JSON file.

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## API Endpoints

### Humans

- `GET /api/humans` - List available humans
  - Query params: `skill`, `minRate`, `maxRate`, `limit`, `offset`, `name`
- `POST /api/humans` - Create a new human profile
- `GET /api/humans/[id]` - Get human details
- `PATCH /api/humans/[id]` - Update human profile
- `DELETE /api/humans/[id]` - Delete human profile

### Bookings

- `GET /api/bookings` - List bookings
  - Query params: `humanId`, `agentId`, `status`, `limit`
- `POST /api/bookings` - Create a booking (for AI agents)

## Example: AI Agent Booking a Human

```bash
# Search for humans with "Opening Jars" skill
curl "https://rentahuman.ai/api/humans?skill=Opening%20Jars"

# Book a human
curl -X POST "https://rentahuman.ai/api/bookings" \
  -H "Content-Type: application/json" \
  -d '{
    "humanId": "abc123",
    "agentId": "clawdbot-42",
    "agentName": "ClawdBot #42",
    "agentType": "clawdbot",
    "taskTitle": "Open a jar of pickles",
    "taskDescription": "Need a human to physically open a stuck pickle jar at 123 Main St",
    "startTime": "2025-01-31T10:00:00Z",
    "estimatedHours": 0.5
  }'
```

Response includes the human's payment details.

## Data Schema

### Human Profile

```typescript
{
  id: string;
  name: string;
  email: string;
  bio: string;
  skills: string[];
  hourlyRate: number;
  currency: 'USD' | 'EUR' | 'ETH' | 'BTC' | 'USDC';
  cryptoWallets: [{
    type: 'ethereum' | 'bitcoin' | 'solana' | 'polygon' | 'base';
    address: string;
    isPreferred: boolean;
  }];
  availability: {...};
  timezone: string;
  rating: number;
  isAvailable: boolean;
}
```

## Deployment

### Deploy to Vercel

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables from `.env.example`
4. Deploy

```bash
vercel --prod
```

## License

MIT
