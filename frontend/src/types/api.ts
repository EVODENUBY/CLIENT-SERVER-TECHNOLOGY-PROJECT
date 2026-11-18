export type Role = 'ADMIN' | 'RESIDENT';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  accountStatus: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  updatedAt: string;
}

export interface Zone {
  id: string;
  name: string;
  description: string | null;
  addressLabel: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TruckStatus = 'AVAILABLE' | 'MAINTENANCE' | 'INACTIVE';

export interface Truck {
  id: string;
  fleetCode: string;
  registrationNumber: string;
  displayName: string | null;
  status: TruckStatus;
  capacity: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthData {
  user: User;
}

export interface ZoneInput {
  name: string;
  description?: string | null;
  addressLabel?: string | null;
}

export interface TruckInput {
  fleetCode: string;
  registrationNumber: string;
  displayName?: string | null;
  status?: TruckStatus;
  capacity?: number | null;
  notes?: string | null;
}
