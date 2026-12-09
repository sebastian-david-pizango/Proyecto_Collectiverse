import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { API_URL } from './api';
import {
  ApiPublication, ModerationStatus, Product, Publication, PublicationFilter, PublicationRequest, PublicationType,
  PublicationUpdateRequest,
} from './models';
import { ProductService } from './product.service';

export interface PublicationsWithProducts {
  publications: Publication[];
  products: Map<number, Product>;
}

@Injectable({ providedIn: 'root' })
export class PublicationService {
  private readonly http = inject(HttpClient);
  private readonly productSvc = inject(ProductService);
  private readonly url = `${API_URL}/publication`;

  /**
   * Catálogo público: el backend solo devuelve las publicaciones APROBADAS (y de usuarios no baneados),
   * las más recientes primero. Los filtros (F02) y el orden los resuelve el backend.
   */
  loadAll(filter: PublicationFilter = {}): Observable<PublicationsWithProducts> {
    return this.withProducts(this.http.get<ApiPublication[]>(this.url, { params: this.toParams(filter) }));
  }

  /** Mis publicaciones, en cualquier estado de moderación (requiere sesión). */
  loadMine(): Observable<PublicationsWithProducts> {
    return this.withProducts(this.http.get<ApiPublication[]>(`${this.url}/mine`));
  }

  /** Una publicación; si no está aprobada solo la ve su dueño o un administrador. */
  get(id: number): Observable<ApiPublication> {
    return this.http.get<ApiPublication>(`${this.url}/${id}`);
  }

  /** POST /api/publication: queda PENDIENTE de moderación. El dueño sale de la sesión. */
  create(body: PublicationRequest): Observable<ApiPublication> {
    return this.http.post<ApiPublication>(this.url, body);
  }

  /** PUT /api/publication/{id}: solo el dueño; vuelve a quedar PENDIENTE. */
  update(id: number, body: PublicationUpdateRequest): Observable<ApiPublication> {
    return this.http.put<ApiPublication>(`${this.url}/${id}`, body);
  }

  /** Cruza publicaciones con productos para tener nombre y categoría (el backend solo manda ids). */
  toPublications(pubs: ApiPublication[], products: Map<number, Product>): Publication[] {
    return pubs.map<Publication>(p => ({
      ...p,
      type: p.type as PublicationType,
      moderationStatus: p.moderationStatus as ModerationStatus,
      productName: products.get(p.idProduct)?.name ?? `Producto #${p.idProduct}`,
      categoryName: products.get(p.idProduct)?.categoryName ?? '—',
    }));
  }

  /** Solo envía los filtros con valor: un parámetro vacío no filtra. */
  private toParams(f: PublicationFilter): HttpParams {
    let params = new HttpParams();
    const q = f.q?.trim();
    if (q) params = params.set('q', q);
    const username = f.username?.trim();
    if (username) params = params.set('username', username);
    if (f.type) params = params.set('type', f.type);
    if (f.categoryId != null) params = params.set('categoryId', f.categoryId);
    if (f.minPrice != null) params = params.set('minPrice', f.minPrice);
    if (f.maxPrice != null) params = params.set('maxPrice', f.maxPrice);
    if (f.sort && f.sort !== 'recientes') params = params.set('sort', f.sort);
    return params;
  }

  private withProducts(pubs$: Observable<ApiPublication[]>): Observable<PublicationsWithProducts> {
    return forkJoin({ pubs: pubs$, products: this.productSvc.mapById() }).pipe(
      map(({ pubs, products }) => ({ products, publications: this.toPublications(pubs, products) })),
    );
  }
}