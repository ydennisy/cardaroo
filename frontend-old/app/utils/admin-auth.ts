const ADMIN_STORAGE_KEY = 'cardaroo-admin-auth';

type AdminCredentials = {
  username: string;
  password: string;
};

const toBasicAuthHeader = (creds: AdminCredentials): string => {
  const raw = `${creds.username}:${creds.password}`;
  const encoder = new TextEncoder();
  const bytes = encoder.encode(raw);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return `Basic ${btoa(binary)}`;
};

const persistAdminCredentials = (creds: AdminCredentials) => {
  if (process.client) {
    sessionStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(creds));
  }
};

const clearStoredAdminCredentials = () => {
  if (process.client) {
    sessionStorage.removeItem(ADMIN_STORAGE_KEY);
  }
};

const readStoredAdminCredentials = (): AdminCredentials | null => {
  if (!process.client) {
    return null;
  }

  const stored = sessionStorage.getItem(ADMIN_STORAGE_KEY);
  if (!stored) {
    return null;
  }

  try {
    const parsed = JSON.parse(stored) as AdminCredentials;
    if (parsed?.username && parsed?.password) {
      return parsed;
    }
  } catch {
    clearStoredAdminCredentials();
  }

  return null;
};

export {
  ADMIN_STORAGE_KEY,
  toBasicAuthHeader,
  persistAdminCredentials,
  clearStoredAdminCredentials,
  readStoredAdminCredentials,
};
export type { AdminCredentials };
