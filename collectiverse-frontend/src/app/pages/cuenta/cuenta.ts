import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { errorMessage } from '../../core/api';
import { AuthService } from '../../core/auth.service';
import { CaptchaChallenge, Product, Publication, User } from '../../core/models';
import { PublicationService } from '../../core/publication.service';
import { PublicationCard } from '../../shared/publication-card/publication-card';

/** Login / Registro / Perfil en una sola pantalla (autenticación HTTP Basic real + CAPTCHA en login y registro, F01). */
@Component({
  selector: 'app-cuenta',
  imports: [ReactiveFormsModule, RouterLink, PublicationCard],
  templateUrl: './cuenta.html',
})
export class CuentaPage {
  protected readonly auth = inject(AuthService);
  private readonly pubSvc = inject(PublicationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(NonNullableFormBuilder);

  // ---- Login / Registro ----
  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  // F01: el CAPTCHA tiene 5 caracteres (letras y números)
  protected readonly loginForm = this.fb.group({
    username: ['', [Validators.required, Validators.maxLength(50)]],
    password: ['', Validators.required],
    captcha: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(5)]],
  });

  // Mismas reglas que AuthController: username (máx. 50) y password (mín. 6)
  protected readonly registerForm = this.fb.group({
    username: ['', [Validators.required, Validators.maxLength(50), Validators.pattern(/^[A-Za-z0-9._-]+$/)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
    captcha: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(5)]],
  });

  // ---- CAPTCHA (F01) ----
  protected readonly captcha = signal<CaptchaChallenge | null>(null);
  protected readonly captchaLoading = signal(false);
  protected readonly captchaError = signal(false);

  // ---- Perfil ----
  protected readonly user = signal<User | null>(null);
  protected readonly myPublications = signal<Publication[]>([]);
  protected readonly products = signal<Map<number, Product>>(new Map());
  protected readonly profileLoading = signal(false);
  protected readonly profileError = signal<string | null>(null);
  /** Llega con ?publicada=1 tras crear una publicación */
  protected readonly justPublished = this.route.snapshot.queryParamMap.get('publicada') === '1';

  constructor() {
    if (this.auth.isLoggedIn()) this.loadProfile();
    else this.refreshCaptcha();
  }

  protected setMode(m: 'login' | 'register'): void {
    this.mode.set(m);
    this.error.set(null);
    this.refreshCaptcha();
  }

  /** Pide un CAPTCHA nuevo y limpia lo escrito. Se llama al abrir, al cambiar de pestaña y tras cada intento fallido. */
  protected refreshCaptcha(): void {
    this.loginForm.controls.captcha.reset('');
    this.registerForm.controls.captcha.reset('');
    this.captcha.set(null);
    this.captchaError.set(false);
    this.captchaLoading.set(true);
    this.auth.captcha().subscribe({
      next: c => { this.captcha.set(c); this.captchaLoading.set(false); },
      error: () => { this.captchaError.set(true); this.captchaLoading.set(false); },
    });
  }

  protected login(): void {
    this.error.set(null);
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    const challenge = this.captcha();
    if (!challenge) { this.error.set('Espera a que cargue el CAPTCHA o pide uno nuevo.'); return; }
    const { username, password, captcha } = this.loginForm.getRawValue();
    this.busy.set(true);
    this.auth.login(username, password, challenge.id, captcha).subscribe({
      next: () => this.afterSession(),
      error: err => this.fail(err),
    });
  }

  protected register(): void {
    this.error.set(null);
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }
    const challenge = this.captcha();
    if (!challenge) { this.error.set('Espera a que cargue el CAPTCHA o pide uno nuevo.'); return; }
    const { username, password, captcha } = this.registerForm.getRawValue();
    this.busy.set(true);
    this.auth.register(username, password, challenge.id, captcha).subscribe({
      next: () => this.afterSession(),
      error: err => this.fail(err),
    });
  }

  private fail(err: unknown): void {
    this.busy.set(false);
    // El backend responde un mensaje claro: credenciales incorrectas o "cuenta suspendida"
    this.error.set(errorMessage(err));
    // El CAPTCHA es de un solo uso: tras cualquier fallo hay que resolver uno nuevo
    this.refreshCaptcha();
  }

  private afterSession(): void {
    this.busy.set(false);
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (this.auth.isAdmin() && !(returnUrl && returnUrl.startsWith('/admin'))) {
      this.router.navigate(['/admin/moderacion']); // los administradores tienen su propia ventana
      return;
    }
    if (returnUrl && returnUrl.startsWith('/')) {
      this.router.navigateByUrl(returnUrl);
      return;
    }
    this.loadProfile();
  }

  protected loadProfile(): void {
    const me = this.auth.username();
    if (!me) return;
    this.profileLoading.set(true);
    this.profileError.set(null);

    forkJoin({ user: this.auth.me(), data: this.pubSvc.loadMine() }).subscribe({
      next: ({ user, data }) => {
        this.user.set(user);
        this.myPublications.set(data.publications);
        this.products.set(data.products);
        this.profileLoading.set(false);
      },
      error: err => {
        this.profileError.set(errorMessage(err));
        this.profileLoading.set(false);
      },
    });
  }

  protected logout(): void {
    this.auth.logout();
    this.user.set(null);
    this.myPublications.set([]);
    this.loginForm.reset();
    this.registerForm.reset();
    this.mode.set('login');
    this.refreshCaptcha();
  }

  protected invalid(form: 'login' | 'register', name: string): boolean {
    const c = (form === 'login' ? this.loginForm : this.registerForm).get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }
}
