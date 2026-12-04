export type UserRole = 'admin' | 'teacher';

export interface PublicUserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  hasApiKey: boolean;
  maskedApiKey: string | null;
  createdAt: string;
}
