function joinUrl(base: string, path: string) {
  const b = base.endsWith('/') ? base.slice(0, -1) : base;
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${b}${p}`;
}

function getApiBase() {
  const cfg = useRuntimeConfig();
  const val = cfg?.public?.apiBase;
  return typeof val === 'string' ? val : '';
}

function apiUrl(path: string) {
  const base = getApiBase();
  return base ? joinUrl(base, path) : path;
}

export { apiUrl };
