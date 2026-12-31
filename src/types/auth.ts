export type UserRole = 'client' | 'owner';

export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone?: string;
}

export interface AuthStatusResponse {
  ownerConfigured: boolean;
  ownerEnvManaged: boolean;
  ownerRecoveryConfigured?: boolean;
  ownerEmailHint?: string;
}

export type AuthFieldErrors = Record<string, string[]>;
