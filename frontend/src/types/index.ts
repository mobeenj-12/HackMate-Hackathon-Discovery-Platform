export interface StudentProfile {
  id: string;
  email?: string;
  full_name: string;
  college: string;
  branch: string;
  academic_year: string;
  bio?: string | null;
  avatar_url?: string | null;
  skills: string[];
  preferred_domains: string[];
  state?: string | null;
  city?: string | null;
  github_url?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  is_email_public?: boolean;
}

export type HackathonStatus =
  | 'UPCOMING'
  | 'REGISTRATION OPEN'
  | 'REGISTRATION CLOSED'
  | 'LIVE'
  | 'ENDED'
  | 'UNAVAILABLE';

export interface Hackathon {
  id: string;
  title: string;
  organizer: string;
  description: string;
  official_url: string;
  source_name: string;
  source_url?: string | null;
  source_label: string;
  registration_start?: string | null;
  registration_deadline?: string | null;
  event_start?: string | null;
  event_end?: string | null;
  mode: 'Online' | 'Offline' | 'Hybrid';
  state?: string | null;
  city?: string | null;
  category: string;
  eligibility?: string | null;
  min_team_size: number;
  max_team_size: number;
  prize_pool?: string | null;
  prize_currency?: string | null;
  prize_amount: number;
  required_skills: string[];
  status: HackathonStatus;
  status_label: string;
  is_community_submitted: boolean;
  is_owner: boolean;
  last_checked_at?: string | null;
  created_at: string;
  updated_at: string;
  open_teams_count: number;
  is_saved?: boolean;
  report_count?: number;
  is_suspicious?: boolean;
  is_quarantined?: boolean;
}

export interface SkillMatchResult {
  match_percentage: number | null;
  matching_skills: string[];
  missing_skills: string[];
  total_required: number;
  total_matched: number;
  explanation: string;
  status: 'CALCULATED' | 'NOT_ENOUGH_INFORMATION';
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: 'leader' | 'member';
  joined_at: string;
  user?: StudentProfile | null;
}

export interface Team {
  id: string;
  hackathon_id: string;
  name: string;
  description?: string | null;
  leader_id: string;
  max_team_size: number;
  recruitment_status: 'OPEN' | 'FULL' | 'CLOSED' | 'ARCHIVED';
  required_skills: string[];
  created_at: string;
  updated_at: string;
  leader?: StudentProfile | null;
  members: TeamMember[];
  current_size: number;
  open_positions: number;
  hackathon_title?: string | null;
  hackathon_mode?: string | null;
  hackathon_deadline?: string | null;
  skill_match?: SkillMatchResult | null;
  user_membership_role?: 'leader' | 'member' | null;
  user_has_pending_request?: boolean;
}

export interface JoinRequest {
  id: string;
  team_id: string;
  user_id: string;
  message?: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
  created_at: string;
  applicant?: StudentProfile | null;
  team_name?: string | null;
  hackathon_title?: string | null;
  skill_match?: SkillMatchResult | null;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface HackathonListResponse {
  items: Hackathon[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
