function getApiBase(): string {
  return process.env.NEXT_PUBLIC_API_BASE || '/api';
}

function apiUrl(path: string): string {
  const base = getApiBase();
  const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

export { apiUrl };
