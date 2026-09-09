// Centralized API client for VivaEventos Backend Gateway (Port 8080)
const API_BASE = import.meta.env.VITE_API_URL || '';

class ApiClient {
  constructor() {
    this.token = localStorage.getItem('viva_token') || null;
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('viva_token', token);
    } else {
      localStorage.removeItem('viva_token');
    }
  }

  getToken() {
    return this.token || localStorage.getItem('viva_token');
  }

  async request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, config);
      const text = await response.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch (e) {
        data = text;
      }

      if (!response.ok) {
        const errorMsg = data?.message || data?.error || `HTTP ${response.status}: ${response.statusText}`;
        const error = new Error(errorMsg);
        error.status = response.status;
        error.data = data;
        throw error;
      }

      // Unwrap ApiResponse structure if present
      return data?.data !== undefined ? data.data : data;
    } catch (err) {
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        const error = new Error('No se pudo conectar con el Gateway (http://localhost:8080). Verifica que los microservicios estén en ejecución.');
        error.status = 503;
        throw error;
      }
      throw err;
    }
  }

  // --- AUTH ENDPOINTS ---
  auth = {
    login: (email, password) =>
      this.request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),

    register: (userData) =>
      this.request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),

    getProfile: () => this.request('/api/auth/me'),
  };

  // --- EVENT ENDPOINTS ---
  events = {
    getAll: () => this.request('/api/events'),

    getById: (id) => this.request(`/api/events/${id}`),

    create: (eventData) =>
      this.request('/api/events', {
        method: 'POST',
        body: JSON.stringify(eventData),
      }),

    updateTier: (eventId, tierId, delta, reason, modifiedBy) =>
      this.request(`/api/events/${eventId}/tiers/${tierId}`, {
        method: 'PUT',
        body: JSON.stringify({
          capacityDelta: delta,
          reason,
          modifiedBy,
        }),
      }),

    cancel: (eventId, reason, modifiedBy) =>
      this.request(`/api/events/${eventId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason, modifiedBy }),
      }),

    getAuditLogs: (eventId) => this.request(`/api/events/${eventId}/audit-logs`),

    createPromotion: (eventId, promo) =>
      this.request(`/api/events/${eventId}/promotions`, {
        method: 'POST',
        body: JSON.stringify(promo),
      }),

    validatePromotion: (eventId, code) =>
      this.request(`/api/events/${eventId}/promotions/validate?code=${encodeURIComponent(code)}`),
  };

  // --- ORDER ENDPOINTS ---
  orders = {
    create: (orderData) =>
      this.request('/api/orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
      }),

    getById: (id) => this.request(`/api/orders/${id}`),

    getByBuyer: (buyerId) => this.request(`/api/orders/buyer/${buyerId}`),
  };

  // --- PAYMENT ENDPOINTS ---
  payments = {
    createIntent: (payload) =>
      this.request('/api/payments/intent', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    getTransaction: (transactionId) =>
      this.request(`/api/payments/${transactionId}`),

    simulateGateway: (transactionId, action = 'APPROVED') =>
      this.request('/api/mock-gateway/simulate', {
        method: 'POST',
        body: JSON.stringify({ transactionId, action }),
      }),
  };

  // --- TICKET ENDPOINTS ---
  tickets = {
    getByOrder: (orderId) => this.request(`/api/tickets/order/${orderId}`),

    getMyTickets: (email) =>
      this.request(`/api/tickets/my-tickets?email=${encodeURIComponent(email)}`),

    validateAccess: (qrToken, gateLocation, staffId) =>
      this.request('/api/tickets/validate-access', {
        method: 'POST',
        body: JSON.stringify({ qrToken, gateLocation, staffId }),
      }),
  };

  // --- GATEWAY HEALTH ---
  health = {
    check: async () => {
      try {
        const res = await fetch(`${API_BASE}/actuator/health`);
        return res.ok;
      } catch {
        return false;
      }
    },
  };
}

export const api = new ApiClient();
export default api;
