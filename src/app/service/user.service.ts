import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, tap, throwError, Observable, BehaviorSubject, map } from 'rxjs';

import { environment } from '../environments/environment';

import { User, UserExtended, AuthError, AuthErrorCode, LoginResponse } from 'src/app/types/user.types';

const STORAGE_KEY = 'currentUser';

const DEFAULT_MESSAGES: Record<AuthErrorCode, string> = {
  INVALID_CREDENTIALS: 'Invalid username or password',
  USER_NOT_FOUND: 'User not found',
  INVALID_USER_DATA: 'Invalid user data',
  SERVER_ERROR: 'Server error occurred',
  NETWORK_ERROR: 'Network error occurred',
  UNAUTHORIZED: 'You do not have access to this platform',
  FORBIDDEN: 'Access forbidden',
};

@Injectable({
  providedIn: 'root',
})
export class UserService {
  readonly USER_API = environment.endpoints.authorize.baseV1 + '/users';

  private currentUserSubject = new BehaviorSubject<UserExtended | null>(this.loadStoredUser());
  readonly currentUser$: Observable<UserExtended | null> = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  /* ===================== SESSION ===================== */

  private loadStoredUser(): UserExtended | null {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as UserExtended) : null;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }

  setCurrentUser(user: UserExtended | null): void {
    if (!user) {
      this.clearCurrentUser();
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  clearCurrentUser(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.currentUserSubject.next(null);
  }

  getCurrentUser(): UserExtended | null {
    return this.currentUserSubject.value;
  }

  verifyCurrentUser(): void {
    const user = this.getCurrentUser();
    if (!user) return;

    this.getUserByID(user.ID).subscribe({
      next: (fresh) => this.setCurrentUser(fresh),
      error: (err: HttpErrorResponse) => {
        if (err.status === 404) this.clearCurrentUser();
      },
    });
  }

  /* ===================== USERS ===================== */

  getUserByID(id: string): Observable<UserExtended> {
    return this.http.get<UserExtended>(`${this.USER_API}/${id}`);
  }

  getPublicUserByID(id: string): Observable<UserExtended> {
    return this.http.get<UserExtended>(`${this.USER_API}/public/${id}`);
  }

  /* ===================== LOGIN ===================== */

  loginUser(username: string, password: string): Observable<LoginResponse> {
    const name = username?.trim() ?? '';
    const isGuest = name === 'GuestUser';

    if (!isGuest && (!name || !password?.trim())) {
      return throwError(() =>
        this.createAuthError('INVALID_CREDENTIALS', 'Username and password are required'),
      );
    }

    return this.http
      .post<LoginResponse>(`${this.USER_API}/login`, {
        Username: name,
        Password: isGuest ? '' : password,
      })
      .pipe(
        tap((res) => {
          if (!res?.user) {
            throw this.createAuthError('USER_NOT_FOUND', 'User not found in response');
          }
          if (!res.user.ID || !res.user.Username) {
            throw this.createAuthError('INVALID_USER_DATA', 'Invalid user data received');
          }
          this.setCurrentUser(res.user);
        }),
        catchError((err: HttpErrorResponse | AuthError) => {
          if (this.isAuthError(err)) return throwError(() => err);
          const code = this.mapHttpErrorToCode(err);
          const message = err.error?.message ?? DEFAULT_MESSAGES[code];
          return throwError(() => this.createAuthError(code, message));
        }),
      );
  }

  updateUser(id: string, changes: Partial<User>): Observable<UserExtended> {
    return this.http
      .put<{ success: boolean; user: UserExtended }>(`${this.USER_API}/${id}`, changes)
      .pipe(map(res => res.user));
  }

  createUser(user: Partial<User>): Observable<UserExtended> {
    return this.http
      .post<{ success: boolean; user: UserExtended }>(this.USER_API, user)
      .pipe(map(res => res.user));
  }

  uploadAvatar(file: File): Observable<{ filename: string }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ filename: string }>(environment.endpoints.authorize.data, form);
  }

  /* ===================== ERRORS ===================== */

  private createAuthError(code: AuthErrorCode, message: string): AuthError {
    return { success: false, code, message, name: 'AuthError' } as AuthError;
  }

  private isAuthError(err: unknown): err is AuthError {
    return !!err && typeof err === 'object' && 'code' in err && 'success' in err;
  }

  private mapHttpErrorToCode(err: HttpErrorResponse): AuthErrorCode {
    if (err.status === 0) return 'NETWORK_ERROR';
    if (err.status === 401) return 'UNAUTHORIZED';
    if (err.status === 403) return 'FORBIDDEN';
    if (err.status === 404) return 'USER_NOT_FOUND';

    const serverCode = err.error?.code;
    return serverCode in DEFAULT_MESSAGES ? (serverCode as AuthErrorCode) : 'SERVER_ERROR';
  }
}
