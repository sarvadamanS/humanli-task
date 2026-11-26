const ROOT = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
const BASE = `${ROOT}/api`;

export async function api(path, { method = 'GET', body, params } = {}) {
  const token = localStorage.getItem('token');
  const qs = new URLSearchParams(Object.entries(params || {}).filter(([, v]) => v !== '' && v != null));
  const res = await fetch(`${BASE}${path}${qs.size ? `?${qs}` : ''}`, {
    method,
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:logout'));
    }
    throw new Error(json.errors?.[0]?.message || json.message || 'Something went wrong');
  }
  return json;
}
