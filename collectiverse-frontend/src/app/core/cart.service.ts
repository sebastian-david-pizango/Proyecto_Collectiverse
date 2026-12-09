import { Injectable, computed, signal } from '@angular/core';
import { CartItem, Product, Publication } from './models';

/**
 * F06 – Carrito de compra SOLO VISUAL: no usa backend ni base de datos.
 * Se guarda en localStorage del navegador, separado por usuario.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private key: string | null = null;

  private readonly _items = signal<CartItem[]>([]);
  readonly items = this._items.asReadonly();
  /** Unidades en el carrito (la insignia del menú). */
  readonly count = computed(() => this._items().reduce((n, i) => n + i.quantity, 0));
  readonly total = computed(() => this._items().reduce((t, i) => t + i.unitPrice * i.quantity, 0));

  /** Carga el carrito del usuario (o lo vacía si no hay usuario). Lo llama App al iniciar/cerrar sesión. */
  loadFor(username: string | null): void {
    this.key = username ? `collectiverse.cart.${username}` : null;
    this._items.set(this.read());
  }

  /** Agrega 1 unidad. Devuelve un mensaje de error, o null si se agregó. */
  add(pub: Publication, product: Product): string | null {
    const items = this._items();
    const existing = items.find(i => i.idPublication === pub.id);
    const stock = product.stock;
    if (stock <= 0) return 'Producto agotado';
    if (existing && existing.quantity + 1 > stock) {
      return `Ya tienes ${existing.quantity} en el carrito y solo hay ${stock} disponible(s)`;
    }
    this.save(existing
      ? items.map(i => (i === existing ? { ...i, quantity: i.quantity + 1, stock } : i))
      : [...items, {
          idPublication: pub.id,
          title: pub.title,
          productName: pub.productName,
          seller: pub.username,
          unitPrice: product.price,
          stock,
          imageUrl: product.images[0]?.url ?? null,
          quantity: 1,
        }]);
    return null;
  }

  setQuantity(idPublication: number, quantity: number): void {
    this.save(this._items().map(i =>
      i.idPublication === idPublication ? { ...i, quantity: Math.min(Math.max(1, quantity), i.stock) } : i));
  }

  remove(idPublication: number): void {
    this.save(this._items().filter(i => i.idPublication !== idPublication));
  }

  clear(): void {
    this.save([]);
  }

  private save(items: CartItem[]): void {
    this._items.set(items);
    if (!this.key) return;
    try { localStorage.setItem(this.key, JSON.stringify(items)); } catch { /* solo en memoria */ }
  }

  private read(): CartItem[] {
    if (!this.key) return [];
    try {
      const raw = localStorage.getItem(this.key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }
}