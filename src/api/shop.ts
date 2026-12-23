import { request } from './client';

// The javashop app API: the catalog under /shop/api/v1 (visitors too), the member's under /api/v1/shop.

export type Category = { id: number; name: string };
export type ReviewSummary = { count: number; average: number };
export type ProductCard = {
  id: number; categoryId: number; name: string; price: number; shippingFee: number; stock: number;
  installAvailable: boolean; photo: string | null;
};
export type ProductPage = {
  items: ProductCard[]; total: number; page: number; totalPages: number; hasNext: boolean;
  reviews: Record<string, ReviewSummary>;
};
export type Option = { id: number; label: string; price: number; stock: number; onSale: boolean };
export type Product = {
  id: number; categoryId: number; name: string; description: string | null; descriptionHtml: string | null;
  photos: string[]; price: number; shippingFee: number; stock: number; soldOut: boolean; installAvailable: boolean;
  installFee: number; options: { groups: { name: string; values: string[] }[]; choices: Option[]; extras: Option[] };
};
export type Review = {
  id: number; name: string; rating: number; content: string; option: string | null; createdAt: string;
  reply: string | null; mine: boolean;
};
export type Question = {
  id: number; name: string; secret: boolean; readable: boolean; content: string | null; answer: string | null;
  createdAt: string; answered: boolean; mine: boolean; productId: number; productName: string | null;
};
export type CartLine = {
  id: number; productId: number; name: string; price: number; install: boolean; installFee: number; quantity: number;
  stock: number; available: boolean; photo: string | null; optionId: number | null; extra: boolean;
};
export type Cart = {
  lines: CartLine[]; goods: number; installation: number; shipping: number; freeShipping: boolean;
  freeShippingLeft: number; total: number;
};
export type Recipient = { name: string; phone: string; postcode: string; address1: string; address2: string };
export type OrderForm = {
  savedAddress: Recipient | null; consentNeeded: boolean; earliestInstallDate: string; cardReady: boolean;
};
export type CouponOption = { coupon: { id: number; name: string }; discount: number };
export type CouponOptions = {
  lines: Record<string, CouponOption[]>; order: CouponOption[]; shipping: CouponOption[]; install: CouponOption[];
};
export type CouponChoice = { lines: Record<string, number>; order: number | null; shipping: number | null; install: number | null };
export type Price = {
  goods: number; installation: number; shipping: number; freeShipping: boolean; extraShipping: number;
  extraRegion: string | null; discount: number; total: number; error: string | null;
};
export type OrderLine = { productId: number; name: string; unitPrice: number; install: boolean; installFee: number; quantity: number };
export type Order = {
  id: number; status: string; statusLabel: string; title: string; createdAt: string; goodsTotal: number;
  installTotal: number; shippingTotal: number; extraShipping: number; discountTotal: number; total: number;
  depositDueAt: string | null; depositorName: string | null; recipientName: string; phone: string; postcode: string;
  address1: string; address2: string | null; installDate: string | null; cancelable: boolean; items: OrderLine[];
  paymentMethod: 'BANK_TRANSFER' | 'CARD'; maskedAt: string | null;
};
export type Tracking = {
  status: string; card: boolean;
  delivery: {
    parcels: { id: number; carrier: string; invoice: string; trackingLink: string | null; items: string[]; delivered: boolean }[];
    unsent: string[];
  } | null;
  history: { at: string; when: string; text: string }[];
  steps: { label: string; done: boolean; current: boolean }[];
};
export type Reviewable = { itemId: number; name: string; reviewId: number | null; rating: number | null; content: string | null };
export type UsableCoupon = { id: number; name: string; targetName: string | null; endsOn: string | null };
export type CouponBox = { usable: UsableCoupon[]; past: { name: string; discountShort: string; endsOn: string }[] };
export type ZoneCoupon = { id: number; name: string; appliesTo: string; discountLabel: string; taken: boolean };
export type PayStart = {
  script: string; clientKey: string; widget: boolean; orderId: string; orderName: string; amount: number; payBy: string;
};

const catalog = '/shop/api/v1';
const member = '/api/v1/shop';

export const shop = {
  categories: () => request<Category[]>(`${catalog}/categories`),
  products: (category: number | null, page: number) =>
    request<ProductPage>(`${catalog}/products?page=${page}${category ? `&category=${category}` : ''}`),
  product: (id: number) => request<Product>(`${catalog}/products/${id}`),
  reviews: (id: number, page = 1) =>
    request<{ summary: ReviewSummary; items: Review[]; page: number; totalPages: number }>(`${catalog}/products/${id}/reviews?page=${page}`),
  questions: (id: number, page = 1) =>
    request<{ items: Question[]; total: number; page: number; totalPages: number }>(`${catalog}/products/${id}/questions?page=${page}`),
  ask: (id: number, content: string, secret: boolean) =>
    request(`${member}/products/${id}/questions`, { method: 'POST', json: { content, secret } }),
  myQuestions: () => request<{ items: Question[] }>(`${member}/my-questions`),

  cart: () => request<Cart>(`${member}/cart`),
  add: (productId: number, optionId: number | null, install: boolean, quantity: number) =>
    request<Cart>(`${member}/cart`, { method: 'POST', json: { productId, optionId, install, quantity } }),
  setQuantity: (lineId: number, quantity: number) =>
    request<Cart>(`${member}/cart/${lineId}`, { method: 'PATCH', json: { quantity } }),
  remove: (lineId: number) => request<Cart>(`${member}/cart/${lineId}`, { method: 'DELETE' }),

  orderForm: () => request<OrderForm>(`${member}/order-form`),
  bankAccount: () => request<{ account: string }>(`${member}/bank-account`),
  orderCoupons: (lines: number[]) => request<CouponOptions>(`${member}/order-coupons?${lines.map(id => `lines=${id}`).join('&')}`),
  price: (postcode: string, coupons: CouponChoice, lines: number[]) =>
    request<Price>(`${member}/order-price`, { method: 'POST', json: { postcode, coupons, lines } }),
  place: (order: Record<string, unknown>, key: string) =>
    request<Order>(`${member}/orders`, { method: 'POST', json: order, headers: { 'Idempotency-Key': key } }),
  orders: () => request<Order[]>(`${member}/orders`),
  order: (id: number) => request<Order>(`${member}/orders/${id}`),
  tracking: (id: number) => request<Tracking>(`${member}/orders/${id}/tracking`),
  cancel: (id: number) => request<Order>(`${member}/orders/${id}/cancel`, { method: 'POST' }),
  reviewable: (id: number) => request<Reviewable[]>(`${member}/orders/${id}/reviews`),
  review: (orderId: number, itemId: number, rating: number, content: string) =>
    request(`${member}/orders/${orderId}/items/${itemId}/review`, { method: 'PUT', json: { rating, content } }),
  deleteReview: (id: number) => request(`${member}/reviews/${id}`, { method: 'DELETE' }),
  payStart: (orderId: number) => request<PayStart>(`${member}/orders/${orderId}/pay`),
  payConfirm: (orderId: number, paymentKey: string, pgOrderId: string, amount: number) =>
    request<Order>(`${member}/orders/${orderId}/pay/confirm`, { method: 'POST', json: { paymentKey, orderId: pgOrderId, amount } }),

  coupons: () => request<CouponBox>(`${member}/coupons`),
  zone: () => request<ZoneCoupon[]>(`${member}/coupon-zone`),
  take: (id: number) => request<CouponBox>(`${member}/coupon-zone/${id}/take`, { method: 'POST' }),
};
