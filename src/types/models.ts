import type { Timestamp } from 'firebase/firestore';

export type AppView =
  | 'home'
  | 'awareness'
  | 'progress'
  | 'plantations'
  | 'auth'
  | 'admin';

export type UserRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'suspended';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type AwarenessCategory =
  | 'Forests'
  | 'Biodiversity'
  | 'Planting'
  | 'Deforestation'
  | 'Wildlife'
  | 'Tips'
  | 'Sustainability';

export type ActivityType =
  | 'plantation_created'
  | 'plantation_updated'
  | 'plantation_deleted'
  | 'plantation_approved'
  | 'plantation_rejected'
  | 'awareness_published'
  | 'account_registered'
  | 'account_status_changed';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  mobile: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PublicContributor {
  uid: string;
  displayName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PlantationRecord {
  id: string;
  userId: string;
  planterName: string;
  treeName: string;
  location: string;
  plantationDate: string;
  treeCount: number;
  description: string;
  imageUrl: string;
  approvalStatus: ApprovalStatus;
  reviewNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AwarenessArticle {
  id: string;
  title: string;
  category: AwarenessCategory;
  summary: string;
  description: string;
  imageUrl: string;
  keyPoints: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ActivityLog {
  id: string;
  userId: string;
  actorName: string;
  activityType: ActivityType;
  activityDescription: string;
  createdAt?: Timestamp | null;
}
