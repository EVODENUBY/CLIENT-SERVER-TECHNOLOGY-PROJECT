import { useMutation, useQuery, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { createContext, useContext, type ReactNode } from 'react';
import { apiRequest, type ApiSuccess } from '../lib/api';
import { loginSchema, registerSchema, type LoginValues, type RegisterValues } from '../schemas';
import type { AuthData, User } from '../types/api';

type AuthStatus = 'loading' | 'authenticated' | 'guest';

type LoginMutation = UseMutationResult<ApiSuccess<AuthData>, Error, LoginValues>;
type RegisterMutation = UseMutationResult<ApiSuccess<AuthData>, Error, RegisterValues>;
type LogoutMutation = UseMutationResult<ApiSuccess<{ signedOut: boolean }>, Error, void>;

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  login: LoginMutation;
  register: RegisterMutation;
  logout: LogoutMutation;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const identity = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async (): Promise<User | null> => {
      try {
        return (await apiRequest<AuthData>('/auth/me')).data.user;
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000
  });

  const login = useMutation({
    mutationFn: (values: LoginValues) => {
      void loginSchema.parse(values);
      return apiRequest<AuthData>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: values.email, password: values.password })
      });
    },
    onSuccess: (result) => {
      queryClient.setQueryData(['auth', 'me'], result.data.user);
    }
  });

  const register = useMutation({
    mutationFn: (values: RegisterValues) => {
      void registerSchema.parse(values);
      return apiRequest<AuthData>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: values.fullName,
          email: values.email,
          password: values.password
        })
      });
    },
    onSuccess: (result) => {
      queryClient.setQueryData(['auth', 'me'], result.data.user);
    }
  });

  const logout = useMutation({
    mutationFn: () => apiRequest<{ signedOut: boolean }>('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      queryClient.setQueryData(['auth', 'me'], null);
      queryClient.removeQueries({ queryKey: ['zones'] });
      queryClient.removeQueries({ queryKey: ['trucks'] });
    }
  });

  const status: AuthStatus = identity.isLoading
    ? 'loading'
    : identity.data
      ? 'authenticated'
      : 'guest';

  return (
    <AuthContext.Provider
      value={{
        user: identity.data ?? null,
        status,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
