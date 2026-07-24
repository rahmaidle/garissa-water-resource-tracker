export type Role = 'admin' | 'field_officer' | 'public_user';

export interface User {
  userId: string;
  fullName: string;
  email: string;
  role: Role;
  isEmailVerified?: boolean;
}

export type WaterPointType = 'Borehole' | 'Well' | 'Dam' | 'River' | 'Pipeline' | 'Water Kiosk' | 'Water Pan';
export type WaterPointStatus = 'Functional' | 'Dry' | 'Damaged' | 'Under Maintenance';

export interface WaterPoint {
  water_point_id: string;
  name: string;
  latitude: number;
  longitude: number;
  type: WaterPointType;
  status: WaterPointStatus;
  water_level_percent: number | null;
  capacity_liters: number | null;
  current_availability: string | null;
  owner: string | null;
  description: string | null;
  sub_county: string;
  ward: string;
  village: string | null;
  officer_id: string | null;
  officer_name: string | null;
  images: { imageId: string; url: string }[];
  created_at: string;
}

export type ComplaintType = 'Broken Pump' | 'No Water' | 'Dirty Water' | 'Leakage' | 'Low Pressure' | 'Illegal Connection' | 'Other';
export type ComplaintStatus = 'Pending' | 'In Progress' | 'Resolved' | 'Rejected';

export interface Complaint {
  complaint_id: string;
  reference_number: string;
  type: ComplaintType;
  description: string;
  status: ComplaintStatus;
  reporter_name: string;
  officer_name: string | null;
  water_point_name: string | null;
  resolution_notes: string | null;
  created_at: string;
}

export type NotificationType = 'info' | 'warning' | 'success' | 'error';

export interface AppNotification {
  notification_id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  related_entity_type: string | null;
  related_entity_id: string | null;
  created_at: string;
}

export interface StatusHistoryEntry {
  from: string | null;
  to: string;
  changedBy: string | null;
  changedAt: string;
}

export interface WaterLevelHistoryEntry {
  from: number | null;
  to: number;
  changedBy: string | null;
  changedAt: string;
}

export interface NotesHistoryEntry {
  notes: string;
  reportedBy: string | null;
  reportedAt: string;
}

export interface MaintenanceHistoryEntry {
  maintenance_id: string;
  status: string;
  description: string;
  cost: number | null;
  scheduled_date: string | null;
  completed_date: string | null;
  created_at: string;
  performed_by_name: string | null;
}

export interface WaterPointHistory {
  statusHistory: StatusHistoryEntry[];
  waterLevelHistory: WaterLevelHistoryEntry[];
  reportsHistory: NotesHistoryEntry[];
  maintenanceHistory: MaintenanceHistoryEntry[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiListResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  meta: PaginationMeta;
}