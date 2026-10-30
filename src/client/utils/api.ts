/**
 * Sagat Client API Utility
 * Fetch wrapper with baseURL /api, Bearer token injection, guest cart session handling,
 * and normalized error responses.
 */

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  ok: boolean;
  headers: Headers;
}

export interface ApiError {
  status: number;
  code: string;
  message: string;
  details?: any;
  availableStock?: number;
  requested?: number;
  watchId?: string;
}

export function getCartSessionId(): string {
  if (typeof window === 'undefined') return 'guest_session';
  let id = localStorage.getItem('sagat_cart_session_id');
  if (!id) {
    id = 'guest_' + (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15));
    localStorage.setItem('sagat_cart_session_id', id);
  }
  return id;
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('sagat_token');
}

export function setAuthToken(token: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('sagat_token', token);
  }
}

export function clearAuthToken(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('sagat_token');
    localStorage.removeItem('sagat_user');
  }
}

class ApiClient {
  private baseUrl: string = '/api';

  async request<T = any>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    endpoint: string,
    body?: any,
    options: RequestInit = {}
  ): Promise<T> {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${this.baseUrl}${cleanEndpoint}`;
    const token = getAuthToken();
    const sessionId = getCartSessionId();

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'x-cart-session-id': sessionId,
      'x-guest-session-id': sessionId,
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (body !== undefined && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
        ...options,
      });
    } catch (err: any) {
      const netError: ApiError = {
        status: 0,
        code: 'NetworkError',
        message: err.message || 'Unable to connect to server. Please check your network connection.',
      };
      throw netError;
    }

    let data: any = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json().catch(() => null);
    } else {
      data = await response.text().catch(() => null);
    }

    if (!response.ok) {
      const errorObj: ApiError = {
        status: response.status,
        code: data?.error || (response.status === 401 ? 'Unauthorized' : response.status === 403 ? 'Forbidden' : response.status === 409 ? 'Conflict' : 'ApiError'),
        message: data?.message || data?.error || `HTTP error ${response.status}`,
        details: data,
        availableStock: data?.availableStock,
        requested: data?.requested,
        watchId: data?.watchId,
      };

      if (response.status === 401 && token) {
        clearAuthToken();
      }

      throw errorObj;
    }

    return data as T;
  }

  get<T = any>(endpoint: string, params?: Record<string, any>): Promise<T> {
    let qs = '';
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          if (Array.isArray(v)) {
            v.forEach((val) => searchParams.append(k, String(val)));
          } else {
            searchParams.append(k, String(v));
          }
        }
      });
      const str = searchParams.toString();
      if (str) qs = `?${str}`;
    }
    return this.request<T>('GET', `${endpoint}${qs}`);
  }

  post<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>('POST', endpoint, body);
  }

  put<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>('PUT', endpoint, body);
  }

  patch<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>('PATCH', endpoint, body);
  }

  delete<T = any>(endpoint: string): Promise<T> {
    return this.request<T>('DELETE', endpoint);
  }
}

export const api = new ApiClient();
export default api;
