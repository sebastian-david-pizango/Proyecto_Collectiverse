import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { errorMessage } from '../../../core/api';
import { AdminService } from '../../../core/admin.service';
import { ApiPublication, ModerationStatus, Product, Publication } from '../../../core/models';
import { PublicationCard } from '../../../shared/publication-card/publication-card';

/** F07: el administrador revisa las publicaciones nuevas o editadas y las aprueba o rechaza (con motivo). */
@Component({
  selector: 'app-moderacion',
  imports: [FormsModule, PublicationCard],
  templateUrl: './moderacion.html',
})
export class ModeracionPage {
  private readonly admin = inject(AdminService);

  protected readonly tabs: { key: ModerationStatus; label: string }[] = [
    { key: 'PENDIENTE', label: 'Pendientes' },
    { key: 'APROBADA', label: 'Aprobadas' },
    { key: 'RECHAZADA', label: 'Rechazadas' },
  ];

  private readonly all = signal<Publication[]>([]);
  protected readonly products = signal<Map<number, Product>>(new Map());
  protected readonly tab = signal<ModerationStatus>('PENDIENTE');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  // Estado de la acción en curso
  protected readonly busyId = signal<number | null>(null);
  protected readonly rejectingId = signal<number | null>(null);
  protected rejectReason = '';

  protected readonly visible = computed(() => {
    const t = this.tab();
    const list = this.all().filter(p => p.moderationStatus === t);
    // Pendientes: las más antiguas primero. Resto: las más recientes primero.
    return t === 'PENDIENTE'
      ? [...list].sort((a, b) => a.date.localeCompare(b.date))
      : [...list].sort((a, b) => b.date.localeCompare(a.date));
  });

  protected readonly counts = computed(() => {
    const c: Record<string, number> = { PENDIENTE: 0, APROBADA: 0, RECHAZADA: 0 };
    this.all().forEach(p => c[p.moderationStatus]++);
    return c;
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin.publications().subscribe({
      next: ({ publications, products }) => {
        this.all.set(publications);
        this.products.set(products);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  protected setTab(t: ModerationStatus): void {
    this.tab.set(t);
    this.cancelReject();
  }

  protected approve(p: Publication): void {
    this.busyId.set(p.id);
    this.error.set(null);
    this.admin.approve(p.id).subscribe({
      next: res => this.applyResult(res),
      error: err => this.fail(err),
    });
  }

  protected startReject(p: Publication): void {
    this.rejectingId.set(p.id);
    this.rejectReason = '';
    this.error.set(null);
  }

  protected cancelReject(): void {
    this.rejectingId.set(null);
    this.rejectReason = '';
  }

  protected confirmReject(p: Publication): void {
    const reason = this.rejectReason.trim();
    if (!reason) {
      this.error.set('Escribe el motivo del rechazo: el usuario lo verá en su publicación');
      return;
    }
    this.busyId.set(p.id);
    this.error.set(null);
    this.admin.reject(p.id, reason).subscribe({
      next: res => {
        this.applyResult(res);
        this.cancelReject();
      },
      error: err => this.fail(err),
    });
  }

  /** Actualiza solo la publicación moderada, sin volver a pedir toda la lista. */
  private applyResult(res: ApiPublication): void {
    this.all.update(list =>
      list.map(p =>
        p.id === res.id
          ? {
              ...p,
              moderationStatus: res.moderationStatus as ModerationStatus,
              moderationReason: res.moderationReason,
              moderatedBy: res.moderatedBy,
              moderatedAt: res.moderatedAt,
            }
          : p,
      ),
    );
    this.busyId.set(null);
  }

  private fail(err: unknown): void {
    this.busyId.set(null);
    this.error.set(errorMessage(err));
  }
}
