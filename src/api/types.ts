/** Типы ответов Admin API (см. tasodif-backend/app/Http/Resources/Admin). */

export type Role = 'admin' | 'moderator'
export type PublicationStatus = 'draft' | 'rejected' | 'published' | 'hidden'
export type PublicationType = 'dating_profile' | 'family_profile' | 'post'
export type Section = 'dating' | 'family' | 'who' | 'search'
export type RequestType = 'publish' | 'hide' | 'unhide' | 'delete'
export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type ReportReason = 'fake' | 'inappropriate' | 'scam' | 'insult' | 'its_me' | 'other'
export type ReportTargetType = PublicationType | 'comment' | 'chat'

export interface Admin {
  id: number
  login: string
  role: Role
  is_active: boolean
  last_login_at: string | null
  created_at: string
}

export interface UserBrief {
  id: number
  nickname: string
  phone: string
  telegram_username: string | null
  telegram_blocked: boolean
  is_fake: boolean
  gender: 'male' | 'female'
  birth_date: string
  age: number
  avatar_url: string | null
  locale: 'ru' | 'uz'
  city: string | null
  last_seen_at: string | null
  is_banned: boolean
  banned_until: string | null
  ban_reason: string | null
  deleted_at: string | null
  created_at: string
}

export interface Photo {
  id: number
  url: string
}

export interface Publication {
  type: PublicationType
  id: number
  section: Section
  status: PublicationStatus
  reject_reason: string | null
  author: UserBrief
  photos: Photo[]
  fields: Record<string, unknown>
  pending_reports?: number
  moderated_by: number | null
  moderated_at: string | null
  published_at: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface ModerationRequest {
  id: number
  type: RequestType
  status: RequestStatus
  reason: string | null
  admin_comment: string | null
  admin: { id: number; login: string } | null
  user: UserBrief
  target: Publication | null
  created_at: string
  resolved_at: string | null
  /** «Всё-таки одобрить» отклонённую заявку на публикацию: пользователь её ещё не менял. */
  can_reapprove: boolean
}

export interface Report {
  id: number
  target_type: ReportTargetType
  target_id: number
  reason: ReportReason
  text: string | null
  status: 'pending' | 'resolved' | 'rejected'
  admin_comment: string | null
  reporter: UserBrief
  target_author: UserBrief | null
  target:
    | Publication
    | { id: number; post_id: number; body: string; deleted_at: string | null }
    | { id: number; status: string; initiator_id: number; recipient_id: number }
    | null
  created_at: string
  resolved_at: string | null
}

export interface CommentRow {
  id: number
  post_id: number
  parent_id: number | null
  body: string
  author: UserBrief
  created_at: string
  deleted_at: string | null
  deleted_by: number | null
}

export interface ChatMessage {
  id: number
  chat_id: number
  sender_id: number
  body: string
  created_at: string
  read_at: string | null
  deleted_at: string | null
}

export interface ChatDetails {
  id: number
  status: string
  source: { section: 'dating' | 'family'; profile_id: number }
  initiator: UserBrief
  recipient: UserBrief
  messages: ChatMessage[]
  reports: { id: number; reporter_id: number; reason: ReportReason; text: string | null; status: string }[]
}

export interface UserCard {
  user: UserBrief
  stats: { chats: number; comments: number; chat_requests_24h: number }
  publications: Publication[]
  reports_against: ShortReport[]
  reports_by: ShortReport[]
}

export interface ShortReport {
  id: number
  target_type: ReportTargetType
  target_id: number
  reason: ReportReason
  text: string | null
  status: string
  created_at: string
}

export interface DictionaryItem {
  id: number
  name_ru: string
  name_uz: string
  sort: number
  is_active?: boolean
  lat?: number
  lng?: number
}

export type Localized = { ru: string; uz: string }

export interface Settings {
  telegram_username?: string
  rules?: Localized
  faq?: Localized
  warning_who?: Localized
  warning_search?: Localized
}

export interface DayCount {
  date: string
  count: number
}

export interface Stats {
  period: { days: number; from: string; to: string }
  registrations_by_day: DayCount[]
  users: Record<'total' | 'male' | 'female' | 'banned' | 'deleted' | 'active_24h' | 'active_7d' | 'active_30d', number>
  publications: Record<Section, Record<PublicationStatus, number>>
  moderation: { pending: number; approved: number; rejected: number }
  chats: {
    by_status: Partial<Record<'pending' | 'active' | 'declined' | 'closed', number>>
    created_by_day: DayCount[]
    messages_by_day: DayCount[]
    messages_total: number
  }
}

export interface LogRow {
  id: number
  admin: { id: number; login: string; role: Role } | null
  action: string
  target_type: string | null
  target_id: number | null
  payload: Record<string, unknown> | null
  ip: string | null
  created_at: string
}

/** Laravel paginate(): {data, meta} */
export interface Paginated<T> {
  data: T[]
  meta: { current_page: number; last_page: number; total: number; per_page?: number }
}
