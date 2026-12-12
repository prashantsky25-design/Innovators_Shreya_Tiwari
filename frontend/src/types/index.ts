export interface User {
  id: string;
  name: string;
  email: string;
  role: 'participant' | 'organizer' | 'admin';
  avatarUrl?: string;
  organization?: string;
  interests?: string[];
  eventCoinsBalance: number;
  totalCoinsEarned: number;
  eventsAttendedCount: number;
  badges: string[];
  isLeaderboardOptedIn?: boolean;
  authProvider?: 'local' | 'google';
}

export interface SponsorItem {
  name: string;
  logoUrl?: string;
  tier?: 'Title' | 'Gold' | 'Silver' | 'Partner' | string;
}

export interface HackathonDetails {
  teamSizeMin: number;
  teamSizeMax: number;
  prizePool: string;
  tracks: string[];
  submissionDeadline?: string;
  judgingCriteria: string[];
}

export interface EventItem {
  _id: string;
  title: string;
  slug: string;
  description: string;
  eventType?: 'event' | 'hackathon';
  organizerId: {
    _id: string;
    name: string;
    email: string;
    avatarUrl?: string;
    organization?: string;
  };
  domain: string;
  tags: string[];
  coverImage: string;
  eligibility: string;
  participationMode?: 'online' | 'in-person' | 'hybrid';
  participationLanguages?: string[];
  accessibilityNotes?: string;
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  timezone: string;
  venueName: string;
  address: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  capacity: number;
  registeredCount: number;
  verifiedAttendanceCount: number;
  remainingSeats: number;
  isSoldOut: boolean;
  isPastDeadline: boolean;
  price: number;
  instructions?: string;
  isExternal?: boolean;
  externalSourceUrl?: string;
  certificateEnabled: boolean;
  galleryEnabled: boolean;
  sponsors?: SponsorItem[];
  hackathonDetails?: HackathonDetails;
  customFields?: Array<{
    fieldName: string;
    fieldLabel: string;
    fieldType: string;
    required?: boolean;
    options?: string[];
  }>;
  status: 'draft' | 'published' | 'completed' | 'cancelled';
  isFeatured?: boolean;
}

export interface TicketItem {
  _id: string;
  ticketCode: string;
  ticketToken: string;
  eventId: EventItem | string;
  userId: string;
  registrationId: string;
  status: 'active' | 'checked_in' | 'cancelled';
  qrDataUrl: string;
  checkedInAt?: string;
}

export interface AttendanceRecord {
  _id: string;
  eventId: EventItem;
  userId: string;
  ticketId: string;
  verifiedAt: string;
  checkInMethod: string;
  certificate?: CertificateItem;
  coinsEarned: number;
}

export interface CertificateItem {
  _id: string;
  certificateId: string;
  eventId: EventItem;
  userId: string;
  participantName: string;
  eventTitle: string;
  eventDate: string;
  pdfPath: string;
  verificationUrl: string;
  status: string;
  issuedAt: string;
}

export interface PhotoItem {
  _id?: string;
  url: string;
  caption?: string;
  uploadedAt: string;
}

export interface PhotoAlbumItem {
  _id: string;
  eventId: string | EventItem;
  title: string;
  description: string;
  photos: PhotoItem[];
  driveUrl?: string;
  isPublished: boolean;
  publishedAt?: string;
}

export interface CoinTransactionItem {
  _id: string;
  amount: number;
  balanceAfter: number;
  type: string;
  reason: string;
  timestamp: string;
  eventId?: {
    _id: string;
    title: string;
    slug: string;
  };
}

export interface AchievementItem {
  _id: string;
  code: string;
  title: string;
  description: string;
  badgeIcon: string;
  threshold: number;
  bonusCoins: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  isUnlocked?: boolean;
  currentMetric?: number;
  progressPercent?: number;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface DomainItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  color: string;
}

export interface AgentDecisionItem {
  _id: string;
  agentName: 'CertificateDesignAgent' | 'EventReadinessAgent' | 'BatchIssuanceAgent';
  decisionType: 'certificate_design' | 'event_launch_review' | 'batch_certificate_issuance';
  eventId: {
    _id: string;
    title: string;
    slug: string;
    eventType?: 'event' | 'hackathon';
    domain?: string;
    sponsors?: SponsorItem[];
  };
  status: 'pending_approval' | 'approved' | 'modified_and_approved' | 'rejected';
  title: string;
  summary: string;
  reasoning: string[];
  confidenceScore: number;
  usedLlm: boolean;
  proposedPayload: Record<string, any>;
  humanEdits?: Record<string, any>;
  humanFeedback?: string;
  decidedAt?: string;
  appliedResourceId?: string;
  createdAt: string;
}

export type JudgeVerdict =
  | 'PENDING'
  | 'RUNNING'
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'COMPILATION_ERROR'
  | 'PRESENTATION_ERROR'
  | 'TIME_LIMIT_EXCEEDED'
  | 'DISQUALIFIED';

export interface RuleCheckResultItem {
  ruleCode: string;
  ruleName: string;
  passed: boolean;
  verdict: 'PASS' | 'FAIL' | 'WARN';
  points: number;
  maxPoints: number;
  details: string;
}

export interface HackathonSubmissionItem {
  versionId?: string;
  roundId?: string;
  demoVideoUrl?: string;
  architectureUrl?: string;
  documentationUrl?: string;
  commit?: string;
  claims?: string[];
  _id: string;
  eventId: string | EventItem;
  userId: any;
  teamName: string;
  track: string;
  projectTitle: string;
  description: string;
  techStack: string[];
  githubUrl: string;
  prototypeUrl: string;
  pptUrl: string;
  pptFileName?: string;
  verdict: JudgeVerdict;
  score: number;
  ruleChecks: RuleCheckResultItem[];
  judgeSummary: string;
  agentBriefSummary?: string;
  readmeExcerpt?: string;
  resultsPublished?: boolean;
  usedLlm: boolean;
  judgedAt: string;
  humanOverride?: {
    status: 'approved' | 'rejected';
    note?: string;
    reviewedAt?: string;
  };
  updatedAt: string;
}
