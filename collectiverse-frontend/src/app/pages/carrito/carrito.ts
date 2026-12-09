import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { CartItem } from '../../core/models';

/** F06 – Carrito de compra (solo visual): ver, cambiar cantidades, quitar, vaciar y ver el total. */
@Component({
  selector: 'app-carrito',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './carrito.html',
})
export class CarritoPage {
  private readonly cartSvc = inject(CartService);

  protected readonly items = this.cartSvc.items;
  protected readonly count = this.cartSvc.count;
  protected readonly total = this.cartSvc.total;
  protected readonly error = signal<string | null>(null);
  protected readonly confirmingClear = signal(false);

  protected changeQty(item: CartItem, qty: number): void {
    this.error.set(null);
    if (!Number.isInteger(qty) || qty < 1 || qty > item.stock) return;
    this.cartSvc.setQuantity(item.idPublication, qty);
  }

  /** Cantidad escrita a mano: si no es válida, se vuelve a mostrar la que tiene el carrito. */
  protected onQtyInput(item: CartItem, input: HTMLInputElement): void {
    const qty = Number(input.value);
    if (!Number.isInteger(qty) || qty < 1 || qty > item.stock) {
      input.value = String(item.quantity);
      this.error.set(`La cantidad debe estar entre 1 y ${item.stock}.`);
      return;
    }
    this.changeQty(item, qty);
  }

  protected remove(item: CartItem): void {
    this.error.set(null);
    this.cartSvc.remove(item.idPublication);
  }

  protected clear(): void {
    this.confirmingClear.set(false);
    this.cartSvc.clear();
  }

  protected hideBrokenImage(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }
}