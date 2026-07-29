// Thin wrapper around better-auth's REST endpoints (mounted at /api/auth/*
// by src/index.ts) and our own API routes. No build step, no framework —
// just fetch calls, so there's nothing to compile before deploying.

async function apiPost(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.message || `Request failed (${res.status})`);
  return data;
}

async function apiGet(path) {
  const res = await fetch(path, { credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const Auth = {
  signUp: (email, password) => apiPost('/api/auth/sign-up/email', { email, password }),
  signIn: (email, password) => apiPost('/api/auth/sign-in/email', { email, password }),
  getSession: () => apiGet('/api/auth/get-session'),
  signOut: () => apiPost('/api/auth/sign-out', {}),
};

async function requireSession() {
  const session = await Auth.getSession().catch(() => null);
  if (!session || !session.user) {
    window.location.href = '/login.html';
    return null;
  }
  return session;
}
