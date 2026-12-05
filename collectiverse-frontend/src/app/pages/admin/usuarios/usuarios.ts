import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Observable } from 'rxjs';
import { errorMessage } from '../../../core/api';
import { AdminService } from '../../../core/admin.service';
import { AuthService } from '../../../core/auth.service';
import { AdminUser } from '../../../core/models';

/** F08: el administrador puede banear/reactivar usuarios y otorgar o quitar el rol de administrador. */
@Component({
  selector: 'app-usuarios',
  imports: [FormsModule, DatePipe],
  templateUrl: './usuarios.html',
})
export class UsuariosPage {
  private readonly admin = inject(AdminService);
  protected readonly auth = inject(AuthService);

  protected readonly users = signal<AdminUser[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly ok = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly busy = signal<string | null>(null);   // username con una acción en curso

  protected readonly banningUser = signal<string | null>(null);
  protected banReason = '';

  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.users().filter(u => !q || u.username.toLowerCase().includes(q));
  });

  protected readonly summary = computed(() => ({
    total: this.users().length,
    banned: this.users().filter(u => !u.enabled).length,
    admins: this.users().filter(u => u.roles.includes('ADMIN')).length,
  }));

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.users().subscribe({
      next: list => {
        this.users.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  protected isAdmin(u: AdminUser): boolean { return u.roles.includes('ADMIN'); }
  protected isMe(u: AdminUser): boolean { return u.username === this.auth.username(); }

  // ---------- Baneo ----------
  protected startBan(u: AdminUser): void {
    this.banningUser.set(u.username);
    this.banReason = '';
    this.error.set(null);
    this.ok.set(null);
  }

  protected cancelBan(): void {
    this.banningUser.set(null);
    this.banReason = '';
  }

  protected confirmBan(u: AdminUser): void {
    const reason = this.banReason.trim();
    if (!reason) {
      this.error.set('Escribe el motivo del baneo');
      return;
    }
    this.run(u, this.admin.ban(u.username, reason), `@${u.username} fue baneado y ya no puede iniciar sesión`, () => this.cancelBan());
  }

  protected unban(u: AdminUser): void {
    this.run(u, this.admin.unban(u.username), `@${u.username} fue reactivado`);
  }

  // ---------- Roles ----------
  protected grantAdmin(u: AdminUser): void {
    if (!confirm(`¿Dar rol de administrador a @${u.username}? Podrá moderar publicaciones y banear usuarios.`)) return;
    this.run(u, this.admin.grantAdmin(u.username), `@${u.username} ahora es administrador`);
  }

  protected revokeAdmin(u: AdminUser): void {
    if (!confirm(`¿Quitar el rol de administrador a @${u.username}?`)) return;
    this.run(u, this.admin.revokeAdmin(u.username), `@${u.username} dejó de ser administrador`);
  }

  /** Ejecuta una acción y reemplaza la fila del usuario con la respuesta del servidor. */
  private run(u: AdminUser, action$: Observable<AdminUser>, successMsg: string, after?: () => void): void {
    this.busy.set(u.username);
    this.error.set(null);
    this.ok.set(null);
    action$.subscribe({
      next: updated => {
        this.users.update(list => list.map(x => (x.username === updated.username ? updated : x)));
        this.ok.set(successMsg);
        this.busy.set(null);
        after?.();
      },
      error: err => {
        this.error.set(errorMessage(err));
        this.busy.set(null);
      },
    });
  }
}
