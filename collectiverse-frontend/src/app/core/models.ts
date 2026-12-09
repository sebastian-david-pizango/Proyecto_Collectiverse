// Tipos del frontend. Los "Api*" reflejan EXACTAMENTE lo que devuelve el backend (solo ids);
// "Product" y "Publication" son versiones enriquecidas (nombres, imágenes) que arman los servicios.

// ---------- Respuestas crudas del backend ----------
export interface ApiProduct {
  id: number;
  idCategory: number;
  idCollection: number | null;
  name: string;
  stock: number;
  price: number;
  status: boolean;
}
export interface ApiProductImage { id: number; idProduct: number; url: string; order: number | null; status: boolean; }

export type PublicationType = 'VENTA' | 'INTERCAMBIO';
export type ModerationStatus = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export interface PublicationExchange {
  id: number;
  requestedName: string;
  description: string | null;
  quantity: number;
}

export interface ApiPublication {
  id: number;
  username: string;
  idProduct: number;
  title: string;
  description: string | null;
  type: string;
  state: string;
  date: string;
  exchanges: PublicationExchange[];
  status: boolean;
  // Moderación (F07): el catálogo público solo trae las APROBADAS
  moderationStatus: string;
  moderationReason: string | null;
  moderatedBy: string | null;
  moderatedAt: string | null;
}

export interface Category { id: number; name: string; description: string | null; status: boolean; }
export interface Collection { id: number; idCategory: number; name: string; description: string | null; status: boolean; }

// ---------- Modelos enriquecidos (los que usan las pantallas) ----------
export interface ProductImage { id: number; url: string; order: number | null; }

export interface Product {
  id: number;
  categoryId: number;
  categoryName: string;
  collectionId: number | null;
  collectionName: string | null;
  name: string;
  stock: number;
  price: number;
  images: ProductImage[];
  status: boolean;
}

export interface Publication extends Omit<ApiPublication, 'type' | 'moderationStatus'> {
  type: PublicationType;
  moderationStatus: ModerationStatus;
  productName: string;
  categoryName: string;
}

// ---------- Requests (el usuario NO viaja en el body: sale de la sesión Basic) ----------
export interface ProductRequest {
  idCategory: number;
  idCollection: number | null;
  name: string;
  stock: number;
  price: number;
}

export interface PublicationRequest {
  idProduct: number;
  title: string;
  description: string;
  type: PublicationType;
  state: string;
  exchanges: { requestedName: string; description: string; quantity: number }[];
}

/** Edición: el producto y el tipo no cambian; al guardar vuelve a moderación. */
export interface PublicationUpdateRequest {
  title: string;
  description: string;
  exchanges: { requestedName: string; description: string; quantity: number }[];
}

export interface CategoryRequest { name: string; description: string; }
export interface CollectionRequest { idCategory: number; name: string; description: string; }

// ---------- Catálogo: filtros y orden (F02) ----------
export type PublicationSort = 'recientes' | 'precio_asc' | 'precio_desc';

/** Todos los campos son opcionales; los vacíos no se envían al backend. */
export interface PublicationFilter {
  /** F04: texto a buscar en el nombre del producto y en el título/descripción de la publicación */
  q?: string;
  username?: string;
  type?: PublicationType | '';
  categoryId?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  sort?: PublicationSort;
}

// ---------- Carrito de compra (F06): solo visual, se guarda en el navegador ----------
/** Copia de lo necesario para mostrar el producto en el carrito (no hay backend). */
export interface CartItem {
  idPublication: number;
  title: string;
  productName: string;
  seller: string;
  unitPrice: number;
  stock: number;
  imageUrl: string | null;
  quantity: number;
}

// ---------- CAPTCHA (F01): GET /api/auth/captcha ----------
export interface CaptchaChallenge { id: string; image: string; }

// ---------- Usuario (GET /api/me) ----------
export interface User { username: string; roles: string[]; }

// ---------- Administración (F08): GET /api/admin/users ----------
export interface AdminUser {
  username: string;
  roles: string[];
  enabled: boolean;      // false = baneado
  banReason: string | null;
  bannedAt: string | null;
  bannedBy: string | null;
}