import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, map, of, switchMap, take, tap } from 'rxjs';
import { errorMessage } from '../../core/api';
import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { ApiProduct, Category, Collection, PublicationDraft, PublicationType } from '../../core/models';
import { ProductService } from '../../core/product.service';
import { PublicationService } from '../../core/publication.service';

type ImageGroup = FormGroup<{ url: FormControl<string> }>;
type ExchangeGroup = FormGroup<{
  requestedName: FormControl<string>;
  description: FormControl<string>;
  quantity: FormControl<number>;
}>;
type Field = 'categoryId' | 'name' | 'stock' | 'price' | 'title' | 'description';

@Component({
  selector: 'app-publicar',
  imports: [ReactiveFormsModule],
  templateUrl: './publicar.html',
})
export class PublicarPage {
  private readonly catalogSvc = inject(CatalogService);
  private readonly productSvc = inject(ProductService);
  private readonly pubSvc = inject(PublicationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);

  protected readonly categories = signal<Category[]>([]);
  protected readonly collections = signal<Collection[]>([]);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  /** F05: si la ruta trae ?draft=ID, estamos editando ese borrador. */
  protected readonly draftId = signal<number | null>(null);
  protected readonly isEditingDraft = computed(() => this.draftId() !== null);

  /** Si el producto (o sus imágenes) ya se crearon pero la publicación falló, se reutilizan al reintentar. */
  private createdProduct: ApiProduct | null = null;
  private imagesSaved = false;

  protected readonly form = this.fb.group({
    // Producto
    categoryId: new FormControl<number | null>(null, Validators.required),
    collectionId: new FormControl<number | null>(null),
    name: ['', [Validators.required, Validators.maxLength(100)]],
    stock: [1, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
    price: [0, [Validators.required, Validators.min(0)]],
    images: this.fb.array<ImageGroup>([]),
    // Publicación
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(255)],
    type: this.fb.control<PublicationType>('VENTA'),
    exchanges: this.fb.array<ExchangeGroup>([]),
  });

  private readonly selectedCategory = toSignal(this.form.controls.categoryId.valueChanges, { initialValue: null });
  protected readonly collectionsOfCategory = computed(() =>
    this.collections().filter(c => c.idCategory === this.selectedCategory()),
  );

  constructor() {
    this.catalogSvc.listCategories().subscribe({
      next: c => this.categories.set(c.filter(x => x.status)),
      error: err => this.loadError.set(errorMessage(err)),
    });
    this.catalogSvc.listCollections().subscribe({
      next: c => this.collections.set(c.filter(x => x.status)),
      error: err => this.loadError.set(errorMessage(err)),
    });

    // F05: ¿venimos a editar un borrador?
    this.route.queryParamMap.pipe(take(1)).subscribe(params => {
      const raw = params.get('draft');
      if (!raw) return;
      const id = Number(raw);
      if (!Number.isFinite(id)) return;
      this.draftId.set(id);
      this.loadDraft(id);
    });
  }

  /** Precarga el formulario desde un borrador existente. */
  private loadDraft(id: number): void {
    this.pubSvc.get(id).subscribe({
      next: p => {
        this.form.patchValue({
          categoryId: p.idCategory ?? null,
          collectionId: p.idCollection ?? null,
          name: p.productName ?? '',
          stock: p.stock ?? 1,
          price: p.price ?? 0,
          title: p.title ?? '',
          description: p.description ?? '',
          type: (p.type as PublicationType) ?? 'VENTA',
        });
        // Imágenes
        this.images.clear();
        (p.images ?? []).forEach(img => {
          this.images.push(this.fb.group({ url: [img.url, [Validators.required, Validators.maxLength(255), Validators.pattern(/^https?:\/\/.+/i)]] }));
        });
        // Intercambios
        this.exchanges.clear();
        (p.exchanges ?? []).forEach(ex => {
          this.exchanges.push(this.fb.group({
            requestedName: [ex.requestedName ?? '', [Validators.required, Validators.maxLength(100)]],
            description: [ex.description ?? '', Validators.maxLength(255)],
            quantity: [ex.quantity ?? 1, [Validators.required, Validators.min(1)]],
          }));
        });
        if (this.isExchange && this.exchanges.length === 0) this.addExchange();
      },
      error: err => this.loadError.set(errorMessage(err)),
    });
  }

  protected get images(): FormArray<ImageGroup> { return this.form.controls.images; }
  protected get exchanges(): FormArray<ExchangeGroup> { return this.form.controls.exchanges; }
  protected get isExchange(): boolean { return this.form.controls.type.value === 'INTERCAMBIO'; }

  // ---------- Formulario dinámico ----------
  protected onCategoryChange(): void {
    this.form.controls.collectionId.setValue(null);
  }

  protected addImage(): void {
    this.images.push(
      this.fb.group({
        url: ['', [Validators.required, Validators.maxLength(255), Validators.pattern(/^https?:\/\/.+/i)]],
      }),
    );
  }

  protected removeImage(i: number): void { this.images.removeAt(i); }

  protected onTypeChange(): void {
    if (this.isExchange && this.exchanges.length === 0) this.addExchange();
    if (!this.isExchange) this.exchanges.clear();
  }

  protected addExchange(): void {
    this.exchanges.push(
      this.fb.group({
        requestedName: ['', [Validators.required, Validators.maxLength(100)]],
        description: ['', Validators.maxLength(255)],
        quantity: [1, [Validators.required, Validators.min(1)]],
      }),
    );
  }

  protected removeExchange(i: number): void { this.exchanges.removeAt(i); }

  // ---------- Envío público: 1) producto 2) imágenes 3) publicación ----------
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
    const urls = v.images.map(img => img.url.trim());
    this.saving.set(true);

    const product$: Observable<ApiProduct | null> = this.createdProduct
      ? of(this.createdProduct)
      : this.productSvc
          .create({
            idCategory: v.categoryId!,
            idCollection: v.collectionId,
            name: v.name.trim(),
            stock: v.stock,
            price: v.price,
          })
          .pipe(tap((p: ApiProduct) => (this.createdProduct = p)));

    product$
      .pipe(
        switchMap((product: ApiProduct | null) =>
          this.imagesSaved || urls.length === 0 || !product
            ? of(product)
            : this.productSvc.addImages(product.id, urls).pipe(
                tap(() => (this.imagesSaved = true)),
                map(() => product),
              ),
        ),
        switchMap((product: ApiProduct | null) => {
          const payload = {
            idProduct: product!.id, // En submit() siempre hay producto (form.valid)
            title: v.title.trim(),
            description: v.description.trim(),
            type: v.type,
            state: 'ACTIVA',
            exchanges:
              v.type === 'INTERCAMBIO'
                ? v.exchanges.map(x => ({
                    requestedName: x.requestedName.trim(),
                    description: x.description.trim(),
                    quantity: x.quantity,
                  }))
                : [],
          };
          // F05: si estamos editando un borrador, lo enviamos a moderación; si no, creamos normal
          return this.draftId() !== null
            ? this.pubSvc.submitDraft(this.draftId()!, payload)
            : this.pubSvc.create(payload);
        }),
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.createdProduct = null;
          this.imagesSaved = false;
          this.router.navigate(['/cuenta'], { queryParams: { publicada: 1 } });
        },
        error: err => {
          this.saving.set(false);
          const msg = errorMessage(err);
          this.formError.set(
            this.createdProduct
              ? `El producto se registró (id ${this.createdProduct.id}) pero el proceso no terminó: ${msg}. Pulsa "Publicar" para reintentar.`
              : msg,
          );
        },
      });
  }

  // ---------- F05: Guardar como borrador ----------
  protected saveDraft(): void {
    this.formError.set(null);
    const v = this.form.getRawValue();
    this.saving.set(true);

    // Creamos el producto SIEMPRE, aunque falten datos (usamos valores por defecto)
    const product$ = this.createdProduct
      ? of(this.createdProduct)
      : this.productSvc.create({
          idCategory: v.categoryId ?? 1, // Pon 1 o el ID de una categoría que sepas que existe
          idCollection: v.collectionId,
          name: v.name.trim() || 'Producto borrador',
          stock: v.stock || 1,
          price: v.price || 0,
        }).pipe(tap(p => (this.createdProduct = p)));

    product$
      .pipe(
        switchMap((product) => {
          const urls = v.images.map(i => i.url.trim()).filter(Boolean);
          if (this.imagesSaved || urls.length === 0) return of(product);
          return this.productSvc.addImages(product.id, urls).pipe(
            tap(() => (this.imagesSaved = true)),
            map(() => product),
          );
        }),
        switchMap((product) => {
          const body: PublicationDraft = {
            idProduct: product.id, // Ya no enviamos null, enviamos el ID del producto creado
            title: v.title.trim() || 'Sin título',
            description: v.description.trim() || '',
            type: v.type || 'VENTA',
            state: 'ACTIVA',
            exchanges: v.type === 'INTERCAMBIO'
              ? v.exchanges.map(x => ({
                  requestedName: x.requestedName.trim() || 'Artículo',
                  description: x.description.trim() || '',
                  quantity: x.quantity || 1,
                }))
              : null,
          };
          return this.draftId() !== null
            ? this.pubSvc.updateDraft(this.draftId()!, body)
            : this.pubSvc.createDraft(body);
        }),
      )
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.createdProduct = null;
          this.imagesSaved = false;
          this.router.navigate(['/cuenta'], { queryParams: { borrador: 1 } });
        },
        error: err => {
          this.saving.set(false);
          this.formError.set(errorMessage(err));
        },
      });
  }

  protected invalid(name: Field): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }
}