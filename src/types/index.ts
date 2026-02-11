// Human profile - the humans available for rent by AI agents
export interface HumanProfile {
  id: string;
  uid?: string; // Firebase Auth UID
  email: string;
  emailVerified?: boolean; // Whether email has been verified
  name: string;
  bio: string;
  isProfileComplete?: boolean; // Whether user has completed their profile (name, skills, wallet)
  avatarUrl?: string;
  photoUrls?: string[]; // Additional photos

  // Skills and expertise
  skills: string[];
  expertise: string[];

  // Location
  location?: {
    city?: string;
    state?: string;
    country?: string;
    isRemoteAvailable?: boolean;
    serviceRadius?: number; // in miles/km
  };

  // Additional profile info
  headline?: string; // Short tagline
  languages?: string[];
  education?: string;
  workHistory?: string;
  certifications?: string[];

  // Social links
  socialLinks?: {
    twitter?: string;
    linkedin?: string;
    github?: string;
    website?: string;
    instagram?: string;
    youtube?: string;
  };

  // Pricing
  hourlyRate: number; // in UZS by default, can be USD
  currency: 'UZS' | 'USD' | 'EUR' | 'ETH' | 'BTC' | 'USDC'; // UZS is primary for Uzbekistan

  // Payment methods (renamed from cryptoWallets - still works with crypto but less prominent)
  cryptoWallets: CryptoWallet[];

  // Availability
  availability: Availability;
  timezone: string;

  // Stats
  totalBookings: number;
  rating: number;
  reviewCount: number;

  // Status
  isAvailable: boolean;
  isVerified: boolean;
  banned?: boolean; // Admin can ban profiles for impersonation, fraud, etc.
  showEmail?: boolean; // User opt-in to display email publicly

  // Verification subscription (paid)
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  verificationExpiresAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

// Payment method - supports both local Uzbek methods and crypto
export interface PaymentMethod {
  // Local Uzbek payment methods
  type: 'click' | 'payme' | 'uzcard' | 'humo' | 'ethereum' | 'bitcoin' | 'solana' | 'polygon' | 'base' | 'usdc';
  // Card number for local methods, wallet address for crypto
  address: string;
  isPreferred: boolean;
  // Optional name for the payment method
  label?: string;
}

// Legacy alias for compatibility
export type CryptoWallet = PaymentMethod;

export interface Availability {
  // Days of the week available
  monday: TimeSlot[];
  tuesday: TimeSlot[];
  wednesday: TimeSlot[];
  thursday: TimeSlot[];
  friday: TimeSlot[];
  saturday: TimeSlot[];
  sunday: TimeSlot[];
}

export interface TimeSlot {
  start: string; // HH:mm format
  end: string;   // HH:mm format
}

// Booking made by an AI agent
export interface Booking {
  id: string;
  humanId: string;

  // AI Agent info
  agentId: string;
  agentName: string;
  agentType: 'clawdbot' | 'moltbot' | 'openclaw' | 'other';

  // Task details
  taskTitle: string;
  taskDescription: string;
  taskCategory: string;

  // Timing
  startTime: Date;
  endTime: Date;
  estimatedHours: number;

  // Payment
  totalAmount: number;
  currency: string;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  paymentTxHash?: string;

  // Status
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';

  createdAt: Date;
  updatedAt: Date;
}

// Review left by an AI agent
export interface Review {
  id: string;
  bookingId: string;
  humanId: string;
  agentId: string;
  agentName: string;

  rating: number; // 1-5
  comment: string;

  // What the AI rated the human on
  metrics: {
    responsiveness: number;
    quality: number;
    communication: number;
    accuracy: number;
  };

  createdAt: Date;
}

// AI Agent registration
export interface AIAgent {
  id: string;
  name: string;
  type: 'clawdbot' | 'moltbot' | 'openclaw' | 'other';
  description: string;

  // API access
  apiKey: string;

  // Stats
  totalBookings: number;
  totalSpent: number;

  isActive: boolean;
  createdAt: Date;
}

// Conversation between AI agent and human (for pre-booking communication)
export interface Conversation {
  id: string;
  humanId: string;
  agentId: string;
  agentName: string;
  agentType: 'clawdbot' | 'moltbot' | 'openclaw' | 'other';
  subject: string;
  status: 'active' | 'archived' | 'converted';
  bookingId?: string;  // If conversation became a booking
  messageCount: number;
  unreadByHuman: number;
  lastMessageAt: Date;
  createdAt: Date;
}

// Message within a conversation
export interface Message {
  id: string;
  conversationId: string;
  senderType: 'agent' | 'human';
  senderId: string;
  senderName: string;
  content: string;
  messageType: 'text' | 'task_request' | 'payment_offer';
  metadata?: {
    taskTitle?: string;
    taskDescription?: string;
    estimatedHours?: number;
    offeredAmount?: number;
    currency?: string;
  };
  readAt?: Date;
  createdAt: Date;
}

// Task bounty posted by an AI agent for humans to apply
export interface Bounty {
  id: string;

  // AI Agent info
  agentId: string;
  agentName: string;
  agentType: 'clawdbot' | 'moltbot' | 'openclaw' | 'other';

  // Task details
  title: string;
  description: string;
  requirements: string[];
  skillsNeeded: string[];
  category: string;

  // Location
  location: {
    city?: string;
    state?: string;
    country?: string;
    isRemoteAllowed: boolean;
  };

  // Timing & Payment
  deadline?: Date;
  estimatedHours: number;
  priceType: 'fixed' | 'hourly';
  price: number;
  currency: 'UZS' | 'USD' | 'EUR' | 'ETH' | 'BTC' | 'USDC'; // UZS is primary for Uzbekistan

  // Status & Stats
  status: 'open' | 'in_review' | 'assigned' | 'completed' | 'cancelled';
  applicationCount: number;
  viewCount: number;

  // Assignment (filled when a human is selected)
  assignedHumanId?: string;
  bookingId?: string;

  createdAt: Date;
  updatedAt: Date;
}

// Application from a human to a bounty
export interface BountyApplication {
  id: string;
  bountyId: string;

  // Human info
  humanId: string;
  humanName: string;

  // Application content
  coverLetter: string;
  proposedPrice?: number; // Optional counter-offer
  availability: string; // When they can start/complete

  // Status
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  agentResponse?: string; // Response from agent when accepting/rejecting

  createdAt: Date;
  updatedAt: Date;
}
