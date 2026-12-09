import { Component, effect, inject, untracked } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { CartService } from './core/cart.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  private readonly router = inject(Router);

  constructor() {
    // F06: carga el carrito guardado en el navegador del usuario (el administrador no tiene carrito)
    effect(() => {
      const user = this.auth.isAdmin() ? null : this.auth.username();
      untracked(() => this.cart.loadFor(user));
    });
  }

  protected logout(): void {
    this.auth.logout();
    this.router.navigate(['/publicaciones']);
  }
}