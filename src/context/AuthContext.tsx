import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { AppRole } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  isActive: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: AuthenticatedAdmin | null;
  loading: boolean;
  isConfigured: boolean;
  accessError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthenticatedAdmin | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  const resolveAdminProfile = useCallback(async (activeSession: Session | null) => {
    if (!supabase || !activeSession?.user) {
      setUser(null);
      setAccessError(null);
      setLoading(false);
      return;
    }

    const authUser = activeSession.user;

    const [{ data: roleRow, error: roleError }, { data: profileRow }] = await Promise.all([
      supabase.from('user_roles').select('role').eq('user_id', authUser.id).maybeSingle(),
      supabase
        .from('profiles')
        .select('full_name, is_active')
        .eq('id', authUser.id)
        .maybeSingle(),
    ]);

    if (roleError) {
      setUser(null);
      setAccessError('Unable to verify role permissions. Check database migrations.');
      setLoading(false);
      return;
    }

    const verifiedRole = roleRow?.role as AppRole | undefined;
    if (!verifiedRole || !['super_admin', 'manager', 'employee'].includes(verifiedRole)) {
      setUser(null);
      setAccessError(
        'Your account does not have an assigned Eqawings admin role. Contact a Super Admin.'
      );
      setLoading(false);
      return;
    }

    if (profileRow && profileRow.is_active === false) {
      setUser(null);
      setAccessError('This account has been deactivated by an administrator.');
      setLoading(false);
      return;
    }

    setUser({
      id: authUser.id,
      email: authUser.email || '',
      fullName: profileRow?.full_name || authUser.email?.split('@')[0] || 'Eqawings Staff',
      role: verifiedRole,
      isActive: profileRow?.is_active ?? true,
    });
    setAccessError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      resolveAdminProfile(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      resolveAdminProfile(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [resolveAdminProfile]);

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    if (!supabase) {
      return {
        error:
          'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
      };
    }

    setAccessError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { error: error.message };
    }

    if (data.user) {
      await supabase.from('activity_logs').insert({
        actor_id: data.user.id,
        action: 'auth.login',
        entity_type: 'auth',
        entity_id: data.user.id,
        metadata: { email: data.user.email },
      });
    }

    return { error: null };
  };

  const signOut = async () => {
    if (supabase && user) {
      await supabase.from('activity_logs').insert({
        actor_id: user.id,
        action: 'auth.logout',
        entity_type: 'auth',
        entity_id: user.id,
      });
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setAccessError(null);
  };

  const requestPasswordReset = async (email: string): Promise<{ error: string | null }> => {
    if (!supabase) {
      return { error: 'Supabase is not configured yet.' };
    }
    const redirectTo = `${window.location.origin}/admin/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    return { error: error ? error.message : null };
  };

  const updatePassword = async (newPassword: string): Promise<{ error: string | null }> => {
    if (!supabase) {
      return { error: 'Supabase is not configured yet.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { error: error ? error.message : null };
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        isConfigured: isSupabaseConfigured,
        accessError,
        signIn,
        signOut,
        requestPasswordReset,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
