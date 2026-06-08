export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'user' | 'admin';
}

export type ItemType = 'lost' | 'found';

export interface Item {
  id: string;
  title: string;
  description: string;
  category: string;
  brand?: string;
  primaryColor: string;
  type: ItemType;
  locationName: string;
  latitude: number;
  longitude: number;
  dateReported: string; // ISO string
  images: string[];
  userId: string;
  status: 'searching' | 'match_found' | 'resolved';
}

export interface Match {
  id: string;
  lostItemId: string;
  foundItemId: string;
  score: number; // confidence score (0.0 to 1.0)
  details: {
    categoryMatch: boolean;
    colorScore: number;
    textScore: number;
    locationScore: number;
    distanceKm: number;
    reasoning?: string;
  };
  status: 'pending' | 'reviewed' | 'rejected' | 'claimed';
  createdAt: string;
}

export interface Claim {
  id: string;
  matchId: string;
  claimantId: string;
  securityAnswer: string;
  proofImageUrl?: string;
  status: 'pending' | 'verified' | 'rejected';
  createdAt: string;
  updatedAt?: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'match' | 'claim_update' | 'security' | 'info';
  isRead: boolean;
  createdAt: string;
  referenceId?: string; // ID of match, claim etc.
}

export interface SystemAnalytics {
  totalLostCount: number;
  totalFoundCount: number;
  matchSuccessRate: number; // percent
  averageRecoveryTimeDays: number;
  monthlyTrends: {
    month: string;
    lost: number;
    found: number;
    recovered: number;
  }[];
  categoryDistribution: {
    category: string;
    count: number;
  }[];
}
