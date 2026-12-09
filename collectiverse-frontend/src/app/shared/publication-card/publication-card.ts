import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { Product, Publication } from '../../core/models';

/** Publicación + el producto que contiene (cruzado por idProduct en la página que la usa). */
@Component({
  selector: 'app-publication-card',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './publication-card.html',
})
export class PublicationCard {
  readonly publication = input.required<Publication>();
  readonly product = input<Product | null>(null);
  /** Muestra el estado de moderación (y el motivo del rechazo). En el catálogo público no hace falta. */
  readonly showModeration = input(false);

  /** F06: muestra el botón "Agregar al carrito" (solo en el catálogo, para publicaciones de venta de otros usuarios). */
  readonly showCart = input(false);

  protected readonly auth = inject(AuthService);
  private readonly cartSvc = inject(CartService);

  protected readonly cover = computed(() => this.product()?.images[0]?.url ?? null);

  /** Se puede comprar: es una venta, no es mía y no soy administrador. */
  protected readonly canBuy = computed(() =>
    this.showCart() && this.product() !== null && this.publication().type === 'VENTA'
    && !this.auth.isAdmin() && this.auth.username() !== this.publication().username);
  protected readonly soldOut = computed(() => (this.product()?.stock ?? 0) <= 0);

  protected readonly feedback = signal<{ ok: boolean; text: string } | null>(null);

  protected addToCart(): void {
    const product = this.product();
    if (!product) return;
    const error = this.cartSvc.add(this.publication(), product);
    this.feedback.set(error ? { ok: false, text: error } : { ok: true, text: 'Agregado al carrito' });
  }

  protected hideBrokenImage(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }
}