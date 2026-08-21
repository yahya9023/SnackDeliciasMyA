export type EntityId = string;
export type ISODateString = string;
export type CurrencyCode = string;

export type LocalizedText = {
  es: string;
  ar: string;
};

export type Product = {
  id: EntityId;
  categoryId: EntityId;
  name: LocalizedText;
  description: LocalizedText;
  priceCents?: number;
  currency?: CurrencyCode;
  imagePath?: string;
  available: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
};

export type Category = {
  id: EntityId;
  name: LocalizedText;
  description: LocalizedText;
  imagePath?: string;
  sortOrder: number;
  active: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

export type PaymentStatus = "pending" | "paid" | "failed" | "cancelled" | "refunded";

export type OrderSource = "website" | "whatsapp";

export type Order = {
  id: EntityId;
  orderReference: string;
  source: OrderSource;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  notes?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  currency: CurrencyCode;
  subtotalCents: number;
  totalCents: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  completedAt?: ISODateString;
  cancelledAt?: ISODateString;
};

export type OrderItem = {
  id: EntityId;
  orderId: EntityId;
  productId?: EntityId;
  productName: LocalizedText;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  createdAt: ISODateString;
};

export type Payment = {
  id: EntityId;
  orderId: EntityId;
  status: PaymentStatus;
  provider?: string;
  amountCents: number;
  currency: CurrencyCode;
  externalReference?: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  paidAt?: ISODateString;
  refundedAt?: ISODateString;
};

export type AdminRole = "owner" | "manager" | "staff";

export type AdminUser = {
  id: EntityId;
  email: string;
  displayName?: string;
  role: AdminRole;
  active: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
};
