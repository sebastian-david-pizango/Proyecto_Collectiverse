import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL } from './api';
import { AuthService } from './auth.service';

/**
 * Agrega Authorization: Basic a cada llamada a la API cuando hay sesión.
 * Si el backend responde 401 con una sesión activa (credenciales ya inválidas), la cierra.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_URL) || req.headers.has('Authorization')) return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);
  const header = auth.authHeader();
  const outgoing = header ? req.clone({ setHeaders: { Authorization: header } }) : req;

  return next(outgoing).pipe(
    catchError(err => {
      if (err instanceof HttpErrorResponse && err.status === 401 && header) {
        // Credenciales ya inválidas: p. ej. un administrador baneó la cuenta durante la sesión
        const reason = (err.error as { error?: string } | null)?.error;
        auth.logout(reason ?? 'Tu sesión ya no es válida. Vuelve a ingresar.');
        router.navigate(['/cuenta']);
      }
      return throwError(() => err);
    }),
  );
};
