import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, switchMap, tap } from 'rxjs';
import { API_URL } from './api';
import { CaptchaChallenge, User } from './models';

interface Session { username: string; token: string; roles: string[]; }

/**
 * Autenticación HTTP Basic contra Spring Security (el backend es stateless).
 * Guarda "usuario:clave" en base64 en sessionStorage (se borra al cerrar la pestaña) y el
 * interceptor lo agrega a cada petición.
 *
 * F01: el login y el registro exigen resolver un CAPTCHA. El login se valida con POST /api/auth/login
 * (CAPTCHA + credenciales); después la sesión sigue funcionando con HTTP Basic como siempre.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly KEY = 'collectiverse.session';

  private readonly _session = signal<Session | null>(this.restore());
  readonly username = computed(() => this._session()?.username ?? null);
  readonly isLoggedIn = computed(() => this._session() !== null);
  readonly roles = computed(() => this._session()?.roles ?? []);
  /** true si el usuario tiene ROLE_ADMIN (ve el panel de administración en vez de la vista de usuario) */
  readonly isAdmin = computed(() => this.roles().includes('ADMIN'));

  /** Aviso para mostrar en la pantalla de acceso cuando el sistema cierra la sesión (ej. cuenta baneada). */
  readonly notice = signal<string | null>(null);

  /** Valor del header Authorization, o null si no hay sesión. */
  authHeader(): string | null {
    const s = this._session();
    return s ? `Basic ${s.token}` : null;
  }

  /** F01: pide un CAPTCHA nuevo (imagen + id). Cada desafío es de un solo uso y caduca a los 2 minutos. */
  captcha(): Observable<CaptchaChallenge> {
    return this.http.get<CaptchaChallenge>(`${API_URL}/auth/captcha`);
  }

  /** F01: valida CAPTCHA + credenciales en POST /api/auth/login; si son válidos inicia la sesión. */
  login(username: string, password: string, captchaId: string, captchaAnswer: string): Observable<User> {
    const user = username.trim();
    return this.http
      .post<{ username: string; roles: string[] | string }>(`${API_URL}/auth/login`, {
        username: user, password, captchaId, captchaAnswer,
      })
      .pipe(
        map(me => this.toUser(me)),
        tap(u => this.save({ username: u.username, token: this.encode(`${user}:${password}`), roles: u.roles })),
      );
  }

  /** POST /api/auth/register (siempre rol USER, con CAPTCHA) y luego inicia la sesión. */
  register(username: string, password: string, captchaId: string, captchaAnswer: string): Observable<User> {
    const user = username.trim();
    return this.http
      .post<{ username: string }>(`${API_URL}/auth/register`, { username: user, password, captchaId, captchaAnswer })
      .pipe(switchMap(() => this.startBasicSession(user, password)));
  }

  /**
   * Inicia sesión verificando con GET /api/me, sin pedir otro CAPTCHA. Solo se usa justo después de
   * registrarse: el CAPTCHA ya se resolvió en el registro y la contraseña acaba de crearse.
   */
  private startBasicSession(user: string, password: string): Observable<User> {
    const token = this.encode(`${user}:${password}`);
    return this.http
      .get<{ username: string; roles: string }>(`${API_URL}/me`, {
        headers: { Authorization: `Basic ${token}` }, // explícito: el interceptor no lo pisa
      })
      .pipe(
        map(me => this.toUser(me)),
        tap(u => this.save({ username: u.username, token, roles: u.roles })),
      );
  }

  /** GET /api/me con la sesión actual. */
  me(): Observable<User> {
    return this.http
      .get<{ username: string; roles: string }>(`${API_URL}/me`)
      .pipe(map(me => this.toUser(me)));
  }

  logout(notice: string | null = null): void {
    this.notice.set(notice);
    try { sessionStorage.removeItem(this.KEY); } catch { /* ignorar */ }
    this._session.set(null);
  }

  // /api/me devuelve roles como "[ROLE_USER, ROLE_ADMIN]" (texto) y /api/auth/login como lista ["ROLE_USER"]
  private toUser(me: { username: string; roles: string[] | string }): User {
    const raw = Array.isArray(me.roles) ? me.roles : String(me.roles ?? '').replace(/[\[\]]/g, '').split(',');
    const roles = raw.map(r => r.trim().replace(/^ROLE_/, '')).filter(Boolean);
    return { username: me.username, roles };
  }

  // btoa solo admite Latin-1: se codifica en UTF-8 primero (contraseñas con tildes, ñ, etc.)
  private encode(text: string): string {
    const bytes = new TextEncoder().encode(text);
    return btoa(String.fromCharCode(...bytes));
  }

  private save(s: Session): void {
    try { sessionStorage.setItem(this.KEY, JSON.stringify(s)); } catch { /* solo en memoria */ }
    this.notice.set(null);
    this._session.set(s);
  }

  private restore(): Session | null {
    try {
      const raw = sessionStorage.getItem(this.KEY);
      if (!raw) return null;
      const s = JSON.parse(raw) as Session;
      return { ...s, roles: Array.isArray(s.roles) ? s.roles : [] };
    } catch { return null; }
  }
}
