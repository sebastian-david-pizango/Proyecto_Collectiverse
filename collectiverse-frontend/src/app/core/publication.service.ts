import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { API_URL } from './api';
import {
  ApiPublication, ModerationStatus, Product, Publication, PublicationFilter, PublicationRequest, PublicationType,
  PublicationUpdateRequest, PublicationDraft,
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

  loadAll(filter: PublicationFilter = {}): Observable<PublicationsWithProducts> {
    return this.withProducts(this.http.get<ApiPublication[]>(this.url, { params: this.toParams(filter) }));
  }

  loadMine(): Observable<PublicationsWithProducts> {
    return this.withProducts(this.http.get<ApiPublication[]>(`${this.url}/mine`));
  }

  get(id: number): Observable<ApiPublication> {
    return this.http.get<ApiPublication>(`${this.url}/${id}`);
  }

  create(body: PublicationRequest): Observable<ApiPublication> {
    return this.http.post<ApiPublication>(this.url, body);
  }

  update(id: number, body: PublicationUpdateRequest): Observable<ApiPublication> {
    return this.http.put<ApiPublication>(`${this.url}/${id}`, body);
  }

  // -------------------------------------------------------------------
  // F05: borradores
  // -------------------------------------------------------------------

  createDraft(body: PublicationDraft): Observable<ApiPublication> {
    return this.http.post<ApiPublication>(`${this.url}/draft`, body);
  }

  updateDraft(id: number, body: PublicationDraft): Observable<ApiPublication> {
    return this.http.put<ApiPublication>(`${this.url}/${id}/draft`, body);
  }

  submitDraft(id: number, body: PublicationRequest): Observable<ApiPublication> {
    return this.http.post<ApiPublication>(`${this.url}/${id}/submit`, body);
  }

  // -------------------------------------------------------------------

  /** Cruza publicaciones con productos para tener nombre y categoría. */
  toPublications(pubs: ApiPublication[], products: Map<number, Product>): Publication[] {
    return pubs.map<Publication>(p => {
      // idProduct puede ser null en un BORRADOR sin producto
      const prod = p.idProduct != null ? products.get(p.idProduct) : undefined;
      return {
        ...p,
        type: p.type as PublicationType,
        moderationStatus: p.moderationStatus as ModerationStatus,
        productName: p.productName ?? prod?.name ?? (p.idProduct != null ? `Producto #${p.idProduct}` : 'Sin producto'),
        categoryName: prod?.categoryName ?? '—',
      };
    });
  }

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