import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api';
import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { Category, Product, Publication, PublicationFilter, PublicationSort, PublicationType } from '../../core/models';
import { PublicationService } from '../../core/publication.service';
import { PublicationCard } from '../../shared/publication-card/publication-card';

@Component({
  selector: 'app-publicaciones',
  imports: [RouterLink, PublicationCard],
  templateUrl: './publicaciones.html',
})
export class PublicacionesPage {
  private readonly pubSvc = inject(PublicationService);
  private readonly catalog = inject(CatalogService);
  protected readonly auth = inject(AuthService);

  /**
   * F02: el backend devuelve el catálogo ya filtrado y ordenado (las más recientes primero);
   * esta página solo arma los filtros y los envía.
   */
  protected readonly publications = signal<Publication[]>([]);
  protected readonly products = signal<Map<number, Product>>(new Map());
  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly warning = signal<string | null>(null);

  // Valores del formulario (se aplican al pulsar "Buscar"; los desplegables se aplican al elegir)
  protected readonly q = signal(''); // F04: texto libre (nombre del producto, título o descripción)
  protected readonly username = signal('');
  protected readonly categoryId = signal<number | null>(null);
  protected readonly typeFilter = signal<'' | PublicationType>('');
  protected readonly minPrice = signal('');
  protected readonly maxPrice = signal('');
  protected readonly sort = signal<PublicationSort>('recientes');

  /** true si hay algún filtro aplicado: cambia el mensaje cuando no hay resultados. */
  private readonly filtered = signal(false);
  /** Texto buscado en la última consulta (para mostrarlo junto al conteo de resultados). */
  protected readonly searchedText = signal('');
  protected readonly emptyMessage = computed(() => {
    const text = this.searchedText();
    if (text) return `Ninguna publicación coincide con "${text}" y los filtros elegidos.`;
    return this.filtered() ? 'Ninguna publicación coincide con esos filtros.' : 'Todavía no hay publicaciones.';
  });

  constructor() {
    this.catalog.listCategories().subscribe({
      next: list => this.categories.set(list.filter(c => c.status !== false)),
      error: () => { /* el filtro de categoría simplemente queda sin opciones */ },
    });
    this.load();
  }

  /** Pide el catálogo al backend con los filtros actuales. */
  protected load(): void {
    const filter = this.buildFilter();
    if (!filter) return; // precios inválidos: ya se mostró el aviso
    this.loading.set(true);
    this.error.set(null);
    this.pubSvc.loadAll(filter).subscribe({
      next: ({ publications, products }) => {
        this.publications.set(publications.filter(p => p.status));
        this.products.set(products);
        this.filtered.set(this.hasFilters(filter));
        this.searchedText.set(filter.q?.trim() ?? '');
        this.loading.set(false);
      },
      error: err => {
        this.error.set(errorMessage(err));
        this.publications.set([]);
        this.loading.set(false);
      },
    });
  }

  protected onSearch(event: Event): void {
    event.preventDefault();
    this.load();
  }

  protected onCategory(value: string): void {
    this.categoryId.set(value === '' ? null : Number(value));
    this.load();
  }

  protected onTypeFilter(value: string): void {
    this.typeFilter.set(value as '' | PublicationType);
    this.load();
  }

  protected onSort(value: string): void {
    this.sort.set(value as PublicationSort);
    this.load();
  }

  protected clearFilters(): void {
    this.q.set('');
    this.username.set('');
    this.categoryId.set(null);
    this.typeFilter.set('');
    this.minPrice.set('');
    this.maxPrice.set('');
    this.sort.set('recientes');
    this.warning.set(null);
    this.load();
  }

  /** Convierte el formulario en filtro; devuelve null (y avisa) si el rango de precios no es válido. */
  private buildFilter(): PublicationFilter | null {
    const min = this.parsePrice(this.minPrice());
    const max = this.parsePrice(this.maxPrice());
    this.warning.set(null);
    if (Number.isNaN(min) || Number.isNaN(max)) {
      this.warning.set('Los precios deben ser números mayores o iguales a 0.');
      return null;
    }
    if (min !== null && max !== null && min > max) {
      this.warning.set('El precio mínimo no puede ser mayor que el máximo.');
      return null;
    }
    return {
      q: this.q(),
      username: this.username(),
      categoryId: this.categoryId(),
      type: this.typeFilter(),
      minPrice: min,
      maxPrice: max,
      sort: this.sort(),
    };
  }

  /** '' -> null (sin filtro), número válido -> número, cualquier otra cosa -> NaN. */
  private parsePrice(raw: string): number | null {
    const text = raw.trim();
    if (text === '') return null;
    const n = Number(text);
    return Number.isFinite(n) && n >= 0 ? n : NaN;
  }

  private hasFilters(f: PublicationFilter): boolean {
    return !!(f.q?.trim() || f.username?.trim() || f.categoryId != null || f.type || f.minPrice != null || f.maxPrice != null);
  }
}