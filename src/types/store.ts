export type ProductCategory =
  | '전체상품'
  | '남성 골프웨어'
  | '여성 골프웨어'
  | '남성 일반의류'
  | '여성 일반의류'
  | '잡화 악세서리';

export type ExcludeAllCategory = Exclude<ProductCategory, '전체상품'>;

export type IllustrationVariant =
  | 'mens-polo'
  | 'mens-trousers'
  | 'womens-setup'
  | 'womens-dress'
  | 'womens-linen-set';

export interface ImageDisplaySettings {
  scale: number;
  posX: number;
  posY: number;
  objectFit: 'cover' | 'contain';
}

export type DetailImageWidthMode = '100' | '80' | '50';
export type DetailImageHeightMode = 'auto' | 'square';

export interface DetailImageLayoutItem {
  url: string;
  widthMode: DetailImageWidthMode;
  heightMode: DetailImageHeightMode;
  displaySettings?: ImageDisplaySettings;
}

export interface ProductStoryPoint {
  badge: string;
  title: string;
  description: string;
  imageUrl?: string;
}

export interface ProductSizeMeasurement {
  size: string;
  shoulder?: string;
  chest?: string;
  waist?: string;
  hip?: string;
  length: string;
  sleeve?: string;
}

export interface ProductSpecInfo {
  material: string;
  elasticity: 1 | 2 | 3;
  thickness: 1 | 2 | 3;
  sheerness: 1 | 2 | 3;
  lining: string;
  washingGuide: string;
}

export interface Product {
  id: string;
  name: string;
  category: ExcludeAllCategory;
  originalPrice: number;
  price: number;
  sizes: string[];
  colors: string[];
  imageUrl: string;
  imageSettings?: ImageDisplaySettings;
  detailImages?: string[];
  detailImageLayouts?: DetailImageLayoutItem[];
  longDescription?: string;
  storyPoints?: ProductStoryPoint[];
  sizeMeasurements?: ProductSizeMeasurement[];
  specInfo?: ProductSpecInfo;
  illustrationVariant?: IllustrationVariant;
  description: string;
  originNote?: string;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  category: ExcludeAllCategory;
  price: number;
  imageUrl: string;
  illustrationVariant?: IllustrationVariant;
  size: string;
  color: string;
  quantity: number;
}

export type PaymentMethod = 'bank_transfer' | 'easy_pay';
export type EasyPayProvider = '카카오페이' | '네이버페이' | '토스페이';

export type OrderStatus =
  | '입금대기'
  | '결제완료(출고준비)'
  | '상품출고(국내택배)'
  | '배송완료'
  | '반품요청'
  | '반품/환불완료';

export type ReturnReason = '단순변심' | '사이즈교환' | '불량';

export interface OrderReturnInfo {
  reason: ReturnReason;
  deductRoundTripFee: boolean;
  roundTripFeeAmount: number;
  restoreStock: boolean;
  refundAmount: number;
  processedAt: string;
  note: string;
}

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  recipientName: string;
  phone: string;
  address: string;
  memo: string;
  paymentMethod: PaymentMethod;
  depositorName?: string;
  easyPayProvider?: EasyPayProvider;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatus;
  courier: string;
  trackingNumber: string;
  stockDeducted: boolean;
  paymentRecorded: boolean;
  isManualOrder?: boolean;
  returnInfo?: OrderReturnInfo;
}

export type MemberGrade = '일반' | 'VIP' | '이용정지';

export interface MemberAccount {
  id: string;
  passwordSalt: string;
  passwordHash: string;
  name: string;
  phone: string;
  createdAt: string;
  createdDateKey?: string;
  grade?: MemberGrade;
  adminMemo?: string;
}

export interface PublicMemberSession {
  id: string;
  name: string;
  phone: string;
}

export interface VisitorLogEntry {
  id: string;
  dateKey: string;
  timestamp: string;
  ip: string;
  country: string;
}

export interface NoticeItem {
  id: string;
  title: string;
  content: string;
  date: string;
  isPinned: boolean;
  showAsEntryPopup: boolean;
}

export interface HeroConfig {
  eyebrow: string;
  headline: string;
  description: string;
  curationLabel: string;
  curationSubtext: string;
  imageUrl: string;
  imageSettings?: ImageDisplaySettings;
}

export interface SlideBannerItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageSettings?: ImageDisplaySettings;
  targetCategory: ProductCategory;
}

export type CurrencyCode = 'KRW';
export type SupplierPaymentStatus = '미지급' | '지급완료';

export interface SupplierInboundRecord {
  id: string;
  inboundDate: string;
  supplierName: string;
  productId: string;
  productName: string;
  category: ExcludeAllCategory;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  currency: CurrencyCode;
  totalAmount: number;
  krwEquivalent: number;
  paymentStatus: SupplierPaymentStatus;
  memo: string;
}

export interface InventoryRecord {
  skuKey: string;
  productId: string;
  productName: string;
  category: ExcludeAllCategory;
  imageUrl: string;
  illustrationVariant?: IllustrationVariant;
  size: string;
  color: string;
  totalInbound: number;
  totalOutbound: number;
  currentStock: number;
  lastAdjustmentNote?: string;
  updatedAt: string;
}

export type BankAccountType = '한국 원화(KRW) 통장' | '도매 정산(KRW) 통장';
export type LedgerEntryType = '입금' | '출금';
export type LedgerCategory =
  | '상품판매매출'
  | '업체매입대금'
  | '국내택배배송비'
  | '환불출금'
  | '운영경비'
  | '기타';

export interface BankLedgerEntry {
  id: string;
  transactionDate: string;
  type: LedgerEntryType;
  accountType: BankAccountType;
  category: LedgerCategory;
  counterparty: string;
  amount: number;
  currency: CurrencyCode;
  krwAmount: number;
  memo: string;
  linkedRefId?: string;
}

export type InquiryCategory =
  | '사이즈/핏 문의'
  | '재고/입고 문의'
  | '배송/도매 문의'
  | '기타';

export interface ProductInquiry {
  id: string;
  productId: string;
  productName: string;
  category: InquiryCategory;
  authorName: string;
  password: string;
  content: string;
  isSecret: boolean;
  createdAt: string;
  answer?: string;
  answeredAt?: string;
}

export interface BusinessInfo {
  companyName: string;
  ceoName: string;
  businessNumber: string;
  mailOrderNumber: string;
  csHours: string;
  csEmail: string;
  kakaoChannelId: string;
  kakaoChannelUrl: string;
}

export type StaffRole = 'ADMIN' | 'SALES' | 'ACCOUNTING';

export interface StaffAccount {
  id: string;
  passwordSalt: string;
  passwordHash: string;
  name: string;
  position: string;
  department: string;
  role: StaffRole;
  createdAt: string;
  isActive: boolean;
}

export interface AdminSession {
  username: string;
  name: string;
  position: string;
  role: StaffRole;
}

