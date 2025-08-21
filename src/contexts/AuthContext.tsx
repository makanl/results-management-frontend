import { createContext } from 'react';

export interface User {
  id: number;
  username: string;
  email: string;
  is_lecturer?: boolean;
  is_dro?: boolean;
  is_fro?: boolean;
  is_co?: boolean;
}

export interface TwoFactorSetup {
  otp_secret: string;
  qr_code: string;
  user_id: number;
}

export interface AuthContextType {
  user: User | null;
  login: (userData: User) => void;
  logout: () => void;
  isLoading: boolean;
  // 2FA related states and methods
  twoFactorSetup: TwoFactorSetup | null;
  requiresTwoFactor: boolean;
  setTwoFactorSetup: (setup: TwoFactorSetup | null) => void;
  setRequiresTwoFactor: (required: boolean) => void;
  clearTwoFactorState: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);