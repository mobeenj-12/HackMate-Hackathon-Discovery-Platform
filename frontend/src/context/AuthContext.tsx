import React, { createContext, useContext, useState, useEffect, useLayoutEffect } from 'react';
import { createClient, SupabaseClient, User as SupabaseUser } from '@supabase/supabase-js';
import { StudentProfile } from '../types';
import { api, setAuthTokenGetter } from '../services/api';
import { validatePassword } from '../utils/passwordValidation';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl !== 'https://your-project.supabase.co'
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export interface DemoStudentOption {
  id: string;
  name: string;
  email: string;
  college: string;
  role: string;
}

export const DEMO_STUDENTS: DemoStudentOption[] = [
  {
    id: 'dev_user_aarav_sharma',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@college.edu',
    college: 'IIIT Bengaluru (3rd Year)',
    role: 'Full-stack (React, FastAPI, Docker)',
  },
  {
    id: 'dev_user_priya_patel',
    name: 'Priya Patel',
    email: 'priya.patel@engineering.edu',
    college: 'NIT Pune (2nd Year)',
    role: 'IoT & Embedded (Python, Arduino, Robotics)',
  },
  {
    id: 'dev_user_rohan_verma',
    name: 'Rohan Verma',
    email: 'rohan.verma@university.edu',
    college: 'DTU Delhi (4th Year)',
    role: 'UI/UX & Pitching (Figma, React, Design)',
  },
];

interface AuthContextType {
  token: string | null;
  supabaseUser: SupabaseUser | null;
  studentProfile: StudentProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isDemoMode: boolean;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithPassword: (email: string, password: string, fullName: string) => Promise<void>;
  signOut: () => Promise<void>;
  switchDemoStudent: (studentId: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfile: (profile: StudentProfile) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('hackmate_auth_token') || 'dev_user_aarav_sharma:aarav.sharma@college.edu:Aarav Sharma';
  });
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Set the global API token getter
  useLayoutEffect(() => {
    setAuthTokenGetter(() => token);
    if (token) {
      localStorage.setItem('hackmate_auth_token', token);
    } else {
      localStorage.removeItem('hackmate_auth_token');
    }
  }, [token]);

  // Initial session load & profile fetch
  useEffect(() => {
    const initializeAuth = async () => {
      setIsLoading(true);
      try {
        if (supabase) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            setToken(session.access_token);
            setSupabaseUser(session.user);
          }
          supabase.auth.onAuthStateChange((_event, session) => {
            if (session) {
              setToken(session.access_token);
              setSupabaseUser(session.user);
            } else {
              setToken(null);
              setSupabaseUser(null);
              setStudentProfile(null);
            }
          });
        }

        // Fetch backend profile if token exists
        if (token) {
          try {
            const profile = await api.getMe();
            setStudentProfile(profile);
          } catch (e) {
            console.warn('Could not fetch student profile:', e);
          }
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const refreshProfile = async () => {
    if (!token) return;
    try {
      const profile = await api.getMe();
      setStudentProfile(profile);
    } catch (e) {
      console.warn('Error refreshing profile:', e);
    }
  };

  const loginWithPassword = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      if (!supabase) {
        // Fallback for local demo credentials
        const matched = DEMO_STUDENTS.find(s => s.email.toLowerCase() === email.toLowerCase());
        const devToken = matched
          ? `${matched.id}:${matched.email}:${matched.name}`
          : `dev_${email.split('@')[0]}:${email}:${email.split('@')[0]}`;
        setToken(devToken);
        const profile = await api.getMe();
        setStudentProfile(profile);
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.session) {
        setToken(data.session.access_token);
        setSupabaseUser(data.user);
        const profile = await api.getMe();
        setStudentProfile(profile);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const signUpWithPassword = async (email: string, password: string, fullName: string) => {
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.isValid) {
      throw new Error(passwordCheck.errorMessage || 'Password does not meet security requirements.');
    }

    setIsLoading(true);
    try {
      if (!supabase) {
        const id = `dev_${Date.now()}`;
        const devToken = `${id}:${email}:${fullName}`;
        setToken(devToken);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });
      if (error) throw error;
      if (data.session) {
        setToken(data.session.access_token);
        setSupabaseUser(data.user);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setToken(null);
    setSupabaseUser(null);
    setStudentProfile(null);
    localStorage.removeItem('hackmate_auth_token');
  };

  const switchDemoStudent = async (studentId: string) => {
    const student = DEMO_STUDENTS.find(s => s.id === studentId);
    if (!student) return;
    setIsLoading(true);
    try {
      const demoToken = `${student.id}:${student.email}:${student.name}`;
      setToken(demoToken);
      setAuthTokenGetter(() => demoToken);
      const profile = await api.getMe();
      setStudentProfile(profile);
    } catch (e) {
      console.error('Error switching demo student:', e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        supabaseUser,
        studentProfile,
        isAuthenticated: Boolean(token),
        isLoading,
        isDemoMode: !isSupabaseConfigured,
        loginWithPassword,
        signUpWithPassword,
        signOut,
        switchDemoStudent,
        refreshProfile,
        setProfile: setStudentProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
