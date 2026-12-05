import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { API_URL } from './api';
import { AdminUser, ApiPublication } from './models';
import { PublicationService, PublicationsWithProducts } from './publication.service';
import { ProductService } from './product.service';

/** Endpoints /api/admin/** (el backend exige ROLE_ADMIN). */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly pubSvc = inject(PublicationService);
  private readonly productSvc = inject(ProductService);
  private readonly url = `${API_URL}/admin`;

  // ---------- F07: moderación ----------

  /** Todas las publicaciones activas (pendientes, aprobadas y rechazadas) con su producto. */
  publications(): Observable<PublicationsWithProducts> {
    return forkJoin({
      pubs: this.http.get<ApiPublication[]>(`${this.url}/publications`),
      products: this.productSvc.mapById(),
    }).pipe(map(({ pubs, products }) => ({ products, publications: this.pubSvc.toPublications(pubs, products) })));
  }

  approve(id: number): Observable<ApiPublication> {
    return this.http.put<ApiPublication>(`${this.url}/publications/${id}/approve`, {});
  }

  reject(id: number, reason: string): Observable<ApiPublication> {
    return this.http.put<ApiPublication>(`${this.url}/publications/${id}/reject`, { reason });
  }

  // ---------- F08: usuarios ----------

  users(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${this.url}/users`);
  }

  ban(username: string, reason: string): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${this.url}/users/${encodeURIComponent(username)}/ban`, { reason });
  }

  unban(username: string): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${this.url}/users/${encodeURIComponent(username)}/unban`, {});
  }

  grantAdmin(username: string): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${this.url}/users/${encodeURIComponent(username)}/grant-admin`, {});
  }

  revokeAdmin(username: string): Observable<AdminUser> {
    return this.http.put<AdminUser>(`${this.url}/users/${encodeURIComponent(username)}/revoke-admin`, {});
  }
}
