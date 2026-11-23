const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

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

async function requestJson(path, options = {}, fallbackError = 'Gagal terhubung ke server backend') {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      `Tidak dapat terhubung ke backend (${API_BASE_URL}). Pastikan server NestJS sedang berjalan.`
    );
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response, `${fallbackError} (HTTP ${response.status})`);
    const error = new Error(message);
    error.statusCode = response.status;
    throw error;
  }

  return response.json();
}

export function getApiBaseUrl() {
  return API_BASE_URL;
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
