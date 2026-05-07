import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../store";

export interface AuthUser {
  id: number;
  email: string;
  status: string;
  role_id: number;
  auth_provider: string;
}

export interface AuthProfile {
  first_name: string;
  last_name: string;
  display_name: string;
  phone_number: string;
  avatar_url: string;
  cover_url?: string;
  date_of_birth?: string | null;
  gender?: string;
  bio: string;
  location?: string;
  company: string;
  job_title: string;
  website?: string;
  address?: string;
  city?: string;
  country?: string;
  postal_code?: string;
  timezone: string;
  language: string;
  online_status?: string;
  skills?: { name: string; level: number }[];
  interests?: { name: string; detail: string }[];
  experiences?: { title: string; company: string; start_date: string; end_date: string; is_current: boolean; description: string }[];
  languages?: { code: string; name: string; level: string }[];
  stats?: { projects: number; collabs: number; awards: number };
}

interface AuthState {
  user: AuthUser | null;
  profile: AuthProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const initialState: AuthState = {
  user: null,
  profile: null,
  isAuthenticated: false,
  isLoading: true,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthUser(state, action: PayloadAction<{ user: AuthUser; profile: AuthProfile }>) {
      state.user = action.payload.user;
      state.profile = action.payload.profile;
      state.isAuthenticated = true;
      state.isLoading = false;
    },
    updateAuthProfile(state, action: PayloadAction<AuthProfile>) {
      state.profile = action.payload;
    },
    setAuthAvatar(state, action: PayloadAction<string>) {
      if (state.profile) state.profile.avatar_url = action.payload;
    },
    setAuthCover(state, action: PayloadAction<string>) {
      if (state.profile) state.profile.cover_url = action.payload;
    },
    setAuthOnlineStatus(state, action: PayloadAction<string>) {
      if (state.profile) state.profile.online_status = action.payload;
    },
    clearAuth(state) {
      state.user = null;
      state.profile = null;
      state.isAuthenticated = false;
      state.isLoading = false;
    },
    setAuthLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
  },
});

export const { setAuthUser, updateAuthProfile, setAuthAvatar, setAuthCover, setAuthOnlineStatus, clearAuth, setAuthLoading } = authSlice.actions;

export const selectAuthUser = (state: RootState) => state.auth.user;
export const selectAuthProfile = (state: RootState) => state.auth.profile;
export const selectIsAuthenticated = (state: RootState) => state.auth.isAuthenticated;
export const selectAuthLoading = (state: RootState) => state.auth.isLoading;

export default authSlice.reducer;
