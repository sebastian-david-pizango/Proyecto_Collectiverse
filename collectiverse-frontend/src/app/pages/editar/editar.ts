import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api';
import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { ApiPublication, Category, Collection } from '../../core/models';
import { PublicationService } from '../../core/publication.service';

type ImageGroup = FormGroup<{ url: FormControl<string> }>;
type ExchangeGroup = FormGroup<{
  requestedName: FormControl<string>;
  description: FormControl<string>;
  quantity: FormControl<number>;
}>;
type Field = 'categoryId' | 'name' | 'stock' | 'price' | 'title' | 'description';

/** Edita toda la publicación propia (producto + publicación + intercambios). Al guardar vuelve a moderación (F07). */
@Component({
  selector: 'app-editar',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './editar.html',
})
export class EditarPage {
  private readonly pubSvc = inject(PublicationService);
  private readonly catalogSvc = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);

  protected readonly publication = signal<ApiPublication | null>(null);
  protected readonly categories = signal<Category[]>([]);
  protected readonly collections = signal<Collection[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  private readonly id = Number(this.route.snapshot.paramMap.get('id'));

  protected readonly form = this.fb.group({
    // Producto
    categoryId: new FormControl<number | null>(null, Validators.required),
    collectionId: new FormControl<number | null>(null),
    name: ['', [Validators.required, Validators.maxLength(100)]],
    stock: [0, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
    price: [0, [Validators.required, Validators.min(0)]],
    images: this.fb.array<ImageGroup>([]),
    // Publicación
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(255)],
    exchanges: this.fb.array<ExchangeGroup>([]),
  });

  private readonly selectedCategory = toSignal(this.form.controls.categoryId.valueChanges, { initialValue: null });
  protected readonly collectionsOfCategory = computed(() =>
    this.collections().filter(c => c.idCategory === this.selectedCategory()),
  );

  constructor() {
    this.catalogSvc.listCategories().subscribe({
      next: c => this.categories.set(c.filter(x => x.status)),
      error: err => this.formError.set(errorMessage(err)),
    });
    this.catalogSvc.listCollections().subscribe({
      next: c => this.collections.set(c.filter(x => x.status)),
      error: err => this.formError.set(errorMessage(err)),
    });

    this.pubSvc.get(this.id).subscribe({
      next: p => {
        if (p.username !== this.auth.username()) {
          this.loadError.set('Solo puedes editar tus propias publicaciones');
        } else {
          this.publication.set(p);
          this.form.patchValue({
            categoryId: p.idCategory,
            collectionId: p.idCollection,
            name: p.productName,
            stock: p.stock,
            price: p.price,
            title: p.title,
            description: p.description ?? '',
          });
          p.images.forEach(img => this.addImage(img.url));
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

  protected get images(): FormArray<ImageGroup> { return this.form.controls.images; }
  protected get exchanges(): FormArray<ExchangeGroup> { return this.form.controls.exchanges; }
  protected get isExchange(): boolean { return this.publication()?.type === 'INTERCAMBIO'; }

  // ---------- Formulario dinámico ----------
  protected onCategoryChange(): void {
    this.form.controls.collectionId.setValue(null); // la colección debe pertenecer a la categoría
  }

  protected addImage(url = ''): void {
    this.images.push(
      this.fb.group({
        url: [url, [Validators.required, Validators.maxLength(255), Validators.pattern(/^https?:\/\/.+/i)]],
      }),
    );
  }

  protected removeImage(i: number): void { this.images.removeAt(i); }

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

  protected invalid(name: Field): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  // ---------- Envío: un solo PUT que actualiza producto, imágenes, publicación e intercambios ----------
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
    const p = this.publication()!;
    this.saving.set(true);
    this.pubSvc
      .update(this.id, {
        title: v.title.trim(),
        description: v.description.trim(),
        state: p.state, // el estado no se edita en pantalla: se conserva el actual
        productName: v.name.trim(),
        price: v.price,
        stock: v.stock,
        idCategory: v.categoryId!,
        idCollection: v.collectionId,
        images: v.images.map((img, i) => ({ url: img.url.trim(), order: i + 1 })),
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
