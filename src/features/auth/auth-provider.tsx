import type { AuthError, Session } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/lib/supabase";

export type UserRole = "user" | "admin";

export type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  buddy_id: string | null;
  points: number;
};

type AuthState = {
  session: Session | null;
  profile: Profile | null;
};

type AuthContextValue = {
  session: Session | null;
  profile: Profile | null;
  role: UserRole;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
  ) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function authErrorMessage(error: AuthError | null): string | null {
  if (!error) return null;
  const msg = error.message.toLowerCase();
  if (msg.includes("invalid login credentials")) return "Email atau kata sandi salah.";
  if (msg.includes("already registered")) return "Email ini sudah terdaftar.";
  if (msg.includes("password should be at least")) return "Kata sandi minimal 6 karakter.";
  if (msg.includes("valid email") || msg.includes("invalid email")) return "Format email tidak valid.";
  if (msg.includes("network")) return "Koneksi bermasalah. Periksa internetmu.";
  return error.message;
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, role, buddy_id, points")
    .eq("id", userId)
    .single();
  if (error) {
    console.warn("[auth] gagal memuat profil:", error.code, error.message);
    return null;
  }
  return data as Profile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, profile: null });
  const [ready, setReady] = useState(false);

  const stateRef = useRef<AuthState>(state);
  const requestId = useRef(0);

  const commit = useCallback((next: AuthState) => {
    stateRef.current = next;
    setState(next);
    setReady(true);
  }, []);

  const applySession = useCallback(
    async (session: Session | null) => {
      const id = ++requestId.current;

      if (!session) {
        commit({ session: null, profile: null });
        return;
      }

      const current = stateRef.current;
      if (current.profile?.id === session.user.id) {
        commit({ session, profile: current.profile });
        return;
      }

      const profile = await fetchProfile(session.user.id);
      if (id !== requestId.current) return;
      commit({ session, profile });
    },
    [commit],
  );

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        void applySession(session);
      }, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [applySession]);

  const refreshProfile = useCallback(async () => {
    const session = stateRef.current.session;
    if (!session) return;
    const profile = await fetchProfile(session.user.id);
    commit({ session: stateRef.current.session, profile });
  }, [commit]);

  const signIn: AuthContextValue["signIn"] = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: authErrorMessage(error) };
  }, []);

  const signUp: AuthContextValue["signUp"] = useCallback(async (fullName, email, password) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    return {
      error: authErrorMessage(error),
    };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session: state.session,
      profile: state.profile,
      role: state.profile?.role ?? "user",
      isLoading: !ready,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [state, ready, signIn, signUp, signOut, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return ctx;
}