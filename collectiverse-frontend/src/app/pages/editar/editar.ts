import { Component, inject, signal } from '@angular/core';
import { FormArray, FormGroup, FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api';
import { AuthService } from '../../core/auth.service';
import { ApiPublication } from '../../core/models';
import { PublicationService } from '../../core/publication.service';

type ExchangeGroup = FormGroup<{
  requestedName: FormControl<string>;
  description: FormControl<string>;
  quantity: FormControl<number>;
}>;

/** Edita título, descripción e intercambios de una publicación propia. Al guardar vuelve a moderación (F07). */
@Component({
  selector: 'app-editar',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './editar.html',
})
export class EditarPage {
  private readonly pubSvc = inject(PublicationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);

  protected readonly publication = signal<ApiPublication | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  private readonly id = Number(this.route.snapshot.paramMap.get('id'));

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(255)],
    exchanges: this.fb.array<ExchangeGroup>([]),
  });

  constructor() {
    this.pubSvc.get(this.id).subscribe({
      next: p => {
        if (p.username !== this.auth.username()) {
          this.loadError.set('Solo puedes editar tus propias publicaciones');
        } else {
          this.publication.set(p);
          this.form.patchValue({ title: p.title, description: p.description ?? '' });
          p.exchanges.forEach(x => this.addExchange(x.requestedName, x.description ?? '', x.quantity));
        }
        this.loading.set(false);
      },
      error: err => {
        this.loadError.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  protected get exchanges(): FormArray<ExchangeGroup> { return this.form.controls.exchanges; }
  protected get isExchange(): boolean { return this.publication()?.type === 'INTERCAMBIO'; }

  protected addExchange(requestedName = '', description = '', quantity = 1): void {
    this.exchanges.push(
      this.fb.group({
        requestedName: [requestedName, [Validators.required, Validators.maxLength(100)]],
        description: [description, Validators.maxLength(255)],
        quantity: [quantity, [Validators.required, Validators.min(1)]],
      }),
    );
  }

  protected removeExchange(i: number): void { this.exchanges.removeAt(i); }

  protected invalid(name: 'title' | 'description'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected submit(): void {
    this.formError.set(null);
    if (this.isExchange && this.exchanges.length === 0) {
      this.formError.set('Una publicación de INTERCAMBIO debe incluir al menos un artículo solicitado');
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.pubSvc
      .update(this.id, {
        title: v.title.trim(),
        description: v.description.trim(),
        exchanges: this.isExchange
          ? v.exchanges.map(x => ({ requestedName: x.requestedName.trim(), description: x.description.trim(), quantity: x.quantity }))
          : [],
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.router.navigate(['/cuenta'], { queryParams: { publicada: 1 } }); // vuelve a quedar en revisión
        },
        error: err => {
          this.saving.set(false);
          this.formError.set(errorMessage(err));
        },
      });
  }
}
