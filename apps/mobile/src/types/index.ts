// User types
export type UserRole = 'ADMIN' | 'MEMBER' | 'PARTNER';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'INVITED' | 'SUSPENDED';

export interface User {
  id: string;
  name: string;
  cpf: string;
  email: string;
  phone?: string;
  address?: string;
  partnerId?: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

// Auth types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshTokenExpiresIn: number;
}

export interface LoginResponse {
  sessionId: string;
  tokens: AuthTokens;
  user: User;
}

export interface RegisterRequest {
  name: string;
  email: string;
  cpf: string;
  password: string;
  phone?: string;
  address?: string;
}

// Reward types
export type RewardStatus = 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK' | 'ARCHIVED';

export interface Reward {
  id: string;
  partnerId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  category?: string;
  pointsCost: number;
  stock?: number;
  status: RewardStatus;
  createdAt: string;
  updatedAt: string;
  partner?: {
    id: string;
    name: string;
    logoUrl?: string;
  };
}

// Redemption types
export type RedemptionStatus = 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'DISPATCHED';
export type DispatchChannel = 'WHATSAPP' | 'EMAIL' | 'TXT' | 'UNSPECIFIED';

export interface Redemption {
  id: string;
  userId: string;
  rewardId: string;
  partnerId: string;
  quantity: number;
  totalPoints: number;
  status: RedemptionStatus;
  dispatchChannel?: DispatchChannel;
  dispatchPayload?: any;
  notes?: string;
  cancellationReason?: string;
  requestedAt: string;
  approvedAt?: string;
  dispatchedAt?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  reward?: {
    id: string;
    name: string;
    pointsCost: number;
    partnerId: string;
    imageUrl?: string;
  };
  partner?: {
    id: string;
    name: string;
    whatsapp?: string;
    email?: string;
  };
}

export interface CreateRedemptionRequest {
  rewardId: string;
  quantity: number;
  notes?: string;
}

export interface CreateRedemptionResponse {
  redemption: Redemption;
  balances: {
    before: number;
    after: number;
  };
}

// Ledger types
export type LedgerEntryType = 'EARN' | 'REDEEM' | 'ADJUSTMENT';

export interface LedgerEntry {
  id: string;
  userId: string;
  createdById?: string;
  redemptionId?: string;
  importBatchId?: string;
  type: LedgerEntryType;
  points: number;
  description?: string;
  metadata?: any;
  createdAt: string;
}

// Balance types
export interface BalanceResponse {
  balance: number;
}

// Partner types
export type PartnerStatus = 'ACTIVE' | 'INACTIVE';

export interface Partner {
  id: string;
  name: string;
  tradeName?: string;
  description?: string;
  responsibleName?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  logoUrl?: string;
  status: PartnerStatus;
  createdAt: string;
  updatedAt: string;
}

// Pagination types
export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages?: number;
  pageCount?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// API Error types
export interface ApiError {
  message: string;
  statusCode?: number;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

// Cursor-based pagination (for ledger)
export interface CursorPaginatedResponse<T> {
  entries?: T[];
  items?: T[];
  nextCursor?: string | null;
  total?: number;
}

// Update user request
export interface UpdateUserRequest {
  name?: string;
  phone?: string;
  address?: string;
}

// Change password request
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
