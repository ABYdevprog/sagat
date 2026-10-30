/**
 * Sagat Horological Platform - E2E Test Client & Utilities
 * Provides opaque-box HTTP REST API interactions without internal coupling.
 */

import * as fs from 'fs';
import * as path from 'path';

export const API_BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api';

export interface ApiResponse<T = any> {
  status: number;
  ok: boolean;
  data: T;
  headers: Headers;
}

export interface WatchDto {
  id?: string;
  brand: string;
  modelName: string;
  referenceNumber: string;
  category: 'LUXURY' | 'SPORTS' | 'DRESS' | 'DAILY';
  gender: 'MEN' | 'WOMEN' | 'UNISEX';
  movement: 'AUTOMATIC' | 'QUARTZ' | 'MECHANICAL' | 'SOLAR';
  caliber: string;
  powerReserve: string;
  caseMaterial: string;
  caseDiameter: number;
  caseThickness: number;
  lugWidth: number;
  waterResistanceATM: number;
  waterResistanceMeters: number;
  dialColor: string;
  crystalType: 'SAPPHIRE' | 'MINERAL' | 'HARDLEX' | 'ACRYLIC';
  caseback: string;
  bezelType: string;
  strapMaterial: 'LEATHER' | 'STEEL' | 'TITANIUM' | 'SILICONE' | 'FABRIC';
  strapColor: string;
  claspType: string;
  functions: string[];
  warrantyYears: number;
  countryOfOrigin: string;
  priceTMT: number;
  originalPriceTMT?: number;
  stockCount: number;
  isFeatured?: boolean;
  descriptionEn: string;
  descriptionTk: string;
  descriptionRu: string;
  thumbnailUrl: string;
  imageUrls: string[];
  averageRating?: number;
  reviewCount?: number;
}

export class TestClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async request<T = any>(
    method: string,
    endpoint: string,
    body?: any,
    token?: string
  ): Promise<ApiResponse<T>> {
    const url = endpoint.startsWith('http') ? endpoint : `${this.baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });

      let responseData: any = null;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        responseData = await response.json().catch(() => null);
      } else {
        const text = await response.text().catch(() => '');
        try {
          responseData = JSON.parse(text);
        } catch {
          responseData = text;
        }
      }

      return {
        status: response.status,
        ok: response.ok,
        data: responseData,
        headers: response.headers,
      };
    } catch (err: any) {
      // Return structured response on network/connection failure for assertions
      return {
        status: 0,
        ok: false,
        data: { error: err.message } as any,
        headers: new Headers(),
      };
    }
  }

  get<T = any>(endpoint: string, token?: string): Promise<ApiResponse<T>> {
    return this.request<T>('GET', endpoint, undefined, token);
  }

  post<T = any>(endpoint: string, body: any, token?: string): Promise<ApiResponse<T>> {
    return this.request<T>('POST', endpoint, body, token);
  }

  put<T = any>(endpoint: string, body: any, token?: string): Promise<ApiResponse<T>> {
    return this.request<T>('PUT', endpoint, body, token);
  }

  patch<T = any>(endpoint: string, body: any, token?: string): Promise<ApiResponse<T>> {
    return this.request<T>('PATCH', endpoint, body, token);
  }

  delete<T = any>(endpoint: string, token?: string): Promise<ApiResponse<T>> {
    return this.request<T>('DELETE', endpoint, undefined, token);
  }

  async login(email: string, password: string): Promise<{ token: string; user: any; res: ApiResponse }> {
    const res = await this.post('/auth/login', { email, password });
    const token = res.data?.token || res.data?.accessToken || '';
    const user = res.data?.user || null;
    return { token, user, res };
  }

  async loginAsAdmin(): Promise<{ token: string; user: any; res: ApiResponse }> {
    return this.login('admin@sagat.tm', 'Admin123!');
  }

  async loginAsCustomer(): Promise<{ token: string; user: any; res: ApiResponse }> {
    return this.login('customer@sagat.tm', 'Customer123!');
  }

  async registerUser(userData: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
  }): Promise<{ token: string; user: any; res: ApiResponse }> {
    const res = await this.post('/auth/register', userData);
    const token = res.data?.token || res.data?.accessToken || '';
    const user = res.data?.user || null;
    return { token, user, res };
  }
}

/**
 * Utility functions for currency, dictionary and schema assertions
 */
export const HorologicalValidators = {
  isValidTMTAmount(val: any): boolean {
    return typeof val === 'number' && !isNaN(val) && val >= 0;
  },

  isTMTFormatted(str: string): boolean {
    // Matches e.g. "12,800 TMT", "12,800.00 TMT", "550 TMT", "1,250.50 TMT"
    return typeof str === 'string' && /^\d{1,3}(,\d{3})*(\.\d{1,2})?\s*TMT$/.test(str.trim());
  },

  isValidOrderReference(ref: string): boolean {
    // Expected format: SAGAT-XXXXXX (e.g. SAGAT-482910)
    return typeof ref === 'string' && /^SAGAT-[A-Z0-9]{4,10}$/.test(ref.trim());
  },

  hasNoRawKeys(text: string): boolean {
    // Checks that text does not contain typical untranslated placeholders like {{key}}, [namespace.key], or MISSING_KEY
    if (typeof text !== 'string') return true;
    const rawPattern = /\{\{[\w.-]+\}\}|\[[\w.-]+\]|MISSING_KEY|__UNDEFINED__|__NULL__/i;
    return !rawPattern.test(text);
  },

  loadDictionary(lang: 'en' | 'tk' | 'ru'): Record<string, any> {
    const possiblePaths = [
      path.resolve(process.cwd(), `src/shared/i18n/${lang}.json`),
      path.resolve(__dirname, `../../src/shared/i18n/${lang}.json`),
      path.resolve(__dirname, `../../../src/shared/i18n/${lang}.json`),
    ];

    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        try {
          return JSON.parse(fs.readFileSync(p, 'utf-8'));
        } catch {
          // ignore error and try next
        }
      }
    }
    return {};
  },
};
