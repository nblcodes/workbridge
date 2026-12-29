export type Role = "client" | "freelancer";

export type ProjectStatus =
  | "scheduled"
  | "recruiting"
  | "closed"
  | "contract_pending"
  | "in_progress"
  | "delivered"
  | "completed"
  | "cancelled";

export type RecruitStatus = "scheduled" | "recruiting" | "closed";

export type ApplicationStatus = "pending" | "accepted" | "rejected";

export type RejectReason = "manual" | "auto" | "closed" | "negotiation_failed";

export type ContractStatus = "negotiating" | "signing" | "signed" | "cancelled";

export type PaymentStatus = "ready" | "paid" | "paid_out" | "failed" | "refunded";

export type NotificationType =
  | "application_received"
  | "application_accepted"
  | "application_auto_rejected"
  | "application_rejected"
  | "recruitment_closed"
  | "amount_proposed"
  | "amount_agreed"
  | "amount_rejected"
  | "contract_signed"
  | "payment_completed"
  | "payment_refunded"
  | "delivery_requested"
  | "completion_approved"
  | "review_requested";

export type Profile = {
  id: string;
  role: Role | null;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  bio: string | null;
  company_name: string | null;
  business_field: string | null;
  website: string | null;
  category: string | null;
  skills: string[];
  career_years: number | null;
  hourly_rate: number | null;
  portfolio_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  client_id: string;
  title: string;
  description: string;
  category: string;
  skills: string[];
  budget: number;
  duration_days: number;
  recruit_start_at: string;
  recruit_end_at: string;
  status: ProjectStatus;
  deleted_at: string | null;
  created_at: string;
};

export type Application = {
  id: string;
  project_id: string;
  freelancer_id: string;
  cover_letter: string;
  proposed_amount: number;
  proposed_days: number;
  agreed_amount: number | null;
  status: ApplicationStatus;
  reject_reason: RejectReason | null;
  created_at: string;
};

export type Bookmark = {
  user_id: string;
  project_id: string;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string;
  read_at: string | null;
  created_at: string;
};

export type Contract = {
  id: string;
  project_id: string;
  application_id: string;
  client_id: string;
  freelancer_id: string;
  amount: number;
  duration_days: number;
  status: ContractStatus;
  client_signed_at: string | null;
  freelancer_signed_at: string | null;
  counter_amount: number | null;
  negotiation_turn: "freelancer" | "client";
  delivery_note: string | null;
  delivery_url: string | null;
  created_at: string;
};

export type ContractDocument = {
  contract_id: string;
  sha256: string;
  byte_size: number;
  generated_at: string;
  chain_id: number | null;
  chain_name: string | null;
  anchor_address: string | null;
  tx_hash: string | null;
  block_number: number | null;
  anchored_at: string | null;
  anchor_status: "pending" | "anchored" | "failed" | "skipped";
  anchor_error: string | null;
};

export type Payment = {
  id: string;
  contract_id: string;
  payer_id: string;
  amount: number;
  fee_amount: number;
  payout_amount: number;
  status: PaymentStatus;
  order_id: string;
  payment_key: string | null;
  paid_at: string | null;
  paid_out_at: string | null;
  refunded_at?: string | null;
  refund_reason?: string | null;
  created_at: string;
};

export type Review = {
  id: string;
  contract_id: string;
  project_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  content: string;
  tags: string[];
  created_at: string;
};

export type AiEstimateItem = {
  name: string;
  description: string;
  amount: number;
  rationale: string;
  hours?: number;
  hourly_rate?: number;
};

export type AiEstimateReference = { id: string; title: string; budget: number; duration_days: number };

export type AiEstimateDetails = {
  /** sample은 OPENAI_API_KEY가 없을 때의 고정 예시입니다. */
  source: "openai" | "sample";
  model: string | null;
  summary: string;
  category: string | null;
  skills: string[];
  duration_days: number | null;
  references: AiEstimateReference[];
  tools: string[];
};

export type AiEstimate = {
  id: string;
  project_id: string | null;
  user_id: string;
  prompt: string;
  items: AiEstimateItem[];
  total_amount: number;
  details?: AiEstimateDetails | null;
  created_at: string;
};

export type SessionUser = {
  id: string;
  email: string;
  profile: Profile;
};

export type ProjectListItem = Project & {
  client_name: string | null;
  client_company: string | null;
  applicant_count: number;
  bookmark_count: number;
  bookmarked: boolean;
};

export type ProjectQuery = {
  q?: string;
  searchType?: "all" | "title" | "skill" | "description";
  category?: string;
  skill?: string;
  budgetMin?: number;
  budgetMax?: number;
  deadline?: string;
  recruit?: RecruitStatus | "all";
  sort?: "latest" | "deadline" | "budget";
  page?: number;
};

export type PartnerQuery = {
  q?: string;
  category?: string;
  skill?: string;
};
