const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3001'
)
  .trim()
  .replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'prokerflow_access_token';
const USER_STORAGE_KEY = 'prokerflow_user';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(accessToken, user) {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

async function parseErrorMessage(response, fallbackMessage) {
  try {
    const body = await response.json();
    if (Array.isArray(body?.message)) {
      return body.message.join('. ');
    }
    if (typeof body?.message === 'string' && body.message.trim()) {
      return body.message;
    }
  } catch {
    // Response body is not JSON
  }
  return fallbackMessage;
}

async function requestJson(
  path,
  options = {},
  fallbackError = 'Gagal terhubung ke server backend',
  { requireAuth = true } = {}
) {
  const token = requireAuth ? getAuthToken() : null;
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      `Tidak dapat terhubung ke backend (${API_BASE_URL}). Pastikan server NestJS sedang berjalan.`
    );
  }

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      response.status === 429
        ? 'Terlalu banyak percobaan. Tunggu 1 menit lalu coba kembali.'
        : `${fallbackError} (HTTP ${response.status})`
    );
    const error = new Error(message);
    error.statusCode = response.status;
    throw error;
  }

  return response.json();
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export function registerUser(payload) {
  return requestJson(
    '/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    'Registrasi akun gagal',
    { requireAuth: false }
  );
}

export function loginUser(payload) {
  return requestJson(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    'Login gagal',
    { requireAuth: false }
  );
}

export function fetchCurrentUser() {
  return requestJson('/auth/me', { method: 'GET' }, 'Gagal memverifikasi sesi login');
}

export function fetchProposals() {
  return requestJson('/proposals', { method: 'GET' }, 'Gagal memuat daftar proposal');
}

export function fetchProposalById(id) {
  return requestJson(`/proposals/${id}`, { method: 'GET' }, 'Gagal memuat detail proposal');
}

export function createProposal(payload) {
  return requestJson(
    '/proposals',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    'Gagal menambahkan proposal'
  );
}

export function updateProposal(id, payload) {
  return requestJson(
    `/proposals/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    'Gagal memperbarui proposal'
  );
}

export function deleteProposal(id) {
  return requestJson(`/proposals/${id}`, { method: 'DELETE' }, 'Gagal menghapus proposal');
}

export function generateAiProposalDraft(payload) {
  return requestJson(
    '/ai/proposal-draft',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    'Gagal menyusun draf proposal dengan AI'
  );
}
