import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { environment } from '@env/environment';
import { TokenResponse, User } from '@core/models/api.models';

/**
 * AuthService — JWT-based stateless auth.
 *
 * Stores the access + refresh tokens in localStorage, exposes the
 * current user as an Angular signal for reactive UI bindings.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly ACCESS_KEY = 'nb.access';
  private readonly REFRESH_KEY = 'nb.refresh';
  private readonly USER_KEY = 'nb.user';

  // Reactive user signal — components bind directly.
  readonly user = signal<User | null>(this.loadUser());
  readonly isLoggedIn = computed(() => this.user() !== null);

  login(email: string, password: string): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${environment.apiBaseUrl}/auth/login`, {
        email,
        password,
      })
      .pipe(tap((res) => this.persist(res)));
  }

  register(payload: {
    email: string;
    password: string;
    full_name: string;
    tenant_name: string;
    tenant_kind?: string;
    role?: string;
  }): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${environment.apiBaseUrl}/auth/register`, payload)
      .pipe(tap((res) => this.persist(res)));
  }

  logout(): void {
    localStorage.removeItem(this.ACCESS_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.user.set(null);
    this.router.navigate(['/login']);
  }

  get accessToken(): string | null {
    return localStorage.getItem(this.ACCESS_KEY);
  }

  private persist(res: TokenResponse): void {
    if (res.access_token) localStorage.setItem(this.ACCESS_KEY, res.access_token);
    if (res.refresh_token) localStorage.setItem(this.REFRESH_KEY, res.refresh_token);
    if (res.user) {
      localStorage.setItem(this.USER_KEY, JSON.stringify(res.user));
      this.user.set(res.user);
    }
  }

  private loadUser(): User | null {
    const raw = localStorage.getItem(this.USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }
}
