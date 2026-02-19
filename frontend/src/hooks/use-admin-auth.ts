'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiUrl } from '@/lib/api';
import {
  toBasicAuthHeader,
  persistAdminCredentials,
  clearStoredAdminCredentials,
  readStoredAdminCredentials,
  type AdminCredentials,
} from '@/lib/admin-auth';

type UseAdminAuth = {
  credentials: AdminCredentials | null;
  isVerifying: boolean;
  authError: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  getAuthHeader: () => string;
};

function useAdminAuth(): UseAdminAuth {
  const [credentials, setCredentials] = useState<AdminCredentials | null>(null);
  const [isVerifying, setIsVerifying] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const isAuthenticated = credentials !== null;

  const getAuthHeader = useCallback(() => {
    if (!credentials) return '';
    return toBasicAuthHeader(credentials);
  }, [credentials]);

  const verifyCredentials = useCallback(
    async (
      creds: AdminCredentials
    ): Promise<'ok' | 'unauthorized' | 'error'> => {
      try {
        const params = new URLSearchParams({ offset: '0', limit: '1' });
        const response = await fetch(
          apiUrl(`/admin/cards?${params.toString()}`),
          {
            headers: {
              Authorization: toBasicAuthHeader(creds),
            },
          }
        );

        if (response.status === 401) {
          return 'unauthorized';
        }

        if (!response.ok) {
          return 'error';
        }

        return 'ok';
      } catch (error) {
        console.error('failed to verify admin credentials', error);
        return 'error';
      }
    },
    []
  );

  const login = useCallback(
    async (username: string, password: string) => {
      setAuthError(null);

      const trimmedUsername = username.trim();
      if (!trimmedUsername || !password) {
        setAuthError('Enter your admin username and password to continue.');
        return;
      }

      const creds: AdminCredentials = {
        username: trimmedUsername,
        password,
      };

      const result = await verifyCredentials(creds);

      if (result === 'unauthorized') {
        setAuthError('Invalid credentials. Please try again.');
        clearStoredAdminCredentials();
        setCredentials(null);
        return;
      }

      if (result === 'error') {
        setAuthError('Unable to verify admin credentials. Please try again.');
        return;
      }

      setCredentials(creds);
      persistAdminCredentials(creds);
    },
    [verifyCredentials]
  );

  const logout = useCallback(() => {
    setCredentials(null);
    clearStoredAdminCredentials();
    setAuthError(null);
  }, []);

  useEffect(() => {
    const stored = readStoredAdminCredentials();
    if (!stored) {
      setIsVerifying(false);
      return;
    }

    verifyCredentials(stored).then((result) => {
      if (result === 'ok') {
        setCredentials(stored);
      } else if (result === 'unauthorized') {
        clearStoredAdminCredentials();
      } else {
        setAuthError(
          'Unable to verify stored credentials. Please sign in again.'
        );
      }
      setIsVerifying(false);
    });
  }, [verifyCredentials]);

  return {
    credentials,
    isVerifying,
    authError,
    isAuthenticated,
    login,
    logout,
    getAuthHeader,
  };
}

export { useAdminAuth };
