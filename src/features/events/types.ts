export interface AppEvent {
  id: string;
  title: string;
  description: string | null;
  speaker: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  image_url: string | null;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventPayload {
  title: string;
  description: string | null;
  speaker: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  image_url: string | null;
  is_published: boolean;
}

export function isOnlineLocation(location?: string | null): boolean {
  if (!location) return false;
  const trimmed = location.trim().toLowerCase();
  return trimmed.startsWith("http://") || trimmed.startsWith("https://");
}