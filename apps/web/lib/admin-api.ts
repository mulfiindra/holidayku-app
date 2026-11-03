const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export interface AdminMetrics {
  totalUsers: number;
  totalTrips: number;
  totalMembers: number;
  upcomingTrips: number;
  ongoingTrips: number;
  completedTrips: number;
}

export interface RecentUser {
  id: string;
  name: string;
  email: string;
  role: string;
  created_at: string;
}

export interface RecentTrip {
  id: string;
  trip_code: string;
  trip_name: string;
  destination: string;
  trip_type: "solo" | "group";
  start_date: string;
  end_date: string;
  created_at: string;
  owner_name: string | null;
  owner_email: string | null;
  member_count: number;
}

export interface RecentActivityLog {
  id: string;
  actor_email: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  outcome: string;
  created_at: string;
}

export interface AdminOverviewData {
  metrics: AdminMetrics;
  recentUsers: RecentUser[];
  recentTrips: RecentTrip[];
  recentLogs: RecentActivityLog[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "app_admin";
  avatar_url?: string | null;
  is_blocked?: boolean;
  blocked_at?: string | null;
  blocked_by?: string | null;
  blocked_by_name?: string | null;
  created_at: string;
  trips_count: number;
}

export interface MasterBudgetCategory {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  usage_count: number;
}

export interface MasterTransportationType {
  id: number;
  name: string;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  usage_count: number;
}

export interface AppSetting {
  key: string;
  value: string;
  description: string | null;
  updated_at: string;
}

export interface AdminTripSummary {
  id: string;
  trip_code: string;
  trip_name: string;
  destination: string;
  trip_type: "solo" | "group";
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
  owner_id: string | null;
  owner_name: string | null;
  owner_email: string | null;
  member_count: number;
  status: "upcoming" | "ongoing" | "completed";
}

export interface AdminTripDetailMember {
  id: string;
  name: string;
  member_code: string;
  role: string;
  status: string;
  joined_at: string;
  created_at: string;
}

export interface AdminTripDetailItinerary {
  id: string;
  date: string;
  time: string | null;
  activity: string;
  location: string | null;
  description: string | null;
}

export interface AdminTripDetailTransportation {
  id: string;
  master_transportation_type_id?: number;
  type: string;
  master_type_name?: string;
  master_type_icon?: string;
  provider: string | null;
  departure: string | null;
  destination: string | null;
  departure_time: string | null;
  arrival_time: string | null;
  description: string | null;
}

export interface AdminTripDetailBudgetCategory {
  id: string;
  master_budget_category_id?: number;
  name: string;
  allocated_amount: number;
  notes: string | null;
  spent_amount: number;
}

export interface AdminTripDetail extends AdminTripSummary {
  description: string | null;
  members: AdminTripDetailMember[];
  itineraries: AdminTripDetailItinerary[];
  transportations: AdminTripDetailTransportation[];
  budgetCategories: AdminTripDetailBudgetCategory[];
  totalChecklists: number;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  details: any;
  outcome: string;
  created_at: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
