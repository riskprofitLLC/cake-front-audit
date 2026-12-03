// Типы строго по API-CONTRACT.md v1

/** Деньги и десятичные величины приходят строкой ("2500.00") */
export type Money = string;

/** Дата в формате YYYY-MM-DD */
export type IsoDate = string;

/** ISO datetime */
export type IsoDateTime = string;

export type UserRole = "SELLER" | "ADMIN";

export type ContactMethod = "PHONE" | "TELEGRAM" | "WHATSAPP";

export type DeliveryMethod = "DELIVERY" | "PICKUP";

export type OrderStatus =
| "NEW"
| "CONFIRMED"
| "IN_PROGRESS"
| "READY"
| "DONE"
| "CANCELLED";
export type MediaType = "PHOTO" | "VIDEO";

export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export type MessageAuthor = "SELLER" | "CUSTOMER";

export interface CategoryItem {
  id: string;
  slug: string;
  title: string;
}

export interface Category extends CategoryItem {
  sortOrder: number;
}

export interface ProductMedia {
  id: string;
  url: string;
  mediaType: MediaType;
  sortOrder: number;
}

/** Элемент списка товаров (публичный и админский) */
export interface ProductCard {
  id: string;
  slug: string;
  title: string;
  category: CategoryItem;
  coverUrl: string | null;
  pricePerKg: Money;
  minWeightKg: Money | null;
  maxWeightKg: Money | null;
  bakingDays: number;
  effectivePrepaymentPercent: number;
}

/** Товар в списке кабинета продавца: карточка + флаги публикации */
export interface AdminProductCard extends ProductCard {
  isPublished: boolean;
  archived: boolean;
}

export interface ProductReview {
  id: string;
  rating: number;
  text: string;
  customerName: string;
  createdAt: IsoDateTime;
}

export interface ProductDetail extends ProductCard {
  description: string;
  media: ProductMedia[];
  reviews: ProductReview[];
}

export interface PublicSettings {
  deliveryPrice: Money;
  prepaymentDefaultPercent: Money;
  pickupAddress: string;
  deliverySlots: string[];
}

export interface AdminSettings {
  deliveryPrice: Money;
  prepaymentDefaultPercent: Money;
  pickupAddress: string;
}

export interface OrderLineItem {
  productId?: string;
  /** Снапшот названия товара (имя поля из AdminOrderItem контракта) */
  productTitle?: string;
  weightKg: Money;
  pricePerKg?: Money;
  lineTotal: Money;
  prepaymentPercent?: number;
}

export interface MyOrderItem {
  id: string;
  number: number;
  status: OrderStatus;
  customerName?: string;
  phone?: string;
  contactMethod?: ContactMethod;
  deliveryMethod?: DeliveryMethod;
  address?: string | null;
  desiredDate?: IsoDate;
  deliverySlot?: string;
  inscription?: string | null;
  comment?: string | null;
  totalPrice: Money;
  deliveryPrice: Money;
  prepaymentAmount: Money;
  createdAt?: IsoDateTime;
  /** Пометка «запрос на отмену» ушёл продавцу на согласование */
  cancelRequested?: boolean;
}

export interface MyOrderDetail extends MyOrderItem {
  items: OrderLineItem[];
  photos: { url: string }[];
  review?: CustomerReview | null;
}

export interface AdminOrderItem {
  id: string;
  number: number;
  customerName: string;
  phone: string;
  contactMethod: ContactMethod;
  deliveryMethod: DeliveryMethod;
  address?: string | null;
  desiredDate: IsoDate;
  deliverySlot: string;
  inscription?: string | null;
  comment?: string | null;
  status: OrderStatus;
  totalPrice: Money;
  deliveryPrice: Money;
  prepaymentAmount: Money;
  createdAt: IsoDateTime;
  items: OrderLineItem[];
}

export interface CreateOrderItemDto {
  productId: string;
  weightKg: Money;
}

export interface CreateOrderDto {
  customerEmail: string;
  customerName: string;
  phone: string;
  contactMethod?: ContactMethod;
  deliveryMethod: DeliveryMethod;
  address?: string;
  desiredDate: IsoDate;
  deliverySlot: string;
  inscription?: string;
  comment?: string;
  items: CreateOrderItemDto[];
}

export interface CreateOrderResponse {
  id: string;
  number: number;
  totalPrice: Money;
  deliveryPrice: Money;
  prepaymentAmount: Money;
}

export interface SellerUser {
  id: string;
  name: string;
  role: UserRole;
}

export interface CustomerProfile {
  id: string;
  email: string;
  name?: string | null;
  phone?: string | null;
}

export interface AuthTokens {
  accessToken: string;
}

export interface SellerLoginResponse extends AuthTokens {
  user: SellerUser;
}

export interface CustomerVerifyResponse extends AuthTokens {
  customer: CustomerProfile;
}

export interface ChatMessage {
  id: string;
  author: MessageAuthor;
  text: string;
  createdAt: IsoDateTime;
}

export interface CustomerReview {
  id: string;
  orderId?: string;
  productId?: string;
  rating: number;
  text: string;
  status: ReviewStatus;
  createdAt?: IsoDateTime;
}

export interface AdminReviewItem extends CustomerReview {
  customerEmail?: string;
  productTitle?: string;
}

export interface AdminChatItem {
  dialogId: string;
  customerEmail: string;
  customerName?: string | null;
  lastMessageAt: IsoDateTime | null;
  unreadCount: number;
}

export interface UploadResponse {
  url: string;
  key: string;
  mediaType: MediaType;
  width?: number;
  height?: number;
}

export interface Page<T> {
  items: T[];
  total: number;
}

export interface ProductsQuery {
  categorySlug?: string;
  q?: string;
  page?: number;
  limit?: number;
  sort?: "newest" | "priceAsc" | "priceDesc";
}

/** Ответ-ошибка NestJS envelope из контракта */
export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
}
