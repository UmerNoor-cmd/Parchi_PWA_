const getApiBaseUrl = () => {
  const url = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  if (!url.startsWith('http')) {
    return `https://${url}`;
  }
  return url;
};

const API_BASE_URL = getApiBaseUrl();

// Corporate Signup Types
export interface CorporateSignupRequest {
  name: string;
  emailPrefix: string;
  contactEmail: string;
  password: string;
  contact: string;
  regNumber?: string;
  category?: string;
  subCategory?: string;
  email: string;
  logo_path: string;
  banner_path?: string;
}

export interface CorporateSignupResponse {
  status: number;
  message: string;
  data: {
    id: string;
    email: string;
    businessName: string;
    emailPrefix: string;
    contactEmail: string;
    category?: string;
    subCategory?: string;
    verificationStatus: string;
    createdAt: string;
  };
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error: string;
}

// Corporate Merchant Types
export interface CorporateMerchant {
  id: string;
  userId: string;
  email?: string;
  emailPrefix?: string | null;
  businessName: string;
  businessRegistrationNumber: string | null;
  contactEmail: string;
  contactPhone: string;
  logoPath: string | null;
  category: string | null;
  subCategory: string | null;
  verificationStatus: string | null;
  verifiedAt: string | null;
  isActive: boolean | null;
  createdAt: string | null;
  updatedAt: string | null;
  bannerUrl: string | null;
  termsAndConditions: string | null;
  redemptionFee?: number;
  /** 'standard' or 'cashier_code' (QR auto-redeem + 5-char code for the cashier). */
  redemptionMethod?: RedemptionMethod;
  restaurantListPinnedPosition?: number | null;
}

export type RedemptionMethod = 'standard' | 'cashier_code'

export interface CashierCodeEntry {
  redemptionId: string
  code: string
  createdAt: string
  isBonusApplied: boolean
  bonusDiscountApplied: number | null
  student: { parchiId: string | null; name: string; university: string | null }
  offer: { id: string; title: string; formattedDiscount: string } | null
  branch: { id: string; branchName: string }
  merchant: { id: string; businessName: string }
}

export interface CashierCodesResponse {
  items: CashierCodeEntry[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export interface CashierCodesQuery {
  code?: string
  branchId?: string
  merchantId?: string
  from?: string
  to?: string
  page?: number
  limit?: number
}

/**
 * Cashier codes issued under the Cashier Code redemption method. The backend
 * scopes results to the caller (branch, merchant or admin).
 */
export async function getCashierCodes(query: CashierCodesQuery = {}): Promise<CashierCodesResponse> {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  })
  const qs = params.toString()
  const response = await apiRequest(`/qr-redemptions/codes${qs ? `?${qs}` : ''}`, { method: 'GET' })
  return response.data
}

export interface CorporateMerchantsResponse {
  data: CorporateMerchant[];
  status: number;
  message: string;
}

// Branch Signup Types
export interface BranchSignupRequest {
  name: string;
  emailPrefix: string;
  password: string;
  address: string;
  city: string;
  contact: string;
  linkedCorporate: string;
  latitude?: string;
  longitude?: string;
  email: string;
}

export interface BranchSignupResponse {
  status: number;
  message: string;
  data: {
    id: string;
    email: string;
    branchName: string;
    address: string;
    city: string;
    contactPhone: string;
    latitude?: string;
    longitude?: string;
    linkedCorporate: string;
    createdAt: string;
  };
}

// Account Deletion Types
export interface DeletionRequest {
  identifier: string;
  reason: string;
  confirm: boolean;
}

export interface DeletionResponse {
  message: string;
  requestId: string;
}

export interface AdminDeletionRequest {
  id: string;
  identifier: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
}

export interface AdminDeletionRequestsResponse {
  data: AdminDeletionRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Submit an account deletion request
 */
export async function createDeletionRequest(
  data: DeletionRequest
): Promise<DeletionResponse> {
  return apiRequest('/account-deletion', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * Admin: Get all account deletion requests
 */
export async function getAdminDeletionRequests(
  page: number = 1,
  limit: number = 20,
  status?: string,
): Promise<AdminDeletionRequestsResponse> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status && status !== 'all') params.set('status', status);
  return apiRequest(`/account-deletion?${params.toString()}`);
}

/**
 * Admin: Approve or reject a deletion request
 */
export async function processAdminDeletionRequest(
  id: string,
  action: 'approve' | 'reject',
): Promise<{ message: string; request: AdminDeletionRequest }> {
  return apiRequest(`/account-deletion/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
  });
}

/**
 * Admin: Remove a deletion request record
 */
export async function deleteAdminDeletionRequest(id: string): Promise<{ message: string }> {
  return apiRequest(`/account-deletion/${id}`, {
    method: 'DELETE',
  });
}

// ── Landing-page conversion forms (Become a Merchant / Campus Ambassador) ───

export type ApplicationStatus = 'new' | 'contacted' | 'approved' | 'rejected';

export interface MerchantApplication {
  id: string;
  business_name: string;
  contact_name: string;
  email: string;
  phone: string;
  city: string;
  category: string;
  branch_count: string;
  website: string | null;
  message: string | null;
  status: ApplicationStatus;
  created_at: string;
}

export interface AmbassadorApplication {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  institute: string;
  year_of_study: string;
  city: string;
  instagram: string | null;
  motivation: string;
  status: ApplicationStatus;
  created_at: string;
}

export interface AdminApplicationsResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Admin: Get paginated "Become a Merchant" applications
 */
export async function getMerchantApplications(
  page: number = 1,
  limit: number = 20,
  status?: string,
): Promise<AdminApplicationsResponse<MerchantApplication>> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status && status !== 'all') params.set('status', status);
  return apiRequest(`/applications/merchants?${params.toString()}`);
}

/**
 * Admin: Update a merchant application's status
 */
export async function updateMerchantApplicationStatus(
  id: string,
  status: ApplicationStatus,
): Promise<{ message: string; application: MerchantApplication }> {
  return apiRequest(`/applications/merchants/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

/**
 * Admin: Get paginated "Become a Campus Ambassador" applications
 */
export async function getAmbassadorApplications(
  page: number = 1,
  limit: number = 20,
  status?: string,
): Promise<AdminApplicationsResponse<AmbassadorApplication>> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status && status !== 'all') params.set('status', status);
  return apiRequest(`/applications/ambassadors?${params.toString()}`);
}

/**
 * Admin: Update an ambassador application's status
 */
export async function updateAmbassadorApplicationStatus(
  id: string,
  status: ApplicationStatus,
): Promise<{ message: string; application: AmbassadorApplication }> {
  return apiRequest(`/applications/ambassadors/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export interface AppConfig {
  id: string;
  min_android_build_number: number;
  min_ios_build_number: number;
  min_android_version: string;
  min_ios_version: string;
  force_update_title: string;
  force_update_message: string;
  is_under_maintenance: boolean;
  auto_queue_offers: boolean;
  auto_queue_partners: boolean;
  home_ad_interval_seconds: number;
  created_at: string;
  updated_at: string;
}

export interface UpdateAppConfigDto {
  min_android_build_number?: number;
  min_ios_build_number?: number;
  min_android_version?: string;
  min_ios_version?: string;
  force_update_title?: string;
  force_update_message?: string;
  is_under_maintenance?: boolean;
  auto_queue_offers?: boolean;
  auto_queue_partners?: boolean;
  home_ad_interval_seconds?: number;
}

/**
 * Fetch system configuration
 */
export async function getAppConfig(): Promise<{ data: AppConfig }> {
  return apiRequest('/admin/config');
}

/**
 * Update system configuration
 */
export async function updateAppConfig(data: UpdateAppConfigDto): Promise<{ data: AppConfig }> {
  return apiRequest('/admin/config', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function apiRequest(
  endpoint: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<any> {
  const { timeoutMs = 60000, ...fetchOptions } = options;
  const token = typeof window !== 'undefined'
    ? localStorage.getItem('access_token')
    : null;

  // Create AbortController for timeout (composable with caller-provided signal)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const onCallerAbort = () => controller.abort();
  if (fetchOptions.signal) {
    if (fetchOptions.signal.aborted) {
      controller.abort();
    } else {
      fetchOptions.signal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...fetchOptions,
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        ...(fetchOptions.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...fetchOptions.headers,
      },
    });

    // 304 has an empty body — Express ETag can trigger this on repeat GETs
    if (response.status === 304) {
      const notModifiedError: ApiError = {
        statusCode: 304,
        message: 'Stale cached response — please retry',
        error: 'NotModified',
      };
      throw notModifiedError;
    }

    // Handle non-JSON responses
    let data;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const text = await response.text();
      data = text ? JSON.parse(text) : { message: 'Empty response' };
    } else {
      const text = await response.text();
      data = text ? { message: text } : { message: 'Request failed' };
    }

    if (!response.ok) {
      // If unauthorized, remove token
      if (response.status === 401 && typeof window !== 'undefined') {
        localStorage.removeItem('access_token');
      }

      // Handle different error response formats
      const errorMessage = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Request failed';

      const error: ApiError = {
        statusCode: response.status,
        message: errorMessage,
        error: data.error || 'Error',
      };

      throw error;
    }

    return data;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (fetchOptions.signal) {
      fetchOptions.signal.removeEventListener('abort', onCallerAbort);
    }

    // Handle network errors and timeouts
    if (error.name === 'AbortError') {
      const timeoutError: ApiError = {
        statusCode: 408,
        message: 'Request timeout - Please try again',
        error: 'Timeout',
      };
      throw timeoutError;
    }

    // Handle network failures (no internet, CORS, etc.)
    if (error instanceof TypeError && error.message.includes('fetch')) {
      const networkError: ApiError = {
        statusCode: 0,
        message: 'Network error - Please check your internet connection',
        error: 'NetworkError',
      };
      throw networkError;
    }

    // Re-throw API errors (already formatted)
    if (error.statusCode) {
      throw error;
    }

    // Unknown error
    const unknownError: ApiError = {
      statusCode: 0,
      message: error.message || 'An unexpected error occurred',
      error: 'UnknownError',
    };
    throw unknownError;
  }
}

/**
 * Create a new corporate account
 * Requires admin authentication
 */
export async function corporateSignup(
  data: CorporateSignupRequest
): Promise<CorporateSignupResponse> {
  return apiRequest('/auth/corporate/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * Fetch all corporate merchant accounts
 * Requires admin authentication
 * @param search Optional search query to filter by business name, email, or phone
 */
export async function getCorporateMerchants(search?: string): Promise<CorporateMerchantsResponse> {
  const queryParams = new URLSearchParams();
  if (search) {
    queryParams.append('search', search);
  }

  const endpoint = `/merchants/corporate${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
  return apiRequest(endpoint, {
    method: 'GET',
  });
}

/**
 * Fetch all active brands for the landing page (Public)
 */
export async function getPublicBrands(): Promise<{ data: Partial<CorporateMerchant>[] }> {
  return apiRequest('/merchants/public/brands', {
    method: 'GET',
  });
}

/**
 * Fetch platform-wide stats for the landing page (Public)
 */
export async function getPublicStats(): Promise<{
  data: {
    totalMerchants: number;
    totalStudents: number;
    totalRedemptions: number;
    redemptionsThisMonth: number;
  };
}> {
  return apiRequest('/merchants/public/stats', {
    method: 'GET',
  });
}

/**
 * Fetch corporate redemption report
 */
export async function getCorporateRedemptionReport(
  startDate: Date,
  endDate: Date
): Promise<any> {
  const queryParams = new URLSearchParams({
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  });

  return apiRequest(`/merchants/dashboard/reports/redemptions?${queryParams}`, {
    method: 'GET',
  });
}

/**
 * Download the same month-end digest PDF that is emailed by cron
 * (stats/analytics only — no payable). Calendar year/month.
 */
export async function downloadCorporateDigestPdf(
  year: number,
  month: number,
): Promise<{ blob: Blob; fileName: string }> {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

  const queryParams = new URLSearchParams({
    year: String(year),
    month: String(month),
  });

  const response = await fetch(
    `${API_BASE_URL}/merchants/dashboard/reports/digest-pdf?${queryParams}`,
    {
      method: 'GET',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    },
  );

  if (!response.ok) {
    const text = await response.text();
    let message = 'Failed to download digest PDF';
    try {
      const json = JSON.parse(text);
      message = Array.isArray(json.message)
        ? json.message.join(', ')
        : json.message || message;
    } catch {
      message = text || message;
    }
    throw { statusCode: response.status, message, error: 'DigestPdfError' };
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName =
    match?.[1] ||
    `Parchi_Month_End_Digest_${year}-${String(month).padStart(2, '0')}.pdf`;

  return { blob, fileName };
}

export interface Branch {
  id: string
  merchant_id: string
  name: string
  address: string
  city: string
  contact_phone: string
  is_active: boolean
}

/**
 * Fetch all corporate merchant accounts
 * Requires admin authentication
 */
export const getMerchantBranches = async (merchantId: string): Promise<Branch[]> => {
  const response = await apiRequest(`/merchants/${merchantId}/branches`, {
    method: 'GET',
  })
  return response.data || []
}

// Branch Management Types
export interface AdminBranch {
  id: string
  merchant_id: string
  user_id: string | null
  branch_name: string
  address: string
  city: string
  contact_phone: string
  latitude: number | null
  longitude: number | null
  is_active: boolean
  qr_auto_approve: boolean
  created_at: string
  email?: string | null
  merchant?: {
    business_name: string
  }
}

export interface UpdateBranchRequest {
  branchName?: string
  address?: string
  city?: string
  contactPhone?: string
  latitude?: number
  longitude?: number
  isActive?: boolean
  qrAutoApprove?: boolean
  email?: string
}

export interface UpdateMerchantRequest {
  businessName?: string
  businessRegistrationNumber?: string | null
  contactEmail?: string
  contactPhone?: string
  email?: string
  logoPath?: string | null
  category?: string | null
  subCategory?: string | null
  bannerUrl?: string | null
  termsAndConditions?: string | null
  isActive?: boolean
  verificationStatus?: 'pending' | 'approved' | 'rejected' | 'expired'
  redemptionFee?: number
  redemptionMethod?: RedemptionMethod
}

// Branch Management API Functions
// Corporate Account Endpoints (Admin Only)

/**
 * Get a single corporate account by ID
 */
export async function getCorporateMerchant(id: string): Promise<CorporateMerchant> {
  const response = await apiRequest(`/merchants/corporate/${id}`, {
    method: 'GET',
  });
  return response.data;
}

/**
 * Update a corporate account
 */
export const updateCorporateMerchant = async (merchantId: string, data: UpdateMerchantRequest): Promise<CorporateMerchant> => {
  const response = await apiRequest(`/merchants/corporate/${merchantId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
  return response.data
}

/**
 * Toggle corporate merchant status (active <-> inactive)
 */
export async function toggleCorporateMerchant(id: string): Promise<CorporateMerchant> {
  const response = await apiRequest(`/merchants/corporate/${id}/toggle`, {
    method: 'PATCH',
  });
  return response.data;
}

/**
 * Delete a corporate account
 */
export async function deleteCorporateMerchant(id: string): Promise<void> {
  await apiRequest(`/merchants/corporate/${id}`, {
    method: 'DELETE',
  });
}

// Branch Endpoints (Admin + Corporate)

export interface BranchFilter {
  corporateAccountId?: string;
  search?: string;
}

/**
 * Transform branch response from camelCase to snake_case
 */
const transformBranchResponse = (branch: any): AdminBranch => {
  return {
    id: branch.id,
    merchant_id: branch.merchantId,
    user_id: branch.userId,
    branch_name: branch.branchName,
    address: branch.address,
    city: branch.city,
    contact_phone: branch.contactPhone,
    latitude: branch.latitude,
    longitude: branch.longitude,
    is_active: branch.isActive,
    qr_auto_approve: branch.qrAutoApprove ?? false,
    created_at: branch.createdAt,
    email: branch.email,
    merchant: branch.merchantName ? {
      business_name: branch.merchantName
    } : (branch.merchant ? {
      business_name: branch.merchant.businessName || branch.merchant.business_name
    } : undefined)
  }
}

/**
 * Get branches (optionally filtered by corporateAccountId and search)
 */
export const getBranches = async (filters?: BranchFilter): Promise<AdminBranch[]> => {
  const queryParams = new URLSearchParams();
  if (filters?.corporateAccountId) {
    queryParams.append('corporateAccountId', filters.corporateAccountId);
  }
  if (filters?.search) {
    queryParams.append('search', filters.search);
  }

  const endpoint = `/merchants/branches${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

  const response = await apiRequest(endpoint, {
    method: 'GET',
  })

  const branches = response.data || []
  return branches.map(transformBranchResponse)
}

/**
 * Get branch by ID
 */
export const getBranch = async (id: string): Promise<AdminBranch> => {
  const response = await apiRequest(`/merchants/branches/${id}`, {
    method: 'GET',
  });
  return transformBranchResponse(response.data);
}

/**
 * Update branch
 */
export const updateBranch = async (branchId: string, data: UpdateBranchRequest): Promise<AdminBranch> => {
  const response = await apiRequest(`/merchants/branches/${branchId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
  return transformBranchResponse(response.data)
}

/**
 * Delete branch
 */
export const deleteBranch = async (branchId: string): Promise<void> => {
  await apiRequest(`/merchants/branches/${branchId}`, {
    method: 'DELETE',
  })
}

/**
 * Approve or reject a branch (Admin only)
 */
export const approveRejectBranch = async (branchId: string, status: 'approved' | 'rejected'): Promise<void> => {
  await apiRequest(`/merchants/branches/${branchId}/approve-reject`, {
    method: 'PUT',
    body: JSON.stringify({ action: status }),
  })
}

// Legacy/Other functions kept for compatibility if needed, but the above are the primary ones now.
// Note: getAllBranches was replaced by getBranches
// Note: approveBranch/rejectBranch were replaced by approveRejectBranch


/**
 * Create a new branch account
 * Requires admin or corporate merchant authentication
 */
export async function branchSignup(
  data: BranchSignupRequest
): Promise<BranchSignupResponse> {
  return apiRequest('/auth/branch/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}


// Admin Offers API Types
export interface Offer {
  id: string;
  merchantId: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  discountType: 'percentage' | 'fixed' | 'item' | 'deal';
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount: number | null;
  termsConditions: string | null;
  validFrom: string;
  validUntil: string;
  dailyLimit: number | null;
  totalLimit: number | null;
  currentRedemptions: number;
  status: 'active' | 'inactive' | 'expired' | 'pending_approval' | 'rejected';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  scheduleType: 'always' | 'custom' | null;
  allowedDays: number[];
  startTime: string | null;
  endTime: string | null;
  additionalItem: string | null;
  notes: string | null;
  branches: {
    branchId: string;
    branchName: string;
    isActive: boolean;
  }[];
  merchant: {
    id: string;
    businessName: string;
    logoPath: string | null;
    category: string;
  };
  featuredOrder?: number | null;
}

export interface OfferFilter {
  status?: 'active' | 'inactive' | 'pending_approval' | 'rejected' | 'expired';
  merchantId?: string;
  page?: number;
  limit?: number;
}

export interface OffersResponse {
  data: {
    items: Offer[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
  status: number;
  message: string;
}

// Admin Offers API Functions

/**
 * Get all offers with optional filtering
 */
export const getOffers = async (filters?: OfferFilter): Promise<OffersResponse> => {
  const queryParams = new URLSearchParams();
  if (filters?.status) queryParams.append('status', filters.status);
  if (filters?.merchantId) queryParams.append('merchantId', filters.merchantId);
  if (filters?.page) queryParams.append('page', filters.page.toString());
  if (filters?.limit) queryParams.append('limit', filters.limit.toString());

  const endpoint = `/admin/offers${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

  return apiRequest(endpoint, {
    method: 'GET',
  });
};

/**
 * Get a single offer by ID
 */
export const getOffer = async (id: string): Promise<Offer> => {
  const response = await apiRequest(`/admin/offers/${id}`, {
    method: 'GET',
  });
  return response.data;
};

/**
 * Approve or reject an offer
 */
export const approveRejectOffer = async (id: string, action: 'approve' | 'reject', notes?: string): Promise<void> => {
  await apiRequest(`/admin/offers/${id}/approve-reject`, {
    method: 'PUT',
    body: JSON.stringify({ action, notes }),
  });
};

/**
 * Delete an offer
 */
export const deleteAdminOffer = async (id: string): Promise<void> => {
  await apiRequest(`/admin/offers/${id}`, {
    method: 'DELETE',
  });
};

// Backward-compatible alias
export const deleteOffer = deleteAdminOffer;

export interface FeaturedOffersResponse {
  data: Offer[];
};

/**
 * Set featured offers
 */
export const setFeaturedOffers = async (offers: { offerId: string; order: number }[]): Promise<{ message: string }> => {
  return apiRequest('/offers/featured', {
    method: 'PUT',
    body: JSON.stringify({ offers }),
  });
};

// Corporate Offers API Types

export interface CreateBroadcastRequest {
  title: string;
  content: string;
  imageUrl?: string;
  linkUrl?: string;
  targetType?: 'all' | 'university' | 'founders_club';
  targetValue?: string;
}

export interface CreateOfferRequest {
  title: string;
  description?: string;
  imageUrl?: string;
  discountType: 'percentage' | 'fixed' | 'item' | 'deal';
  discountValue: number;
  minOrderValue?: number;
  maxDiscountAmount?: number;
  termsConditions?: string;
  validFrom: string;
  validUntil: string;
  dailyLimit?: number;
  totalLimit?: number;
  branchIds?: string[]; // Optional: assign to specific branches on creation
  merchantId?: string; // Required for admin creating offers for merchants
  scheduleType?: 'always' | 'custom';
  allowedDays?: number[];
  startTime?: string;
  endTime?: string;
  additionalItem?: string;
  notes?: string;
}

export interface UpdateOfferRequest {
  title?: string;
  description?: string;
  imageUrl?: string;
  discountType?: 'percentage' | 'fixed' | 'item' | 'deal';
  discountValue?: number;
  minOrderValue?: number;
  maxDiscountAmount?: number;
  termsConditions?: string;
  validFrom?: string;
  validUntil?: string;
  dailyLimit?: number;
  totalLimit?: number;
  scheduleType?: 'always' | 'custom';
  allowedDays?: number[];
  startTime?: string;
  endTime?: string;
  additionalItem?: string;
  notes?: string;
}

export interface OfferAnalytics {
  offerId: string;
  totalRedemptions: number;
  currentRedemptions: number;
  dailyRedemptions: {
    date: string;
    count: number;
  }[];
  branchBreakdown: {
    branchId: string;
    branchName: string;
    redemptions: number;
  }[];
}

/**
 * Update student status (active/inactive)
 */
export const updateStudentStatus = async (id: string, isActive: boolean, reason?: string): Promise<Student> => {
  const response = await apiRequest(`/admin/students/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ isActive, reason }),
  });
  return response.data;
};

/**
 * Permanently delete a student account (Admin only)
 */
export const deleteStudent = async (id: string): Promise<void> => {
  await apiRequest(`/admin/students/${id}`, {
    method: 'DELETE',
  });
};

// Corporate Offers API Functions

/**
 * Create a new offer
 */
export const createOffer = async (data: CreateOfferRequest): Promise<Offer> => {
  return apiRequest('/offers', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

/**
 * Get merchant's own offers
 */
export const getMerchantOffers = async (filters?: OfferFilter): Promise<OffersResponse> => {
  const queryParams = new URLSearchParams();
  if (filters?.status) queryParams.append('status', filters.status);
  if (filters?.page) queryParams.append('page', filters.page.toString());
  if (filters?.limit) queryParams.append('limit', filters.limit.toString());

  const endpoint = `/offers${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

  return apiRequest(endpoint, {
    method: 'GET',
  });
};

/**
 * Get merchant's own offer details
 */
export const getMerchantOffer = async (id: string): Promise<Offer> => {
  const response = await apiRequest(`/offers/${id}`, {
    method: 'GET',
  });
  return response.data;
};

/**
 * Update an offer
 */
export const updateOffer = async (id: string, data: UpdateOfferRequest): Promise<Offer> => {
  const response = await apiRequest(`/offers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return response.data;
};

/**
 * Toggle offer status (active <-> inactive)
 */
export const toggleOfferStatus = async (id: string): Promise<Offer> => {
  const response = await apiRequest(`/offers/${id}/toggle`, {
    method: 'PATCH',
  });
  return response.data;
};

/**
 * Delete an offer
 */
export const deleteMerchantOffer = async (id: string): Promise<void> => {
  await apiRequest(`/offers/${id}`, {
    method: 'DELETE',
  });
};

/**
 * Assign branches to an offer
 */
export const assignOfferBranches = async (id: string, branchIds: string[]): Promise<void> => {
  await apiRequest(`/offers/${id}/branches`, {
    method: 'POST',
    body: JSON.stringify({ branchIds }),
  });
};

/**
 * Remove branches from an offer
 */
export const removeOfferBranches = async (id: string, branchIds: string[]): Promise<void> => {
  await apiRequest(`/offers/${id}/branches`, {
    method: 'DELETE',
    body: JSON.stringify({ branchIds }),
  });
};

/**
 * Get offer analytics
 */
export const getOfferAnalytics = async (id: string): Promise<OfferAnalytics> => {
  const response = await apiRequest(`/offers/${id}/analytics`, {
    method: 'GET',
  });
  return response.data;
};

// ========== Student KYC API Types ==========

export interface StudentKYC {
  id: string;
  studentIdCardFrontPath: string;
  studentIdCardBackPath: string;
  selfieImagePath: string;
  submittedAt: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  isAnnualRenewal: boolean;
  createdAt: string | null;
  reviewer?: {
    id: string;
    email: string;
  } | null;
}

export interface Student {
  id: string;
  userId: string;
  parchiId: string;
  firstName: string;
  lastName: string;
  email: string;
  emailConfirmed: boolean;
  phone: string | null;
  university: string;
  graduationYear: number | null;
  isFoundersClub: boolean;
  totalSavings: number;
  totalRedemptions: number;
  verificationStatus: 'pending' | 'approved' | 'rejected' | 'expired';
  reviewNotes: string | null;
  verifiedAt: string | null;
  verifiedBy?: {
    id: string;
    email: string;
    role: string;
  } | null;
  verificationExpiresAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  cnic?: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  isActive: boolean;
  profilePicture?: string | null;
  verificationSelfiePath?: string | null;
  platform?: string | null;
  instituteId?: string | null;
  instituteName?: string | null;
  studentIdNumber?: string | null;
  kyc?: StudentKYC | null;
}

export interface StudentDetail extends Student {
  kyc: StudentKYC | null;
  gender?: string | null;
  degree?: string | null;
  yearOfStudy?: string | null;
  adminNotes?: string | null;
  leaderboardRank?: number;
  accountAgeDays?: number;
  loyaltyProgress?: {
    merchantName: string;
    merchantLogo: string | null;
    current: number;
    goal: number;
    percentage: number;
  }[];
  recentRedemptions?: {
    id: string;
    date: string;
    merchantName: string;
    branchName: string;
    offerTitle: string;
    isBonusApplied: boolean;
  }[];
}

export interface UpdateStudentAdminRequest {
  parchiId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  university?: string;
  graduationYear?: number | null;
  isFoundersClub?: boolean;
  totalSavings?: number;
  totalRedemptions?: number;
  verificationStatus?: 'pending' | 'approved' | 'rejected' | 'expired';
  verificationExpiresAt?: string | null;
  instituteId?: string | null;
  studentIdNumber?: string | null;
  dateOfBirth?: string | null;
  profilePicture?: string | null;
  verificationSelfiePath?: string | null;
  isActive?: boolean;
  gender?: string | null;
  degree?: string | null;
  yearOfStudy?: string | null;
  notes?: string | null;
}

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  data: {
    items: T[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
  status: number;
  message: string;
}

export interface ApproveRejectStudentRequest {
  action: 'approve' | 'reject';
  reviewNotes?: string;
  instituteId?: string;
  studentIdNumber?: string;
}

export interface StudentsFilter {
  status?: 'pending' | 'approved' | 'rejected' | 'expired' | 'suspended';
  page?: number;
  limit?: number;
  search?: string; // Server-side search query
  institute?: string;
  emailVerified?: boolean;
  groupBy?: 'university' | 'city';
  university?: string;
  gender?: string;
  kycStatus?: string; // Comma separated for multi-select
  minRedemptions?: number;
  maxRedemptions?: number;
  dateFrom?: string;
  dateTo?: string;
  hasRedeemed?: boolean;
  foundersClub?: boolean;
  filters?: StudentFilterClause[];
}

export interface StudentFilterClause {
  field: string;
  operator: string;
  value?: string | string[] | number | boolean;
}

export interface StudentFilterFieldMeta {
  key: string;
  label: string;
  type: 'string' | 'enum' | 'number' | 'date' | 'boolean' | 'nested';
  operators: string[];
  enumOptions?: { value: string; label: string }[];
  nested?: boolean;
}

export interface StudentExportResult {
  blob: Blob;
  truncated: boolean;
  total?: number;
}

// ========== Student KYC API Functions ==========

/**
 * Get pending approval students
 * Requires admin authentication
 */
export const getPendingStudents = async (
  page: number = 1,
  limit: number = 10,
  search?: string
): Promise<PaginatedResponse<Student>> => {
  const queryParams = new URLSearchParams();
  queryParams.append('page', page.toString());
  queryParams.append('limit', limit.toString());
  if (search?.trim()) queryParams.append('search', search.trim());

  return apiRequest(`/admin/students/pending?${queryParams.toString()}`, {
    method: 'GET',
  });
};

/**
 * Get all students with optional status filter
 * Requires admin authentication
 */
export const getAllStudents = async (
  filters?: StudentsFilter
): Promise<PaginatedResponse<Student>> => {
  const queryParams = new URLSearchParams();
  if (filters?.status) queryParams.append('status', filters.status);
  if (filters?.page) queryParams.append('page', filters.page.toString());
  if (filters?.limit) queryParams.append('limit', filters.limit.toString());
  if (filters?.search && filters.search.trim()) {
    queryParams.append('search', filters.search.trim());
  }
  if (filters?.institute && filters.institute.trim()) {
    queryParams.append('institute', filters.institute.trim());
  }
  if (filters?.emailVerified !== undefined) {
    queryParams.append('emailVerified', filters.emailVerified.toString());
  }
  if (filters?.groupBy) {
    queryParams.append('groupBy', filters.groupBy);
  }
  if (filters?.university && filters.university.trim()) {
    queryParams.append('university', filters.university.trim());
  }
  if (filters?.gender) {
    queryParams.append('gender', filters.gender);
  }
  if (filters?.kycStatus) {
    queryParams.append('kycStatus', filters.kycStatus);
  }
  if (filters?.minRedemptions !== undefined) {
    queryParams.append('minRedemptions', filters.minRedemptions.toString());
  }
  if (filters?.maxRedemptions !== undefined) {
    queryParams.append('maxRedemptions', filters.maxRedemptions.toString());
  }
  if (filters?.dateFrom) {
    queryParams.append('dateFrom', filters.dateFrom);
  }
  if (filters?.dateTo) {
    queryParams.append('dateTo', filters.dateTo);
  }
  if (filters?.hasRedeemed !== undefined) {
    queryParams.append('hasRedeemed', filters.hasRedeemed.toString());
  }
  if (filters?.foundersClub !== undefined) {
    queryParams.append('foundersClub', filters.foundersClub.toString());
  }
  if (filters?.filters && filters.filters.length > 0) {
    queryParams.append('filters', JSON.stringify(filters.filters));
  }

  const endpoint = `/admin/students${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
  return apiRequest(endpoint, {
    method: 'GET',
  });
};

/**
 * Get student filter field metadata for the filter builder
 */
export const getStudentFilterFields = async (): Promise<StudentFilterFieldMeta[]> => {
  const response = await apiRequest('/admin/students/filter-fields', {
    method: 'GET',
  });
  return response.data;
};

/**
 * Export students as CSV with the same filters as the list endpoint
 */
export const exportStudents = async (
  filters?: StudentsFilter,
): Promise<StudentExportResult> => {
  const queryParams = new URLSearchParams();
  if (filters?.search && filters.search.trim()) {
    queryParams.append('search', filters.search.trim());
  }
  if (filters?.filters && filters.filters.length > 0) {
    queryParams.append('filters', JSON.stringify(filters.filters));
  }

  const token = typeof window !== 'undefined'
    ? localStorage.getItem('access_token')
    : null;

  const response = await fetch(
    `${API_BASE_URL}/admin/students/export${queryParams.toString() ? `?${queryParams.toString()}` : ''}`,
    {
      method: 'GET',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    },
  );

  if (!response.ok) {
    const text = await response.text();
    let message = 'Export failed';
    try {
      const json = JSON.parse(text);
      message = Array.isArray(json.message) ? json.message.join(', ') : json.message || message;
    } catch {
      message = text || message;
    }
    throw { statusCode: response.status, message, error: 'ExportError' };
  }

  const blob = await response.blob();
  const truncated = response.headers.get('X-Export-Truncated') === 'true';
  const totalHeader = response.headers.get('X-Export-Total');
  const total = totalHeader ? parseInt(totalHeader, 10) : undefined;

  return { blob, truncated, total };
};

/**
 * Replace student KYC selfie (Admin)
 */
export const updateStudentSelfie = async (id: string, file: File): Promise<{ selfieImageUrl: string }> => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await apiRequest(`/admin/students/${id}/selfie`, {
    method: 'POST',
    body: formData,
    // Note: apiRequest should handle multipart/form-data by NOT setting Content-Type to application/json
  });
  return response.data;
};

export interface StudentVerificationResponse {
  parchiId: string;
  firstName: string;
  lastName: string;
  university: string;
  verificationStatus: string;
  profilePicture: string | null;
  verificationSelfie: string | null;
  merchantLogoUrl?: string | null;
  offers: {
    id: string;
    title: string;
    description: string | null;
    discountType: string;
    discountValue: number;
    maxDiscountAmount: number | null;
    additionalItem?: string | null;
    isBonus: boolean;
  }[];
  merchant?: {
    logoPath?: string | null;
  };
  lastBranchRedemptionAt?: string | null;
}

/**
 * Get student details by Parchi ID for verification
 * Requires branch authentication
 */
export const getStudentByParchiId = async (parchiId: string): Promise<StudentVerificationResponse> => {
  const response = await apiRequest(`/admin/students/by-parchi/${parchiId}`, {
    method: 'GET',
  });
  return response.data;
};

export interface CreateRedemptionRequest {
  parchiId: string;
  offerId: string;
  notes?: string;
  imageUrl?: string | null;
}

export interface RejectRedemptionAttemptRequest {
  parchiId: string;
  offerId: string;
  rejectionReason: string;
}

export interface RedemptionResponse {
  id: string;
  studentId: string;
  offerId: string;
  branchId: string;
  isBonusApplied: boolean;
  bonusDiscountApplied: number | null;
  bonusDiscountType?: string | null;
  verifiedBy: string | null;
  notes: string | null;
  createdAt: string;
  status: 'pending' | 'verified' | 'rejected';
  offer?: {
    id: string;
    title: string;
    discountType: string;
    discountValue: number;
  };
  branch?: {
    id: string;
    branchName: string;
    address: string;
  };
  student?: {
    id: string;
    parchiId: string;
    firstName: string;
    lastName: string;
  };
}

/**
 * Create a new redemption
 * Requires branch authentication
 */
export const createRedemption = async (data: CreateRedemptionRequest): Promise<RedemptionResponse> => {
  const response = await apiRequest('/admin/redemptions', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return response.data;
};

/**
 * Reject a redemption attempt
 * Requires branch authentication
 */
export const rejectRedemptionAttempt = async (data: RejectRedemptionAttemptRequest): Promise<RedemptionResponse> => {
  const response = await apiRequest('/admin/redemptions/reject-attempt', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return response.data;
};

/**
 * Get student details for review (includes KYC images)
 * Requires admin authentication
 */
export const getStudentDetailsForReview = async (id: string): Promise<StudentDetail> => {
  const response = await apiRequest(`/admin/students/${id}`, {
    method: 'GET',
  });
  return response.data;
};

/**
 * Admin: update student profile and account fields (Parchi ID cannot be changed)
 */
export const updateStudentAdmin = async (
  id: string,
  body: UpdateStudentAdminRequest,
): Promise<StudentDetail> => {
  const response = await apiRequest(`/admin/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  return response.data;
};

/**
 * Approve or reject a student KYC submission
 * Requires admin authentication
 */
export const approveRejectStudent = async (
  id: string,
  data: ApproveRejectStudentRequest
): Promise<Student> => {
  const response = await apiRequest(`/admin/students/${id}/approve-reject`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return response.data;
};

/**
 * Admin: Manually verify a student's email (bypass)
 */
export const verifyStudentEmail = async (id: string): Promise<Student> => {
  const response = await apiRequest(`/admin/students/${id}/verify-email`, {
    method: 'PUT',
  });
  return response.data;
};
export interface DailyRedemptionStats {
  todayCount: number;
  yesterdayCount: number;
  percentageChange: number;
  trend: 'up' | 'down' | 'neutral';
}

/**
 * Get daily redemption statistics for the branch
 */
export const getDailyRedemptionStats = async (): Promise<DailyRedemptionStats> => {
  const response = await apiRequest('/admin/redemptions/stats/daily', {
    method: 'GET',
  });
  return response.data;
};

export interface DailyRedemptionDetail {
  id: string;
  parchiId: string;
  offerTitle: string;
  discountDetails: string;
  createdAt: string;
  notes?: string;
  isBonusApplied?: boolean;
}

/**
 * Get daily redemption details for the branch
 */
export const getDailyRedemptionDetails = async (): Promise<DailyRedemptionDetail[]> => {
  const response = await apiRequest('/admin/redemptions/stats/daily-details', {
    method: 'GET',
  });
  return response.data;
};

export interface HourlyDataPoint {
  hour: number;
  count: number;
  label: string;
}

export interface AggregatedStats {
  uniqueStudents: number;
  bonusDealsCount: number;
  peakHour: string;
  hourlyData: HourlyDataPoint[];
}

/**
 * Get aggregated redemption stats for the branch
 */
export const getAggregatedRedemptionStats = async (): Promise<AggregatedStats> => {
  const response = await apiRequest('/admin/redemptions/stats/aggregated', {
    method: 'GET',
  });
  return response.data;
};

// ------------------------------------------------------------------
//  BRANCH ASSIGNMENTS & BONUS SETTINGS
// ------------------------------------------------------------------

export interface BranchAssignment {
  id: string; // branchId
  branchName: string;
  /** Every offer currently live at this branch. A branch can carry several at once. */
  offerIds: string[];
}

export interface LoyaltyProgram {
  id: string;
  merchantId: string;
  offerId: string | null;
  scope: 'merchant' | 'offer';
  redemptionsRequired: number;
  discountType: 'percentage' | 'fixed' | 'item';
  discountValue: number;
  maxDiscountAmount: number | null;
  additionalItem: string | null;
  isActive: boolean;
}

export const getBranchAssignments = async (): Promise<BranchAssignment[]> => {
  const response = await apiRequest('/merchants/branches/assignments', {
    method: 'GET',
  });
  return response.data;
};

/** Replaces the branch's full set of live offers with exactly `offerIds`. */
export const assignBranchOffers = async (branchId: string, offerIds: string[]) => {
  return apiRequest(`/merchants/branches/${branchId}/assign`, {
    method: 'POST',
    body: JSON.stringify({ offerIds }),
  });
};

/*
 * Branch-level "Bonus Settings" — disabled, not deleted.
 * This wrote to branch_bonus_settings, a table the redemption engine never
 * reads. The real bonus system is loyalty_programs (see
 * getMerchantLoyaltyProgram / updateMerchantLoyaltyProgram below, surfaced in
 * Admin -> Offers -> Bonus Program). Hidden from the corporate dashboard so
 * merchants stop configuring something with no effect. Left here commented
 * out rather than removed, in case the decision is to wire it up instead.

export interface BonusSettings {
  redemptionsRequired: number;
  discountType: 'percentage' | 'fixed' | 'item';
  discountValue: number;
  maxDiscountAmount: number | null;
  additionalItem: string | null;
  validityDays: number | null;
  isActive: boolean | null;
  imageUrl: string | null;
}

export const getBranchBonusSettings = async (branchId: string): Promise<BonusSettings> => {
  const response = await apiRequest(`/merchants/branches/${branchId}/bonus-settings`, {
    method: 'GET',
  });
  return response.data;
};

export const updateBranchBonusSettings = async (branchId: string, settings: BonusSettings) => {
  return apiRequest(`/merchants/branches/${branchId}/bonus-settings`, {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
};

 */

export const getMerchantLoyaltyProgram = async (merchantId: string): Promise<LoyaltyProgram[]> => {
  const response = await apiRequest(`/merchants/${merchantId}/loyalty`, {
    method: 'GET',
  });
  return response.data;
};

export const updateMerchantLoyaltyProgram = async (merchantId: string, data: Partial<LoyaltyProgram>): Promise<LoyaltyProgram> => {
  const response = await apiRequest(`/merchants/${merchantId}/loyalty`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return response.data;
};

// Dashboard API Types

export interface DashboardStats {
  totalRedemptions: number;
  uniqueStudents: number;
}

export interface DashboardAnalytics {
  time: string;
  count: number;
  [key: string]: any;
}

export interface BranchPerformance {
  branchName: string;
  redemptions: number;
  growth: string;
  [key: string]: any;
}

export interface OfferPerformance {
  id: string;
  title: string;
  status: string;
  currentRedemptions: number;
}

// Dashboard API Functions

export const getDashboardStats = async (startDate?: Date, endDate?: Date): Promise<DashboardStats> => {
  const queryParams = new URLSearchParams();
  if (startDate) queryParams.append('startDate', startDate.toISOString());
  if (endDate) queryParams.append('endDate', endDate.toISOString());

  const response = await apiRequest(`/merchants/dashboard/stats?${queryParams.toString()}`, {
    method: 'GET',
  });
  return response.data;
};

export const getDashboardAnalytics = async (startDate?: Date, endDate?: Date): Promise<DashboardAnalytics[]> => {
  const queryParams = new URLSearchParams();
  if (startDate) queryParams.append('startDate', startDate.toISOString());
  if (endDate) queryParams.append('endDate', endDate.toISOString());

  const response = await apiRequest(`/merchants/dashboard/analytics?${queryParams.toString()}`, {
    method: 'GET',
  });
  return response.data;
};

export const getBranchPerformance = async (startDate?: Date, endDate?: Date): Promise<BranchPerformance[]> => {
  const queryParams = new URLSearchParams();
  if (startDate) queryParams.append('startDate', startDate.toISOString());
  if (endDate) queryParams.append('endDate', endDate.toISOString());

  const response = await apiRequest(`/merchants/dashboard/branch-performance?${queryParams.toString()}`, {
    method: 'GET',
  });
  return response.data;
};

export const getOfferPerformance = async (startDate?: Date, endDate?: Date): Promise<OfferPerformance[]> => {
  const queryParams = new URLSearchParams();
  if (startDate) queryParams.append('startDate', startDate.toISOString());
  if (endDate) queryParams.append('endDate', endDate.toISOString());

  const response = await apiRequest(`/merchants/dashboard/offer-performance?${queryParams.toString()}`, {
    method: 'GET',
  });
  return response.data;
};

// ============================================
// AUDIT LOGS
// ============================================

// Audit Log Interfaces
export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  tableName: string | null;
  recordId: string | null;
  oldValues: any | null;
  newValues: any | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  user?: {
    email: string;
    role: string;
  };
}

export interface AuditStatistics {
  total: number;
  byAction: {
    action: string;
    count: number;
  }[];
  byTable: {
    tableName: string | null;
    count: number;
  }[];
  recentActivity: {
    id: string;
    action: string;
    tableName: string | null;
    user: {
      id: string;
      email: string;
      role: string;
    } | null;
    createdAt: string;
  }[];
}

export interface AuditLogsQuery {
  userId?: string;
  action?: string;
  category?: string;
  tableName?: string;
  recordId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  sort?: 'newest' | 'oldest';
  page?: number;
  limit?: number;
}

/**
 * Get audit logs with filters and pagination
 */
export const getAuditLogs = async (query: AuditLogsQuery = {}): Promise<PaginatedResponse<AuditLog>> => {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      params.append(key, String(value));
    }
  });

  const queryString = params.toString();
  const response = await apiRequest(`/admin/audit-logs${queryString ? `?${queryString}` : ''}`, {
    method: 'GET',
  });

  return response;
};

/**
 * Get audit statistics for a date range
 */
export const getAuditStatistics = async (startDate?: string, endDate?: string): Promise<AuditStatistics> => {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);

  const queryString = params.toString();
  const response = await apiRequest(`/admin/audit-logs/statistics${queryString ? `?${queryString}` : ''}`, {
    method: 'GET',
  });
  return response.data;
};

/**
 * Get single audit log by ID
 */
export const getAuditLogById = async (id: string): Promise<AuditLog> => {
  const response = await apiRequest(`/admin/audit-logs/${id}`, {
    method: 'GET',
  });
  return response.data;
};

// ========== Admin Dashboard Statistics ==========

export interface KycRejectionStats {
  byReason: { reason: string; count: number }[];
  byUniversity: { university: string; rejectedCount: number }[];
  mostFoundIssue: string | null;
  totalRejected: number;
}

export interface ActiveUserTracking {
  last7Days: {
    uniqueStudents: number;
    totalRedemptions: number;
    dailyBreakdown: { date: string; count: number }[];
  };
  last30Days: {
    uniqueStudents: number;
    totalRedemptions: number;
    dailyBreakdown: { date: string; count: number }[];
  };
}

export interface AdminDashboardStats {
  platformOverview: {
    totalActiveStudents: number;
    totalActiveStudentsGrowth: number;
    totalVerifiedMerchants: number;
    totalVerifiedMerchantsGrowth: number;
    totalRedemptions: number;
  };
  userManagement: {
    verificationQueue: number;
    suspendedRejected: number;
  };
  topPerformingMerchants: {
    id: string;
    businessName: string;
    redemptionCount: number;
    category: string | null;
    logoPath: string | null;
    branches: {
      id: string;
      branchName: string;
      redemptionCount: number;
    }[];
  }[];
  universityDistribution: {
    university: string;
    studentCount: number;
    percentage: number;
    redemptionCount?: number;
    engagementScore?: number;
  }[];
  leaderboardTopPerformers: number;
  foundersClubMembers: number;
  kycPerformance?: {
    medianDaysToFirstRedemption: number;
    monthlyTrend?: { month: string; days: number }[];
  };
  kycRejectionStats?: KycRejectionStats;
  activeUserTracking?: ActiveUserTracking;

  funnelStats?: {
    step: string;
    count: number;
  }[];
  /** @deprecated Use GET /admin/dashboard/signup-funnel (DB-state) instead */
  onboardingDropoff?: {
    step: string;
    count: number;
  }[];
  platformDistribution?: {
    platform: string;
    count: number;
  }[];
  dailyPlatformDistribution?: {
    date: string;
    ios: number;
    android: number;
  }[];
}


/**
 * Get admin dashboard statistics
 * Requires admin authentication
 */
export const getAdminDashboardStats = async (
  startDate?: Date,
  endDate?: Date,
  groupBy: 'institution' | 'city' = 'institution',
  options?: { signal?: AbortSignal; timeoutMs?: number },
): Promise<AdminDashboardStats> => {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate.toISOString());
  if (endDate) params.append('endDate', endDate.toISOString());
  if (groupBy) params.append('groupBy', groupBy);

  const queryString = params.toString();
  const url = `/admin/dashboard/stats${queryString ? `?${queryString}` : ''}`;

  const response = await apiRequest(url, {
    method: 'GET',
    signal: options?.signal,
    timeoutMs: options?.timeoutMs ?? 90000,
  });
  return response.data;
};

/**
 * Get KYC rejection statistics
 */
export const getKycRejectionStats = async (): Promise<KycRejectionStats> => {
  const response = await apiRequest('/admin/dashboard/kyc-stats', {
    method: 'GET',
  });
  return response.data;
};

/**
 * Get active user tracking data
 */
export const getActiveUserTracking = async (): Promise<ActiveUserTracking> => {
  const response = await apiRequest('/admin/dashboard/active-users', {
    method: 'GET',
  });
  return response.data;
};

/**
 * Get top performing merchants (isolated)
 * Requires admin authentication
 */
export const getTopPerformingMerchants = async (
  startDate?: Date,
  endDate?: Date
): Promise<AdminDashboardStats['topPerformingMerchants']> => {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate.toISOString());
  if (endDate) params.append('endDate', endDate.toISOString());

  const queryString = params.toString();
  const url = `/admin/dashboard/top-merchants${queryString ? `?${queryString}` : ''}`;

  const response = await apiRequest(url, {
    method: 'GET',
  });
  return response.data;
};

export interface TopWeeklyRedeemer {
  id: string;
  firstName: string;
  lastName: string;
  university: string;
  parchiId: string | null;
  profilePicture: string | null;
  redemptionCount: number;
}

/**
 * Get top weekly redeemers (isolated)
 * Requires admin authentication
 */
export const getTopWeeklyRedeemers = async (
  limit: number = 10,
): Promise<TopWeeklyRedeemer[]> => {
  const params = new URLSearchParams();
  if (limit) params.append('limit', String(limit));

  const queryString = params.toString();
  const url = `/admin/dashboard/top-weekly-redeemers${queryString ? `?${queryString}` : ''}`;

  const response = await apiRequest(url, {
    method: 'GET',
  });
  return response.data;
};

// ========== Redemption & Behavioral Engine ==========

export interface RedemptionVolumeDataPoint {
  date: string;
  count: number;
}

export interface RedemptionAnalytics {
  uniqueRedeemers: number;
  totalRegisteredStudents: number;
  momUniqueRedeemers: {
    thisMonth: number;
    lastMonth: number;
    changePercent: number;
  };
  activeRedeemingPercent: number;
  volumeTrends: {
    daily: RedemptionVolumeDataPoint[];
    weekly: RedemptionVolumeDataPoint[];
    monthly: RedemptionVolumeDataPoint[];
  };
  behaviorHistogram: {
    bucket: string;
    userCount: number;
  }[];
  repeatRates: {
    windowDays: number;
    repeatCount: number;
    totalRedeemers: number;
    repeatRate: number;
  }[];
  fifthBonusStats: {
    totalBonusTriggers: number;
    uniqueStudentsTriggered: number;
    usersReturnedAfterBonus: number;
    conversionRate: number;
  };
}

/**
 * Get redemption & behavioral engine analytics
 * Requires admin authentication
 */
export const getRedemptionAnalytics = async (startDate?: Date, endDate?: Date, studentId?: string | null): Promise<RedemptionAnalytics> => {
  const queryParams = new URLSearchParams();
  if (startDate) queryParams.append('startDate', startDate.toISOString());
  if (endDate) queryParams.append('endDate', endDate.toISOString());
  if (studentId) queryParams.append('studentId', studentId);

  const endpoint = `/admin/dashboard/redemption-analytics${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

  const response = await apiRequest(endpoint, {
    method: 'GET',
  });
  return response.data;
};

// ========== New Approved Signups Analytics ==========

export interface ApprovedSignupsAnalytics {
  /** Approved students verified within the selected window (all-time when no range). */
  totalApproved: number;
  /** Approved students verified in the current calendar month. */
  thisMonth: number;
  /** Approved students verified in the previous calendar month. */
  lastMonth: number;
  /** MoM change % (1 decimal). 0 when lastMonth is 0. */
  changePercent: number;
  volumeTrends: {
    daily: RedemptionVolumeDataPoint[];
    weekly: RedemptionVolumeDataPoint[];
    monthly: RedemptionVolumeDataPoint[];
    yearly: RedemptionVolumeDataPoint[];
  };
}

/**
 * Get "new signups that have been approved" volume trends (day/week/month/year).
 * Requires admin authentication.
 */
export const getApprovedSignupsAnalytics = async (
  startDate?: Date,
  endDate?: Date,
): Promise<ApprovedSignupsAnalytics> => {
  const queryParams = new URLSearchParams();
  if (startDate) queryParams.append('startDate', startDate.toISOString());
  if (endDate) queryParams.append('endDate', endDate.toISOString());

  const endpoint = `/admin/dashboard/approved-signups-analytics${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

  const response = await apiRequest(endpoint, {
    method: 'GET',
  });
  return response.data;
};

// ========== Brand Partner & Portfolio Health ==========

export interface BrandWeeklyTrend {
  weekStart: string;
  redemptionCount: number;
}

export interface BrandTrendStat {
  merchantId: string;
  businessName: string;
  logoPath: string | null;
  category: string | null;
  weeklyTrend: BrandWeeklyTrend[];
  totalLast4Weeks: number;
  trendDirection: 'up' | 'down' | 'flat';
}

export interface BrandReachStat {
  merchantId: string;
  businessName: string;
  logoPath: string | null;
  category: string | null;
  uniqueRedeemers: number;
  totalRedemptions: number;
}

export interface BrandConcentration {
  totalRedemptions: number;
  top3SharePct: number;
  top5SharePct: number;
  hhi: number;
  brands: {
    merchantId: string;
    businessName: string;
    redemptionCount: number;
    sharePct: number;
  }[];
}

export interface DryPartnerFlag {
  merchantId: string;
  businessName: string;
  logoPath: string | null;
  category: string | null;
  redemptionsLast7Days: number;
  redemptionsLast30Days: number;
  lastRedemptionAt: string | null;
  severity: 'zero' | 'low';
}

export interface BrandPortfolioHealth {
  brandTrends: BrandTrendStat[];
  brandReach: BrandReachStat[];
  concentration: BrandConcentration;
  dryPartners: DryPartnerFlag[];
}

export const getBrandPortfolioHealth = async (): Promise<BrandPortfolioHealth> => {
  const response = await apiRequest('/admin/dashboard/brand-portfolio', { method: 'GET' });
  return response.data;
};

// ========== Competitor Benchmarking ==========

export interface CompetitorBenchmarkEntry {
  id: string;
  competitorName: string;
  metricName: string;
  metricValue: number;
  recordedAt: string;
  notes: string | null;
  sourceUrl: string | null;
}

export interface CompetitorComparisonMetric {
  metricName: string;
  parchiValue: number;
  competitors: {
    name: string;
    value: number;
    delta: number;
    deltaDirection: 'ahead' | 'behind' | 'tied';
  }[];
}

export interface CompetitorBenchmarks {
  entries: CompetitorBenchmarkEntry[];
  comparison: CompetitorComparisonMetric[];
}

export const getCompetitorBenchmarks = async (): Promise<CompetitorBenchmarks> => {
  const response = await apiRequest('/admin/dashboard/competitor-benchmarks', { method: 'GET' });
  return response.data;
};

export const addCompetitorBenchmark = async (data: {
  competitorName: string;
  metricName: string;
  metricValue: number;
  recordedAt?: string;
  notes?: string;
  sourceUrl?: string;
}): Promise<{ id: string }> => {
  const response = await apiRequest('/admin/dashboard/competitor-benchmarks', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return response.data;
};

export const deleteCompetitorBenchmark = async (id: string): Promise<void> => {
  await apiRequest(`/admin/dashboard/competitor-benchmarks/${id}`, { method: 'DELETE' });
};

// ========== Featured Brands API ==========

export interface Brand {
  id: string;
  businessName: string;
  logoPath: string | null;
  category: string | null;
  featuredOrder: number | null;
}

export interface FeaturedBrand {
  brandId: string;
  order: number; // 1-6
}

export interface SetFeaturedBrandsRequest {
  brands: FeaturedBrand[];
}

/**
 * Get all brands (for students - but also useful for admin to see available brands)
 */
export const getBrands = async (): Promise<Brand[]> => {
  const response = await apiRequest('/merchants/brands', {
    method: 'GET',
  });
  return response.data;
};

/**
 * Set featured brands (top 6)
 * Requires admin authentication
 */
export const setFeaturedBrands = async (data: SetFeaturedBrandsRequest): Promise<{ message: string }> => {
  const response = await apiRequest('/merchants/brands/featured', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return response.data;
};

/**
 * Set pin position for merchant in student "All Restaurants" list
 * Requires admin authentication
 */
export const setRestaurantListPin = async (
  merchantId: string,
  position: number | null,
): Promise<{ id: string; restaurantListPinnedPosition: number | null }> => {
  const response = await apiRequest(`/merchants/corporate/${merchantId}/restaurant-list-pin`, {
    method: 'PUT',
    body: JSON.stringify({ position }),
  });
  return response.data;
};

export interface FeaturedOffersResponse {
  data: Offer[];
  status: number;
  message: string;
}

/**
 * Get featured offers
 */
export const getFeaturedOffers = async (): Promise<FeaturedOffersResponse> => {
  return apiRequest('/offers/featured', {
    method: 'GET',
  });
};

/**
 * Get all offers (Admin)
 */
export const getAllAdminOffers = async (
  status?: string,
  page: number = 1,
  limit: number = 10,
  search?: string
): Promise<PaginatedResponse<Offer>> => {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
    ...(status && { status }),
    ...(search && { search }),
  });

  const response = await apiRequest(`/admin/offers?${queryParams}`);
  return response;
};

/**
 * Review offer (Admin)
 */
export const reviewAdminOffer = async (
  id: string,
  status: 'active' | 'rejected',
  reason?: string
): Promise<ApiResponse<Offer>> => {
  return apiRequest(`/admin/offers/${id}/approve-reject`, {
    method: 'PUT',
    body: JSON.stringify({ action: status === 'active' ? 'approve' : 'reject', notes: reason }),
  });
};

// ========== Notifications API ==========

export interface BroadcastNotificationRequest {
  title: string;
  content: string;
  imageUrl?: string;
  linkUrl?: string;
  targetType?: 'all' | 'university' | 'founders_club';
  targetValue?: string;
}

/**
 * Send a broadcast notification to all users
 * Requires admin authentication
 */
export const sendBroadcastNotification = async (data: BroadcastNotificationRequest): Promise<{ message: string }> => {
  const response = await apiRequest('/admin/notifications/broadcast', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return response.data;
};

export const getNotificationTargets = async (): Promise<{ data: { universities: string[], groups: string[] } }> => {
  return apiRequest('/admin/notifications/targets');
};

export type QueueStatus = 'pending' | 'approved' | 'rejected' | 'sent';

export interface NotificationQueueItem {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  link_url: string | null;
  target_topic: string;
  status: QueueStatus;
  suggested_by: string | null;
  reviewed_by: string | null;
  scheduled_for: string | null;
  created_at: string;
  updated_at: string;
  users?: {
    email: string;
    role: string;
  };
}

export interface GetQueueResponse {
  status: number;
  message: string;
  data: NotificationQueueItem[];
}

export interface NotificationHistoryItem {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  link_url: string | null;
  type: string;
  created_at: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  last_page: number;
}

export interface GetHistoryResponse {
  status: number;
  message: string;
  data: {
    data: NotificationHistoryItem[];
    meta: PaginationMeta;
  };
}

/**
 * Get notification queue
 */
export const getNotificationQueue = async (status?: string): Promise<GetQueueResponse> => {
  const queryParams = new URLSearchParams();
  if (status) queryParams.append('status', status);

  const endpoint = `/admin/notifications/queue${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
  const response = await apiRequest(endpoint, {
    method: 'GET',
  });
  return response;
};

/**
 * Get notification history
 */
export const getNotificationHistory = async (
  page: number = 1,
  limit: number = 10,
  type?: 'broadcast' | 'redemption',
): Promise<GetHistoryResponse> => {
  const queryParams = new URLSearchParams();
  queryParams.append('page', page.toString());
  queryParams.append('limit', limit.toString());
  if (type) queryParams.append('type', type);

  const endpoint = `/admin/notifications/history?${queryParams.toString()}`;
  const response = await apiRequest(endpoint, {
    method: 'GET',
  });
  return response;
};

export const getNotificationEstimate = async (
  targetType: string,
  targetValue?: string,
): Promise<{ data: { count: number } }> => {
  const queryParams = new URLSearchParams();
  queryParams.append('targetType', targetType);
  if (targetValue) queryParams.append('targetValue', targetValue);
  return apiRequest(`/admin/notifications/estimate?${queryParams.toString()}`, {
    method: 'GET',
  });
};

/**
 * Send a notification from the queue
 */
export const sendQueueItem = async (id: string): Promise<{ message: string }> => {
  const response = await apiRequest(`/admin/notifications/queue/${id}/send`, {
    method: 'POST',
  });
  return response.data;
};

// ========== Institutes API Types & Functions ==========

export interface Institute {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Get active institutes (public — for admin approval dropdown)
 */
export const getActiveInstitutes = async (): Promise<Institute[]> => {
  const response = await apiRequest('/institutes', {
    method: 'GET',
  });
  return (response as any[]).map((inst: any) => ({
    id: inst.id,
    name: inst.name,
    isActive: inst.is_active ?? true,
    createdAt: inst.created_at,
    updatedAt: inst.updated_at,
  }));
};

/**
 * Get all institutes (Admin)
 */
export const getInstitutes = async (): Promise<Institute[]> => {
  const response = await apiRequest('/admin/institutes', {
    method: 'GET',
  });
  // Transform snake_case from Prisma to camelCase
  return response.map((inst: any) => ({
    id: inst.id,
    name: inst.name,
    isActive: inst.is_active,
    createdAt: inst.created_at,
    updatedAt: inst.updated_at,
  }));
};

/**
 * Create institute
 */
export const createInstitute = async (name: string): Promise<Institute> => {
  const response = await apiRequest('/admin/institutes', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  return {
    id: response.id,
    name: response.name,
    isActive: response.is_active,
    createdAt: response.created_at,
    updatedAt: response.updated_at,
  };
};

/**
 * Update institute
 */
export const updateInstitute = async (id: string, name?: string, isActive?: boolean): Promise<Institute> => {
  const body: any = {};
  if (name !== undefined) body.name = name;
  if (isActive !== undefined) body.isActive = isActive;

  const response = await apiRequest(`/admin/institutes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  return {
    id: response.id,
    name: response.name,
    isActive: response.is_active,
    createdAt: response.created_at,
    updatedAt: response.updated_at,
  };
};

/**
 * Delete institute
 */
export const deleteInstitute = async (id: string): Promise<void> => {
  await apiRequest(`/admin/institutes/${id}`, {
    method: 'DELETE',
  });
};

// ========== Merchant Categories API Types & Functions ==========

export interface MerchantSubcategory {
  id: string;
  categoryId: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MerchantCategory {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  subcategories: MerchantSubcategory[];
}

export const getCategories = async (): Promise<MerchantCategory[]> => {
  const response = await apiRequest('/categories', {
    method: 'GET',
  });
  const rawList = Array.isArray(response) ? response : (response?.data || []);
  return rawList.map((cat: any) => ({
    id: cat.id,
    name: cat.name,
    sortOrder: cat.sort_order,
    isActive: cat.is_active ?? true,
    createdAt: cat.created_at,
    updatedAt: cat.updated_at,
    subcategories: (cat.merchant_subcategories ?? []).map((sub: any) => ({
      id: sub.id,
      categoryId: sub.category_id,
      name: sub.name,
      sortOrder: sub.sort_order,
      isActive: sub.is_active ?? true,
      createdAt: sub.created_at,
      updatedAt: sub.updated_at,
    })),
  }));
};

export const getAdminCategories = async (): Promise<MerchantCategory[]> => {
  const response = await apiRequest('/admin/categories', {
    method: 'GET',
  });
  const rawList = Array.isArray(response) ? response : (response?.data || []);
  return rawList.map((cat: any) => ({
    id: cat.id,
    name: cat.name,
    sortOrder: cat.sort_order,
    isActive: cat.is_active ?? true,
    createdAt: cat.created_at,
    updatedAt: cat.updated_at,
    subcategories: (cat.merchant_subcategories ?? []).map((sub: any) => ({
      id: sub.id,
      categoryId: sub.category_id,
      name: sub.name,
      sortOrder: sub.sort_order,
      isActive: sub.is_active ?? true,
      createdAt: sub.created_at,
      updatedAt: sub.updated_at,
    })),
  }));
};

export const createCategory = async (name: string, sortOrder?: number): Promise<MerchantCategory> => {
  const response = await apiRequest('/admin/categories', {
    method: 'POST',
    body: JSON.stringify({ name, sortOrder }),
  });
  const data = response?.data || response;
  return {
    id: data.id,
    name: data.name,
    sortOrder: data.sort_order,
    isActive: data.is_active ?? true,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    subcategories: [],
  };
};

export const updateCategory = async (
  id: string,
  name?: string,
  isActive?: boolean,
  sortOrder?: number
): Promise<MerchantCategory> => {
  const body: any = {};
  if (name !== undefined) body.name = name;
  if (isActive !== undefined) body.isActive = isActive;
  if (sortOrder !== undefined) body.sortOrder = sortOrder;

  const response = await apiRequest(`/admin/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  const data = response?.data || response;
  return {
    id: data.id,
    name: data.name,
    sortOrder: data.sort_order,
    isActive: data.is_active ?? true,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    subcategories: [],
  };
};

export const deleteCategory = async (id: string): Promise<void> => {
  await apiRequest(`/admin/categories/${id}`, {
    method: 'DELETE',
  });
};

export const createSubcategory = async (
  categoryId: string,
  name: string,
  sortOrder?: number
): Promise<MerchantSubcategory> => {
  const response = await apiRequest(`/admin/categories/${categoryId}/subcategories`, {
    method: 'POST',
    body: JSON.stringify({ name, sortOrder }),
  });
  const data = response?.data || response;
  return {
    id: data.id,
    categoryId: data.category_id,
    name: data.name,
    sortOrder: data.sort_order,
    isActive: data.is_active ?? true,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
};

export const updateSubcategory = async (
  id: string,
  name?: string,
  isActive?: boolean,
  sortOrder?: number
): Promise<MerchantSubcategory> => {
  const body: any = {};
  if (name !== undefined) body.name = name;
  if (isActive !== undefined) body.isActive = isActive;
  if (sortOrder !== undefined) body.sortOrder = sortOrder;

  const response = await apiRequest(`/admin/categories/subcategories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  const data = response?.data || response;
  return {
    id: data.id,
    categoryId: data.category_id,
    name: data.name,
    sortOrder: data.sort_order,
    isActive: data.is_active ?? true,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
};
export const deleteSubcategory = async (id: string): Promise<void> => {
  await apiRequest(`/admin/categories/subcategories/${id}`, {
    method: 'DELETE',
  });
};

/**
 * Admin reset password for branch and merchant accounts
 * Requires admin authentication
 */
export const adminResetPassword = async (userId: string, newPassword: string): Promise<void> => {
  await apiRequest(`/auth/admin/reset-password/${userId}`, {
    method: 'POST',
    body: JSON.stringify({ newPassword }),
  });
};
// Admin Financials
export interface AdminFinancialsResponse {
  grandTotalReceivables: number;
  merchants: {
    id: string;
    name: string;
    redemptionFee: number;
    totalRedemptions: number;
    totalReceivables: number;
    branches: {
      id: string;
      name: string;
      redemptionCount: number;
      receivables: number;
    }[];
  }[];
}

export const getAdminFinancials = async (startDate?: Date, endDate?: Date): Promise<AdminFinancialsResponse> => {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate.toISOString());
  if (endDate) params.append('endDate', endDate.toISOString());

  const response = await apiRequest(`/admin/dashboard/financials?${params.toString()}`, {
    method: 'GET',
  });
  return response.data;
};

export interface AdminBranchRedemption {
  id: string;
  date: string;
  studentName: string;
  parchiId: string;
  university: string;
  branchName?: string; // For corporate view
  offerTitle: string;
  discount: string;
  payableAmount: number;
  status: string;
}

export const getAdminBranchRedemptions = async (branchId: string, startDate?: Date, endDate?: Date): Promise<AdminBranchRedemption[]> => {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate.toISOString());
  if (endDate) params.append('endDate', endDate.toISOString());

  const response = await apiRequest(`/admin/dashboard/branch-redemptions/${branchId}?${params.toString()}`, {
    method: 'GET',
  });
  return response.data;
};

export const getAdminCorporateRedemptions = async (merchantId: string, startDate?: Date, endDate?: Date): Promise<AdminBranchRedemption[]> => {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate.toISOString());
  if (endDate) params.append('endDate', endDate.toISOString());

  const response = await apiRequest(`/admin/dashboard/corporate-redemptions/${merchantId}?${params.toString()}`, {
    method: 'GET',
  });
  return response.data;
};
export interface SignupDropoff {
  stages: {
    stage: string;
    count: number;
    percentOfTotal: number;
    dropoffPct: number;
    exits: number;
    previousStage: string | null;
    previousCount: number | null;
    /** Share of email-verified students — set for KYC outcome stages only */
    shareOfPreviousPct?: number | null;
    stageType?: 'progression' | 'outcome';
    /** Pending vs rejected counts on the Submitted for KYC stage */
    kycStatusBreakdown?: {
      pending: number;
      rejected: number;
    };
  }[];
  /** Student rows with no student_kyc record — excluded from funnel counts */
  excludedLegacyAccounts?: number;
  /** All students rows in DB (funnel + excluded) */
  totalStudentsInDb?: number;
  /** Students at email-verified stage who are not yet KYC approved */
  kycBreakdown?: {
    approved: number;
    pending: number;
    rejected: number;
    /** Rejected status on student row but no admin reviewer on KYC record */
    rejectedStatusOnly?: number;
  };
  /** Unique KYC-approved funnel students with at least one redemption (database) */
  firstRedemption?: {
    count: number;
    exits: number;
    dropoffPct: number;
    previousStage: string;
    previousCount: number;
  };
}

/**
 * Fetch detailed signup dropoff/funnel statistics
 */
export async function getSignupDropoff(
  options?: { signal?: AbortSignal; timeoutMs?: number },
): Promise<SignupDropoff> {
  const response = await apiRequest('/admin/dashboard/signup-funnel', {
    method: 'GET',
    signal: options?.signal,
    timeoutMs: options?.timeoutMs ?? 90000,
  });
  return response.data;
}

// ── QR Redemptions ───────────────────────────────────────────────────────────

export interface QrSettings {
  branchId: string;
  branchName: string;
  qrAutoApprove: boolean;
  qrDeepLink: string;
  /** 'cashier_code' = scans auto-redeem and the student reads a code. */
  redemptionMethod?: RedemptionMethod;
}

export interface QrPendingRequest {
  id: string;
  status: string;
  expiresAt: string;
  /** Seconds left by the server's clock when it answered (absent on older backends). */
  secondsLeft?: number;
  /**
   * When the request expires, in this device's Date.now() terms. Set by
   * getPendingQrRequests from secondsLeft so a wrong device clock can't make a
   * request look expired the moment it arrives.
   */
  localDeadline: number;
  createdAt: string;
  /** Whether approving now unlocks a loyalty bonus (absent on older backends). */
  bonus?: { isBonus: boolean; description: string | null };
  student: {
    id: string;
    parchiId: string;
    firstName: string;
    lastName: string;
    university: string;
    verificationStatus: string;
    totalRedemptions: number;
    profilePicture: string | null;
    verificationSelfie: string | null;
  };
  offer: {
    id: string;
    title: string;
    discountType: string;
    discountValue: number;
    maxDiscountAmount: number | null;
    imageUrl: string | null;
    formattedDiscount: string;
  };
}

export const getQrSettings = async (): Promise<QrSettings> => {
  const response = await apiRequest('/qr-redemptions/settings', { method: 'GET' });
  return response.data;
};

export const updateQrSettings = async (qrAutoApprove: boolean): Promise<QrSettings> => {
  const response = await apiRequest('/qr-redemptions/settings', {
    method: 'PATCH',
    body: JSON.stringify({ qrAutoApprove }),
  });
  return response.data;
};

export const getPendingQrRequests = async (): Promise<QrPendingRequest[]> => {
  const response = await apiRequest('/qr-redemptions/pending', { method: 'GET' });
  const receivedAt = Date.now();
  return (response.data ?? []).map((r: Omit<QrPendingRequest, 'localDeadline'>) => ({
    ...r,
    localDeadline: typeof r.secondsLeft === 'number'
      ? receivedAt + r.secondsLeft * 1000
      : new Date(r.expiresAt).getTime(),
  }));
};

export interface QrApproveResult {
  success: boolean;
  isBonusApplied?: boolean;
  bonusDescription?: string | null;
}

export const approveQrRequest = async (requestId: string): Promise<QrApproveResult> => {
  const response = await apiRequest(`/qr-redemptions/${requestId}/approve`, { method: 'PATCH' });
  return response?.data || response;
};

export const rejectQrRequest = async (requestId: string, rejectionReason?: string): Promise<void> => {
  await apiRequest(`/qr-redemptions/${requestId}/reject`, {
    method: 'PATCH',
    body: JSON.stringify({ rejectionReason }),
  });
};

export interface SelfieChangeRequest {
  id: string;
  status: string;
  newSelfiePath: string;
  adminNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
  student: {
    id: string;
    firstName: string;
    lastName: string;
    parchiId: string | null;
    university: string;
    verificationSelfie: string | null;
    idCardFrontPath: string | null;
  };
}

export const getSelfieChangeRequests = async (status = 'pending'): Promise<SelfieChangeRequest[]> => {
  const response = await apiRequest(`/admin/selfie-change-requests?status=${status}`, { method: 'GET' });
  return response.data;
};

export const resolveSelfieChangeRequest = async (
  id: string,
  action: 'approve' | 'reject',
  adminNote?: string,
): Promise<void> => {
  await apiRequest(`/admin/selfie-change-requests/${id}/resolve`, {
    method: 'PUT',
    body: JSON.stringify({ action, adminNote }),
  });
};

// ── Events (Inside Karachi ticket banners) ───────────────────────────────────

export interface AdminEvent {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  externalUrl: string;
  eventDate: string | null;
  venue: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminEventInput {
  title: string;
  description?: string;
  imageUrl?: string;
  externalUrl: string;
  eventDate?: string;
  venue?: string;
  isActive?: boolean;
  displayOrder?: number;
}

export const getAdminEvents = async (): Promise<AdminEvent[]> => {
  const response = await apiRequest('/admin/events', { method: 'GET' });
  return Array.isArray(response) ? response : (response?.data || []);
};

export const createAdminEvent = async (input: AdminEventInput): Promise<AdminEvent> => {
  const response = await apiRequest('/admin/events', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response?.data || response;
};

export const updateAdminEvent = async (
  id: string,
  input: Partial<AdminEventInput>,
): Promise<AdminEvent> => {
  const response = await apiRequest(`/admin/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return response?.data || response;
};

export const deleteAdminEvent = async (id: string): Promise<void> => {
  await apiRequest(`/admin/events/${id}`, { method: 'DELETE' });
};

export interface AdminEventTicketSale {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string | null;
  studentPhone: string | null;
  studentParchiId: string;
  studentInstitute: string | null;
  eventLabel: string | null;
  eventTitle: string;
  ticketTier: string;
  discountAmountPkr: number;
  orderTotalPkr: number | null;
  currency: string;
  partnerName: string;
  externalReference: string;
  paidAt: string;
  createdAt: string;
}

export const getAdminEventTicketSales = async (): Promise<AdminEventTicketSale[]> => {
  const response = await apiRequest('/admin/events/ticket-sales', { method: 'GET' });
  return Array.isArray(response) ? response : (response?.data || []);
};

// ── Home ads (auto-rotating carousel under Top Brands in the student app) ────

export type AdMediaType = 'image' | 'video';

export interface AdminAd {
  id: string;
  title: string;
  /** Banner image; for video ads, the poster frame. */
  imageUrl: string;
  linkUrl: string | null;
  mediaType: AdMediaType;
  videoUrl: string | null;
  videoDurationMs: number | null;
  isActive: boolean;
  displayOrder: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAdInput {
  title: string;
  imageUrl: string;
  linkUrl?: string | null;
  mediaType?: AdMediaType;
  videoUrl?: string | null;
  videoDurationMs?: number | null;
  isActive?: boolean;
  displayOrder?: number;
  startsAt?: string | null;
  endsAt?: string | null;
}

export const getAdminAds = async (): Promise<AdminAd[]> => {
  const response = await apiRequest('/admin/ads', { method: 'GET' });
  return Array.isArray(response) ? response : (response?.data || []);
};

export const createAdminAd = async (input: AdminAdInput): Promise<AdminAd> => {
  const response = await apiRequest('/admin/ads', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response?.data || response;
};

export const updateAdminAd = async (
  id: string,
  input: Partial<AdminAdInput>,
): Promise<AdminAd> => {
  const response = await apiRequest(`/admin/ads/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return response?.data || response;
};

export const deleteAdminAd = async (id: string): Promise<void> => {
  await apiRequest(`/admin/ads/${id}`, { method: 'DELETE' });
};
