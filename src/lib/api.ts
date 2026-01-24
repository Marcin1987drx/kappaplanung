// Funkcje pomocnicze do komunikacji z API

const API_BASE = '/api';

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Nieznany błąd' }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }
  return response.json();
}

// ============================================
// UŻYTKOWNICY
// ============================================

export const uzytkownicyApi = {
  getAll: async () => {
    const response = await fetch(`${API_BASE}/uzytkownicy`);
    return handleResponse<any[]>(response);
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_BASE}/uzytkownicy/${id}`);
    return handleResponse<any>(response);
  },

  create: async (data: any) => {
    const response = await fetch(`${API_BASE}/uzytkownicy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_BASE}/uzytkownicy/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_BASE}/uzytkownicy/${id}`, {
      method: 'DELETE',
    });
    return handleResponse<{ success: boolean }>(response);
  },
};

// ============================================
// PROJEKTY
// ============================================

export const projektyApi = {
  getAll: async () => {
    const response = await fetch(`${API_BASE}/projekty`);
    return handleResponse<any[]>(response);
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_BASE}/projekty/${id}`);
    return handleResponse<any>(response);
  },

  create: async (data: any) => {
    const response = await fetch(`${API_BASE}/projekty`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_BASE}/projekty/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_BASE}/projekty/${id}`, {
      method: 'DELETE',
    });
    return handleResponse<{ success: boolean }>(response);
  },

  addCzesc: async (projektId: string, data: any) => {
    const response = await fetch(`${API_BASE}/projekty/${projektId}/czesci`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },
};

// ============================================
// PRZYPISANIA
// ============================================

export const przypisaniaApi = {
  getAll: async (filters?: { rok?: number; tydzien?: number; uzytkownikId?: string; projektId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.rok) params.append('rok', filters.rok.toString());
    if (filters?.tydzien) params.append('tydzien', filters.tydzien.toString());
    if (filters?.uzytkownikId) params.append('uzytkownikId', filters.uzytkownikId);
    if (filters?.projektId) params.append('projektId', filters.projektId);
    
    const query = params.toString();
    const response = await fetch(`${API_BASE}/przypisania${query ? `?${query}` : ''}`);
    return handleResponse<any[]>(response);
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_BASE}/przypisania/${id}`);
    return handleResponse<any>(response);
  },

  create: async (data: any) => {
    const response = await fetch(`${API_BASE}/przypisania`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_BASE}/przypisania/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_BASE}/przypisania/${id}`, {
      method: 'DELETE',
    });
    return handleResponse<{ success: boolean }>(response);
  },
};

// ============================================
// CHECKLISTY
// ============================================

export const checklistyApi = {
  getAll: async () => {
    const response = await fetch(`${API_BASE}/checklisty`);
    return handleResponse<any[]>(response);
  },

  create: async (data: any) => {
    const response = await fetch(`${API_BASE}/checklisty`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },
};

// ============================================
// AUDYTY
// ============================================

export const audytyApi = {
  getAll: async (filters?: { checklistaId?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (filters?.checklistaId) params.append('checklistaId', filters.checklistaId);
    if (filters?.status) params.append('status', filters.status);
    
    const query = params.toString();
    const response = await fetch(`${API_BASE}/audyty${query ? `?${query}` : ''}`);
    return handleResponse<any[]>(response);
  },

  create: async (data: any) => {
    const response = await fetch(`${API_BASE}/audyty`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(response);
  },
};
