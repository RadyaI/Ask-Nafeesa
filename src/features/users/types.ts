import type { UserRole } from "@/features/auth/auth-provider";

export interface ManagedUser {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  buddy_id: string | null;
  points: number;
  created_at: string;
}

export interface UpdateUserPayload {
  full_name: string | null;
  buddy_id: string | null;
  points: number;
  role: UserRole;
}