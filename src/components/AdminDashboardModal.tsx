import React, { useEffect, useState } from 'react';
import {
  X,
  BarChart3,
  Package,
  Truck,
  Warehouse,
  ClipboardList,
  Landmark,
  FileSpreadsheet,
  Download,
  Trash2,
  Pencil,
  RotateCcw,
  Plus,
  Pin,
  Eye,
  Users,
  Globe,
  UserCog,
  MessageSquare,
  Shield,
  Building2,
} from 'lucide-react';
import {
  AdminSession,
  BankLedgerEntry,
  BusinessInfo,
  DetailImageLayoutItem,
  ExcludeAllCategory,
  ImageDisplaySettings,
  InventoryRecord,
  MemberAccount,
  MemberGrade,
  NoticeItem,
  OrderRecord,
  OrderReturnInfo,
  OrderStatus,
  Product,
  ProductInquiry,
  StaffAccount,
  StaffRole,
  SupplierInboundRecord,
  VisitorLogEntry,
} from '../types/store';
import { DETAIL_SAMPLE_IMAGES, STUDIO_SAMPLE_IMAGES } from '../data/initialProducts';
import { ProductVisual } from './ProductVisual';
import { ImageUploader } from './ImageUploader';
import { getDetailImageLayouts } from '../utils/imageDisplay';
import {
  downloadCsvFile,
  getTodayDateKey,
  isSafeImageUrl,
} from '../utils/storeHelpers';
import {
  parseSizeMeasurementsInput,
  serializeSizeMeasurements,
} from '../utils/productSpecs';
import { SupplierInboundTab } from './admin/SupplierInboundTab';
import { WarehouseInventoryTab } from './admin/WarehouseInventoryTab';
import { OrderLogisticsTab } from './admin/OrderLogisticsTab';
import { BankLedgerTab } from './admin/BankLedgerTab';
import {
  MemberManagementTab,
  countOrdersForMember,
} from './admin/MemberManagementTab';
import { ProductInquiryTab } from './admin/ProductInquiryTab';
import {
  StaffManagementTab,
  getRoleBadgeInfo,
} from './admin/StaffManagementTab';

interface AdminDashboardModalProps {
  isOpen: boolean;
  isAdmin: boolean;
  adminSession: AdminSession | null;
  products: Product[];
  orders: OrderRecord[];
  visitorLogs: VisitorLogEntry[];
  notices: NoticeItem[];
  inbounds: SupplierInboundRecord[];
  inventory: InventoryRecord[];
  ledger: BankLedgerEntry[];
  members: MemberAccount[];
  inquiries: ProductInquiry[];
  staffAccounts: StaffAccount[];
  businessInfo: BusinessInfo;
  onClose: () => void;
  onAddProduct: (product: Product) => boolean | void;
  onUpdateProduct: (product: Product) => boolean | void;
  onDeleteProduct: (productId: string) => void;
  onResetSamples: () => void;
  onAddNotice: (notice: NoticeItem) => void;
  onUpdateNotice: (notice: NoticeItem) => void;
  onDeleteNotice: (noticeId: string) => void;
  onResetNotices: () => void;
  onPreviewNotice: (notice: NoticeItem) => void;
  onAddInbound: (record: SupplierInboundRecord) => void;
  onMarkInboundPaid: (inboundId: string) => void;
  onDeleteInbound: (inboundId: string) => void;
  onAdjustStock: (
    skuKey: string,
    mode: 'set' | 'defect',
    amount: number,
    reason: string
  ) => void;
  onUpdateOrderStatus: (orderNumber: string, newStatus: OrderStatus) => void;
  onSaveTracking: (
    orderNumber: string,
    courier: string,
    trackingNumber: string
  ) => void;
  onProcessReturn: (orderNumber: string, returnInfo: OrderReturnInfo) => void;
  onAddManualOrder: (order: OrderRecord) => void;
  onAddLedgerEntry: (entry: BankLedgerEntry) => void;
  onDeleteLedgerEntry: (entryId: string) => void;
  onUpdateMember: (
    memberId: string,
    updates: {
      grade: MemberGrade;
      adminMemo: string;
    }
  ) => void;
  onResetMemberPassword: (memberId: string) => Promise<void>;
  onDeleteMember: (memberId: string) => void;
  onAnswerInquiry: (inquiryId: string, answer: string) => void;
  onDeleteInquiry: (inquiryId: string) => void;
  customTermsText: string;
  customPrivacyText: string;
  onSaveLegalPolicies: (terms: string, privacy: string) => void;
  onSaveBusinessInfo: (info: BusinessInfo) => void;
  onAddStaff: (staff: StaffAccount) => void;
  onUpdateStaff: (staff: StaffAccount) => void;
  onDeleteStaff: (staffId: string) => void;
}

type AdminTab =
  | 'visitors'
  | 'products'
  | 'inbounds'
  | 'inventory'
  | 'orders'
  | 'ledger'
  | 'notices_csv'
  | 'members'
  | 'inquiries'
  | 'staff';

const ROLE_ALLOWED_TABS: Record<StaffRole, AdminTab[]> = {
  ADMIN: [
    'visitors',
    'products',
    'inbounds',
    'inventory',
    'orders',
    'ledger',
    'notices_csv',
    'members',
    'inquiries',
    'staff',
  ],
  SALES: ['products', 'inbounds', 'inventory', 'orders', 'members', 'inquiries'],
  ACCOUNTING: ['inbounds', 'orders', 'ledger', 'notices_csv'],
};

function canAccessTab(role: StaffRole, tab: AdminTab): boolean {
  return ROLE_ALLOWED_TABS[role].includes(tab);
}

type CsvDataset =
  | 'products'
  | 'inventory'
  | 'orders'
  | 'ledger'
  | 'members'
  | 'visitors';

const ADMIN_CATEGORIES: ExcludeAllCategory[] = [
  '남성 골프웨어',
  '여성 골프웨어',
  '남성 일반의류',
  '여성 일반의류',
  '잡화 악세서리',
];

const SIZE_PRESETS = [
  { label: 'S, M, L, XL', value: 'S, M, L, XL' },
  { label: '95, 100, 105, 110', value: '95, 100, 105, 110' },
  { label: 'FREE', value: 'FREE' },
];

function getStockStatusLabel(stock: number): string {
  if (stock <= 0) return '품절';
  if (stock <= 3) return '품절임박';
  return '정상';
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  isAdmin,
  adminSession,
  products,
  orders,
  visitorLogs,
  notices,
  inbounds,
  inventory,
  ledger,
  members,
  inquiries,
  staffAccounts,
  businessInfo,
  onClose,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onResetSamples,
  onAddNotice,
  onUpdateNotice,
  onDeleteNotice,
  onResetNotices,
  onPreviewNotice,
  onAddInbound,
  onMarkInboundPaid,
  onDeleteInbound,
  onAdjustStock,
  onUpdateOrderStatus,
  onSaveTracking,
  onProcessReturn,
  onAddManualOrder,
  onAddLedgerEntry,
  onDeleteLedgerEntry,
  onUpdateMember,
  onResetMemberPassword,
  onDeleteMember,
  onAnswerInquiry,
  onDeleteInquiry,
  customTermsText,
  customPrivacyText,
  onSaveLegalPolicies,
  onSaveBusinessInfo,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
}) => {
  const currentRole: StaffRole = adminSession?.role || 'ADMIN';
  const [activeTab, setActiveTab] = useState<AdminTab>('visitors');
  const [csvDataset, setCsvDataset] = useState<CsvDataset>('orders');

  // 상품 등록/수정 폼 상태
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ExcludeAllCategory>('남성 골프웨어');
  const [originalPrice, setOriginalPrice] = useState('140000');
  const [price, setPrice] = useState('89000');
  const [sizesInput, setSizesInput] = useState('95, 100, 105');
  const [colorsInput, setColorsInput] = useState('화이트, 네이비, 망고골드');
  const [imageUrl, setImageUrl] = useState(STUDIO_SAMPLE_IMAGES[0].url);
  const [imageSettings, setImageSettings] = useState<ImageDisplaySettings | undefined>(
    undefined
  );
  const [detailImageLayouts, setDetailImageLayouts] = useState<
    DetailImageLayoutItem[]
  >([]);
  const [description, setDescription] = useState('');
  const [longDescription, setLongDescription] = useState('');
  const [sizeMeasurementsInput, setSizeMeasurementsInput] = useState('');
  const [specMaterial, setSpecMaterial] = useState('');
  const [specWashingGuide, setSpecWashingGuide] = useState('');
  const [specElasticity, setSpecElasticity] = useState<1 | 2 | 3>(2);
  const [specThickness, setSpecThickness] = useState<1 | 2 | 3>(1);
  const [specSheerness, setSpecSheerness] = useState<1 | 2 | 3>(1);
  const [productFormError, setProductFormError] = useState<string | null>(null);

  // 공지사항 등록/수정 폼 상태
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeDate, setNoticeDate] = useState(getTodayDateKey());
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticePopup, setNoticePopup] = useState(false);
  const [noticeFormError, setNoticeFormError] = useState<string | null>(null);

  // 이용약관 및 개인정보처리방침 수정 상태
  const [adminTermsInput, setAdminTermsInput] = useState(customTermsText);
  const [adminPrivacyInput, setAdminPrivacyInput] = useState(customPrivacyText);
  const [legalSaveMessage, setLegalSaveMessage] = useState<string | null>(null);

  // 사업자 정보 및 고객센터 수정 상태
  const [bizDraft, setBizDraft] = useState<BusinessInfo>(businessInfo);
  const [bizSaveMessage, setBizSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAdminTermsInput(customTermsText);
      setAdminPrivacyInput(customPrivacyText);
      setLegalSaveMessage(null);
      setBizDraft(businessInfo);
      setBizSaveMessage(null);
    }
  }, [isOpen, customTermsText, customPrivacyText, businessInfo]);

  useEffect(() => {
    if (!isOpen) return;
    const allowed = ROLE_ALLOWED_TABS[currentRole];
    if (!allowed.includes(activeTab)) {
      setActiveTab(allowed[0]);
    }
  }, [isOpen, currentRole, activeTab]);

  const handleSaveLegalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveLegalPolicies(adminTermsInput, adminPrivacyInput);
    setLegalSaveMessage('이용약관 및 개인정보처리방침 내용이 성공적으로 저장되었습니다.');
    setTimeout(() => setLegalSaveMessage(null), 3000);
  };

  const handleSaveBusinessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveBusinessInfo({
      companyName: bizDraft.companyName.trim() || '망고의류 (MANGO APPAREL)',
      ceoName: bizDraft.ceoName.trim(),
      businessNumber: bizDraft.businessNumber.trim(),
      mailOrderNumber: bizDraft.mailOrderNumber.trim(),
      csHours: bizDraft.csHours.trim() || '평일 10:00 ~ 17:00 (주말/공휴일 휴무)',
      csEmail: bizDraft.csEmail.trim(),
      kakaoChannelId: bizDraft.kakaoChannelId.trim(),
      kakaoChannelUrl: bizDraft.kakaoChannelUrl.trim(),
    });
    setBizSaveMessage('사업자 정보 및 고객센터 안내가 하단 푸터에 즉시 반영되었습니다.');
    setTimeout(() => setBizSaveMessage(null), 3000);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !isAdmin) return null;

  const todayKey = getTodayDateKey();
  const todayVisitors = visitorLogs.filter((v) => v.dateKey === todayKey).length;
  const totalVisitors = visitorLogs.length;
  const lowStockCount = inventory.filter((i) => i.currentStock <= 3).length;
  const pendingOrderCount = orders.filter(
    (o) =>
      o.status === '입금대기' ||
      o.status === '결제완료(출고준비)' ||
      o.status === '반품요청'
  ).length;
  const unansweredInquiryCount = inquiries.filter((i) => !i.answer).length;

  const allNavItems: {
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    {
      id: 'visitors',
      label: '1. 방문자 통계',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      badge: `${todayVisitors}`,
    },
    {
      id: 'products',
      label: '2. 상품 등록/관리',
      icon: <Package className="w-4 h-4 shrink-0" />,
      badge: `${products.length}`,
    },
    {
      id: 'inbounds',
      label: '3. 업체별 입고 관리',
      icon: <Truck className="w-4 h-4 shrink-0" />,
      badge: `${inbounds.length}`,
    },
    {
      id: 'inventory',
      label: '4. 창고 재고 관리',
      icon: <Warehouse className="w-4 h-4 shrink-0" />,
      badge: lowStockCount > 0 ? `주의 ${lowStockCount}` : `${inventory.length}`,
    },
    {
      id: 'orders',
      label: '5. 고객 배송/반품 관리',
      icon: <ClipboardList className="w-4 h-4 shrink-0" />,
      badge: pendingOrderCount > 0 ? `${pendingOrderCount}` : `${orders.length}`,
    },
    {
      id: 'ledger',
      label: '6. 통장 및 입출금 관리',
      icon: <Landmark className="w-4 h-4 shrink-0" />,
      badge: `${ledger.length}`,
    },
    {
      id: 'notices_csv',
      label:
        currentRole === 'ACCOUNTING'
          ? '7. 통합 엑셀(CSV) 출력'
          : '7. 공지·약관·사업자 & 엑셀',
      icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'members',
      label: '8. 회원 관리',
      icon: <UserCog className="w-4 h-4 shrink-0" />,
      badge: `${members.length}`,
    },
    {
      id: 'inquiries',
      label: '9. 상품 문의 관리',
      icon: <MessageSquare className="w-4 h-4 shrink-0" />,
      badge: `${unansweredInquiryCount}`,
    },
    {
      id: 'staff',
      label: '10. 직원 및 권한 관리',
      icon: <Shield className="w-4 h-4 shrink-0" />,
      badge: `${staffAccounts.length}`,
    },
  ];

  const navItems = allNavItems.filter((item) => canAccessTab(currentRole, item.id));
  const roleBadge = getRoleBadgeInfo(currentRole);

  // 상품 폼 핸들러
  const resetProductForm = () => {
    setEditingProductId(null);
    setName('');
    setCategory('남성 골프웨어');
    setOriginalPrice('140000');
    setPrice('89000');
    setSizesInput('95, 100, 105');
    setColorsInput('화이트, 네이비, 망고골드');
    setImageUrl(STUDIO_SAMPLE_IMAGES[0].url);
    setImageSettings(undefined);
    setDetailImageLayouts([]);
    setDescription('');
    setLongDescription('');
    setSizeMeasurementsInput('');
    setSpecMaterial('');
    setSpecWashingGuide('');
    setSpecElasticity(2);
    setSpecThickness(1);
    setSpecSheerness(1);
    setProductFormError(null);
  };

  const handleStartEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setName(product.name);
    setCategory(product.category);
    setOriginalPrice(String(product.originalPrice));
    setPrice(String(product.price));
    setSizesInput(product.sizes.join(', '));
    setColorsInput(product.colors.join(', '));
    setImageUrl(product.imageUrl);
    setImageSettings(product.imageSettings);
    setDetailImageLayouts(getDetailImageLayouts(product));
    setDescription(product.description);
    setLongDescription(product.longDescription || '');
    setSizeMeasurementsInput(serializeSizeMeasurements(product.sizeMeasurements));
    setSpecMaterial(product.specInfo?.material || '');
    setSpecWashingGuide(product.specInfo?.washingGuide || '');
    setSpecElasticity(product.specInfo?.elasticity || 2);
    setSpecThickness(product.specInfo?.thickness || 1);
    setSpecSheerness(product.specInfo?.sheerness || 1);
    setProductFormError(null);
  };

  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setProductFormError(null);

    const parsedOriginal = Number(originalPrice);
    const parsedPrice = Number(price);

    if (!name.trim()) {
      setProductFormError('상품명을 입력해 주세요.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setProductFormError('올바른 판매가(원)를 입력해 주세요.');
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      setProductFormError('이미지 URL은 http://, https:// 또는 로컬 에셋 경로만 허용됩니다.');
      return;
    }

    const sanitizedDetailLayouts = detailImageLayouts
      .map((item) => ({
        ...item,
        url: item.url.trim(),
      }))
      .filter((item) => Boolean(item.url));

    if (sanitizedDetailLayouts.some((item) => !isSafeImageUrl(item.url))) {
      setProductFormError(
        '상세페이지 추가 이미지는 http://, https://, 로컬 에셋 경로 또는 업로드 이미지만 허용됩니다.'
      );
      return;
    }

    const sizes = sizesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const colors = colorsInput
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const existingProduct = editingProductId
      ? products.find((p) => p.id === editingProductId)
      : undefined;

    const parsedMeasurements = parseSizeMeasurementsInput(sizeMeasurementsInput);
    const hasCustomSpec =
      specMaterial.trim() || specWashingGuide.trim() || existingProduct?.specInfo;

    const payload: Product = {
      id: editingProductId || `mg-custom-${Date.now()}`,
      name: name.trim(),
      category,
      originalPrice:
        Number.isFinite(parsedOriginal) && parsedOriginal > parsedPrice
          ? parsedOriginal
          : Math.round(parsedPrice * 1.3),
      price: parsedPrice,
      sizes: sizes.length > 0 ? sizes : ['FREE'],
      colors: colors.length > 0 ? colors : ['기본 컬러'],
      imageUrl: imageUrl.trim(),
      imageSettings,
      detailImages:
        sanitizedDetailLayouts.length > 0
          ? sanitizedDetailLayouts.map((item) => item.url)
          : undefined,
      detailImageLayouts:
        sanitizedDetailLayouts.length > 0 ? sanitizedDetailLayouts : undefined,
      illustrationVariant:
        existingProduct?.illustrationVariant ||
        (category === '남성 골프웨어'
          ? 'mens-polo'
          : category === '여성 골프웨어'
            ? 'womens-setup'
            : category === '남성 일반의류'
              ? 'mens-trousers'
              : 'womens-dress'),
      description:
        description.trim() ||
        '국내 물류센터 직발송 상품으로 평일 오후 3시 이전 주문 시 당일 출고됩니다.',
      longDescription: longDescription.trim() || undefined,
      storyPoints: existingProduct?.storyPoints,
      sizeMeasurements: parsedMeasurements,
      specInfo: hasCustomSpec
        ? {
            material:
              specMaterial.trim() ||
              existingProduct?.specInfo?.material ||
              '폴리에스터/코튼 기능성 블렌드',
            elasticity: specElasticity,
            thickness: specThickness,
            sheerness: specSheerness,
            lining: existingProduct?.specInfo?.lining || '없음 (단독 착용 쾌적)',
            washingGuide:
              specWashingGuide.trim() ||
              existingProduct?.specInfo?.washingGuide ||
              '찬물 중성세제 단독 손세탁 권장',
          }
        : undefined,
      originNote:
        existingProduct?.originNote ||
        '국내 물류센터 직발송 · 도·소매 검수 완료',
    };

    const saved = editingProductId
      ? onUpdateProduct(payload)
      : onAddProduct(payload);
    if (saved === false) {
      setProductFormError(
        '저장 공간이 부족합니다. 불필요한 상품이나 배너를 삭제하거나 사진 장수를 줄여주세요.'
      );
      return;
    }
    resetProductForm();
  };

  // 공지사항 폼 제어
  const resetNoticeForm = () => {
    setEditingNoticeId(null);
    setNoticeTitle('');
    setNoticeContent('');
    setNoticeDate(getTodayDateKey());
    setNoticePinned(false);
    setNoticePopup(false);
    setNoticeFormError(null);
  };

  const handleStartEditNotice = (item: NoticeItem) => {
    setEditingNoticeId(item.id);
    setNoticeTitle(item.title);
    setNoticeContent(item.content);
    setNoticeDate(item.date);
    setNoticePinned(item.isPinned);
    setNoticePopup(item.showAsEntryPopup);
    setNoticeFormError(null);
  };

  const handleNoticeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNoticeFormError(null);

    if (!noticeTitle.trim()) {
      setNoticeFormError('공지사항 제목을 입력해 주세요.');
      return;
    }
    if (!noticeContent.trim()) {
      setNoticeFormError('공지사항 상세 내용을 입력해 주세요.');
      return;
    }

    const payload: NoticeItem = {
      id: editingNoticeId || `notice-${Date.now()}`,
      title: noticeTitle.trim(),
      content: noticeContent.trim(),
      date: noticeDate || getTodayDateKey(),
      isPinned: noticePinned,
      showAsEntryPopup: noticePopup,
    };

    if (editingNoticeId) {
      onUpdateNotice(payload);
    } else {
      onAddNotice(payload);
    }
    resetNoticeForm();
  };

  const sortedNotices = [...notices].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.date.localeCompare(a.date);
  });

  // 확장된 5종 엑셀(CSV) 다운로드
  const handleDownloadCsv = () => {
    const stamp = todayKey.replace(/-/g, '');
    if (csvDataset === 'products') {
      downloadCsvFile(
        `mango_products_${stamp}.csv`,
        ['상품ID', '카테고리', '상품명', '정상가(원)', '판매가(원)', '사이즈', '색상', '상세설명'],
        products.map((p) => [
          p.id,
          p.category,
          p.name,
          p.originalPrice,
          p.price,
          p.sizes.join(' / '),
          p.colors.join(' / '),
          p.description,
        ])
      );
      return;
    }

    if (csvDataset === 'inventory') {
      downloadCsvFile(
        `mango_warehouse_inventory_${stamp}.csv`,
        [
          'SKU코드',
          '상품명',
          '카테고리',
          '사이즈',
          '색상',
          '누적입고(개)',
          '누적출고(개)',
          '현재재고(개)',
          '재고상태',
          '최근변경일',
          '조정/메모사유',
        ],
        inventory.map((i) => [
          i.skuKey,
          i.productName,
          i.category,
          i.size,
          i.color,
          i.totalInbound,
          i.totalOutbound,
          i.currentStock,
          getStockStatusLabel(i.currentStock),
          i.updatedAt,
          i.lastAdjustmentNote || '',
        ])
      );
      return;
    }

    if (csvDataset === 'orders') {
      downloadCsvFile(
        `mango_orders_logistics_${stamp}.csv`,
        [
          '주문번호',
          '주문일시',
          '수령인',
          '휴대폰',
          '배송지',
          '주문상품/옵션',
          '결제수단',
          '상품금액(원)',
          '배송비(원)',
          '총결제금액(원)',
          '진행상태',
          '택배사',
          '운송장번호',
          '반품/환불금액(원)',
        ],
        orders.map((o) => [
          o.orderNumber,
          o.createdAt,
          o.recipientName,
          o.phone,
          o.address,
          o.items.map((i) => `${i.name}(${i.size}/${i.color} x${i.quantity})`).join(', '),
          o.paymentMethod === 'bank_transfer'
            ? `계좌이체(${o.depositorName || ''})`
            : `간편결제(${o.easyPayProvider || ''})`,
          o.subtotal,
          o.shippingFee,
          o.totalAmount,
          o.status,
          o.courier || '',
          o.trackingNumber || '',
          o.returnInfo ? o.returnInfo.refundAmount : 0,
        ])
      );
      return;
    }

    if (csvDataset === 'ledger') {
      downloadCsvFile(
        `mango_bank_ledger_${stamp}.csv`,
        [
          '거래ID',
          '거래일',
          '구분',
          '계좌',
          '분류',
          '거래처/고객',
          '거래금액',
          '통화',
          '원화환산액(KRW)',
          '메모',
        ],
        ledger.map((l) => [
          l.id,
          l.transactionDate,
          l.type,
          l.accountType,
          l.category,
          l.counterparty,
          l.amount,
          l.currency,
          l.krwAmount,
          l.memo,
        ])
      );
      return;
    }

    if (csvDataset === 'members') {
      downloadCsvFile(
        `mango_members_${stamp}.csv`,
        [
          '가입일시',
          '아이디',
          '이름',
          '휴대폰번호',
          '누적주문건수',
          '회원등급',
          '관리자메모',
        ],
        members.map((m) => [
          m.createdAt,
          m.id,
          m.name,
          m.phone,
          countOrdersForMember(m, orders),
          m.grade || '일반',
          m.adminMemo || '',
        ])
      );
      return;
    }

    downloadCsvFile(
      `mango_visitors_${stamp}.csv`,
      ['로그ID', '날짜', '접속일시', 'IP주소', '접속국가'],
      visitorLogs.map((v) => [v.id, v.dateKey, v.timestamp, v.ip, v.country])
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-2 sm:p-5 overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="망고의류 통합 관리자 대시보드"
    >
      <div
        className="w-full max-w-7xl bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 */}
        <div className="px-6 py-4 bg-zinc-950 text-white flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold tracking-tight">
                망고의류 통합 ERP &amp; 관리자 대시보드
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-amber-300">
                {adminSession
                  ? `${adminSession.name}${adminSession.position ? ` ${adminSession.position}` : ''} (${roleBadge.shortLabel})`
                  : '최고관리자'}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5 truncate">
              {currentRole === 'ADMIN'
                ? '방문자 통계 · 상품 · 업체 입고 · 창고 재고 · 배송/반품 · 통장 장부 · 공지/약관/사업자 · 직원 관리'
                : currentRole === 'SALES'
                  ? '영업/물류 담당 권한: 상품 등록 · 입고(원가 마스킹) · 재고 · 배송/반품 · 회원 · Q&A'
                  : '세무/회계 담당 권한: 매입 열람 · 매출/환불 열람 · 통장 입출금 장부 · 통합 엑셀 출력'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="관리자 대시보드 닫기"
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 모바일/태블릿 상단 가로 탭 */}
        <div className="lg:hidden px-4 py-2.5 border-b border-zinc-200 bg-zinc-50 flex items-center gap-2 overflow-x-auto shrink-0">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === item.id
                  ? 'bg-zinc-950 text-white'
                  : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* 데스크톱 좌측 사이드바 + 우측 본문 */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <aside className="hidden lg:flex w-60 shrink-0 border-r border-zinc-200 bg-zinc-50/70 flex-col p-3 gap-1 overflow-y-auto overscroll-contain">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors text-left cursor-pointer ${
                    isActive
                      ? 'bg-zinc-950 text-white'
                      : 'text-zinc-700 hover:bg-zinc-200/60 hover:text-zinc-950'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <span className={isActive ? 'text-amber-400' : 'text-zinc-500'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-zinc-800 text-amber-300'
                          : 'bg-zinc-200/80 text-zinc-700'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </aside>

          {/* 메인 컨텐츠 패널 */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 bg-white">
            {!canAccessTab(currentRole, activeTab) && (
              <div className="py-20 text-center space-y-2">
                <Shield className="w-8 h-8 text-zinc-400 mx-auto" />
                <p className="text-sm font-bold text-zinc-900">접근 권한이 없습니다.</p>
                <p className="text-xs text-zinc-500">
                  현재 로그인한 직무 등급({roleBadge.label})에서는 해당 메뉴를 열람할 수 없습니다.
                </p>
              </div>
            )}

            {/* TAB 1: 방문자 통계 */}
            {activeTab === 'visitors' && canAccessTab(currentRole, 'visitors') && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="p-6 rounded-xl border border-zinc-200 bg-[#FAF8F5]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-500">
                        오늘(일일) 실제 방문자 수
                      </span>
                      <Users className="w-4 h-4 text-amber-600" />
                    </div>
                    <p className="mt-3 text-3xl font-bold text-zinc-950 tabular-nums">
                      {todayVisitors.toLocaleString('ko-KR')}명
                    </p>
                    <p className="mt-1.5 text-xs text-zinc-500 tabular-nums">
                      기준일: {todayKey} · 동일 IP/세션 중복 및 관리자 제외
                    </p>
                  </div>

                  <div className="p-6 rounded-xl border border-zinc-200 bg-zinc-50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-500">
                        전체 누적 실제 방문자 수
                      </span>
                      <Globe className="w-4 h-4 text-zinc-700" />
                    </div>
                    <p className="mt-3 text-3xl font-bold text-zinc-950 tabular-nums">
                      {totalVisitors.toLocaleString('ko-KR')}명
                    </p>
                    <p className="mt-1.5 text-xs text-zinc-500">
                      실제 고객 접속 시 IP·국가 자동 조회 및 중복 필터링 집계
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-zinc-950">
                      최근 실제 방문자 접속 로그
                    </h3>
                    <span className="text-xs text-zinc-500 tabular-nums">
                      총 {visitorLogs.length}건
                    </span>
                  </div>

                  <div className="border border-zinc-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
                            <th className="py-3 px-4 font-semibold">접속 일시</th>
                            <th className="py-3 px-4 font-semibold">IP 주소</th>
                            <th className="py-3 px-4 font-semibold">접속 국가</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          {visitorLogs.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="py-10 text-center text-zinc-500">
                                아직 기록된 실제 방문자 로그가 없습니다. (관리자 로그인 중이거나 동일 일자 중복 접속은 집계되지 않습니다.)
                              </td>
                            </tr>
                          ) : (
                            visitorLogs
                              .slice()
                              .reverse()
                              .slice(0, 50)
                              .map((log) => (
                                <tr key={log.id} className="hover:bg-zinc-50/70">
                                  <td className="py-3 px-4 text-zinc-700 tabular-nums">
                                    {log.timestamp}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-zinc-900">
                                    {log.ip}
                                  </td>
                                  <td className="py-3 px-4 font-medium text-zinc-800">
                                    {log.country}
                                  </td>
                                </tr>
                              ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: 상품 등록 및 관리 */}
            {activeTab === 'products' && canAccessTab(currentRole, 'products') && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-6">
                  <form
                    onSubmit={handleProductSubmit}
                    className="p-5 rounded-xl border border-zinc-200 bg-zinc-50/60 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-zinc-950">
                        {editingProductId ? '기존 상품 정보 수정' : '새 상품 등록'}
                      </h3>
                      {editingProductId && (
                        <button
                          type="button"
                          onClick={resetProductForm}
                          className="text-xs text-zinc-600 hover:text-zinc-950 underline cursor-pointer"
                        >
                          수정 취소 (신규 등록으로)
                        </button>
                      )}
                    </div>

                    {productFormError && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                        {productFormError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          상품명 *
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="예: [망고 골프] 에어메쉬 쿨링 반팔 카라티"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          카테고리 *
                        </label>
                        <select
                          value={category}
                          onChange={(e) =>
                            setCategory(e.target.value as ExcludeAllCategory)
                          }
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                        >
                          {ADMIN_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          색상 옵션 (쉼표 구분)
                        </label>
                        <input
                          type="text"
                          value={colorsInput}
                          onChange={(e) => setColorsInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          정상가 (원)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={originalPrice}
                          onChange={(e) => setOriginalPrice(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm tabular-nums focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          판매가 (원) *
                        </label>
                        <input
                          type="number"
                          required
                          min={1000}
                          step={1000}
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm tabular-nums focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-semibold text-zinc-700">
                            사이즈 옵션 (쉼표 구분)
                          </label>
                          <div className="flex gap-1">
                            {SIZE_PRESETS.map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => setSizesInput(preset.value)}
                                className="px-2 py-0.5 rounded bg-zinc-200/80 hover:bg-zinc-300 text-[11px] font-medium text-zinc-700 cursor-pointer"
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          value={sizesInput}
                          onChange={(e) => setSizesInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <ImageUploader
                          mode="single"
                          label="대표 썸네일 이미지 (파일 업로드 또는 URL 입력)"
                          value={imageUrl}
                          onChange={(nextUrl) => {
                            setImageUrl(nextUrl);
                            if (!nextUrl) setImageSettings(undefined);
                          }}
                          displaySettings={imageSettings}
                          onChangeDisplaySettings={setImageSettings}
                          adjustTitle="대표 썸네일 이미지 사이즈/초점 조정"
                          adjustAspectClass="aspect-[4/3]"
                          buttonLabel="내 PC 파일 업로드"
                          urlPlaceholder="https://... 또는 아래 스튜디오 샘플 클릭"
                          sampleOptions={STUDIO_SAMPLE_IMAGES}
                          previewAspectClass="aspect-[4/3]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <ImageUploader
                          mode="multiple"
                          label="상세페이지 추가 사진 (다중 파일 업로드 · 순서 변경 · 사이즈/비율 조절)"
                          values={detailImageLayouts}
                          onChange={setDetailImageLayouts}
                          buttonLabel="내 PC 파일 업로드 (여러 장 선택)"
                          urlPlaceholder="https://... 추가 이미지 URL 입력 후 추가 클릭"
                          sampleOptions={DETAIL_SAMPLE_IMAGES}
                          previewAspectClass="aspect-[4/5]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          짧은 요약 설명 (우측 구매 패널용)
                        </label>
                        <textarea
                          rows={2}
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="원단, 핏감, 라운딩 활용도 등 짧은 요약 입력"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm focus:outline-none focus:border-amber-500 resize-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          상세페이지 긴 설명 (좌측 스토리텔링 본문)
                        </label>
                        <textarea
                          rows={3}
                          value={longDescription}
                          onChange={(e) => setLongDescription(e.target.value)}
                          placeholder="상세페이지 상단 에디토리얼 스토리, 원단 특장점, 스타일링 가이드를 자세히 입력해 주세요."
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm focus:outline-none focus:border-amber-500 resize-y"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                          <label className="block text-xs font-semibold text-zinc-700">
                            실측 사이즈 표 정보 (cm · 한 줄에 1사이즈)
                          </label>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setSizeMeasurementsInput(
                                  '95 | 어깨 44 | 가슴 51 | 총장 69 | 소매 22\n100 | 어깨 46 | 가슴 53.5 | 총장 71 | 소매 23\n105 | 어깨 48 | 가슴 56 | 총장 73 | 소매 24'
                                )
                              }
                              className="px-2 py-0.5 rounded bg-zinc-200/80 hover:bg-zinc-300 text-[11px] font-medium text-zinc-700 cursor-pointer"
                            >
                              상의 예시
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSizeMeasurementsInput(
                                  'S | 허리 39 | 엉덩이 48.5 | 총장 99 | 밑단 17\nM | 허리 41.5 | 엉덩이 51 | 총장 101 | 밑단 17.5\nL | 허리 44 | 엉덩이 53.5 | 총장 102 | 밑단 18'
                                )
                              }
                              className="px-2 py-0.5 rounded bg-zinc-200/80 hover:bg-zinc-300 text-[11px] font-medium text-zinc-700 cursor-pointer"
                            >
                              하의 예시
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={3}
                          value={sizeMeasurementsInput}
                          onChange={(e) => setSizeMeasurementsInput(e.target.value)}
                          placeholder="예: 95 | 어깨 44 | 가슴 51 | 총장 69 | 소매 22"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs font-mono focus:outline-none focus:border-amber-500 resize-y"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          소재 혼용률
                        </label>
                        <input
                          type="text"
                          value={specMaterial}
                          onChange={(e) => setSpecMaterial(e.target.value)}
                          placeholder="예: 나일론 78%, 폴리우레탄 22%"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          세탁 관리법
                        </label>
                        <input
                          type="text"
                          value={specWashingGuide}
                          onChange={(e) => setSpecWashingGuide(e.target.value)}
                          placeholder="예: 찬물 중성세제 단독 손세탁 권장"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="sm:col-span-2 grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                            신축성
                          </label>
                          <select
                            value={specElasticity}
                            onChange={(e) =>
                              setSpecElasticity(Number(e.target.value) as 1 | 2 | 3)
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs"
                          >
                            <option value={1}>없음</option>
                            <option value={2}>보통</option>
                            <option value={3}>좋음</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                            두께감
                          </label>
                          <select
                            value={specThickness}
                            onChange={(e) =>
                              setSpecThickness(Number(e.target.value) as 1 | 2 | 3)
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs"
                          >
                            <option value={1}>얇음</option>
                            <option value={2}>보통</option>
                            <option value={3}>두꺼움</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                            비침 정도
                          </label>
                          <select
                            value={specSheerness}
                            onChange={(e) =>
                              setSpecSheerness(Number(e.target.value) as 1 | 2 | 3)
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs"
                          >
                            <option value={1}>없음</option>
                            <option value={2}>약간</option>
                            <option value={3}>있음</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-amber-400" />
                      <span>{editingProductId ? '수정 내용 저장하기' : '새 상품 등록하기'}</span>
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-zinc-950">
                      등록 상품 목록 ({products.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        resetProductForm();
                        onResetSamples();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>초기 샘플 8종 복원</span>
                    </button>
                  </div>

                  {products.length === 0 ? (
                    <div className="py-16 text-center border border-dashed border-zinc-200 rounded-xl text-sm text-zinc-500">
                      등록된 상품이 없습니다.
                    </div>
                  ) : (
                    <ul className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                      {products.map((product) => (
                        <li
                          key={product.id}
                          className={`p-3.5 flex items-center justify-between gap-3 ${
                            editingProductId === product.id ? 'bg-amber-50/70' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-14 h-12 rounded-md overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200">
                              <ProductVisual
                                imageUrl={product.imageUrl}
                                imageSettings={product.imageSettings}
                                alt={product.name}
                                variant={product.illustrationVariant}
                                category={product.category}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[11px] text-zinc-500">{product.category}</p>
                              <p className="text-sm font-semibold text-zinc-950 truncate">
                                {product.name}
                              </p>
                              <p className="text-xs font-bold text-amber-700 tabular-nums">
                                {product.price.toLocaleString('ko-KR')}원
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditProduct(product)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 text-xs font-semibold hover:border-zinc-400 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>수정</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingProductId === product.id) resetProductForm();
                                onDeleteProduct(product.id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>삭제</span>
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: 업체별 입고 관리 */}
            {activeTab === 'inbounds' && canAccessTab(currentRole, 'inbounds') && (
              <SupplierInboundTab
                products={products}
                inbounds={inbounds}
                hideCosts={currentRole === 'SALES'}
                isReadOnly={currentRole === 'ACCOUNTING'}
                onAddInbound={onAddInbound}
                onMarkPaid={onMarkInboundPaid}
                onDeleteInbound={onDeleteInbound}
              />
            )}

            {/* TAB 4: 창고 재고 관리 */}
            {activeTab === 'inventory' && canAccessTab(currentRole, 'inventory') && (
              <WarehouseInventoryTab
                inventory={inventory}
                onAdjustStock={onAdjustStock}
              />
            )}

            {/* TAB 5: 고객 배송/반품 관리 */}
            {activeTab === 'orders' && canAccessTab(currentRole, 'orders') && (
              <OrderLogisticsTab
                products={products}
                orders={orders}
                isReadOnly={currentRole === 'ACCOUNTING'}
                onUpdateOrderStatus={onUpdateOrderStatus}
                onSaveTracking={onSaveTracking}
                onProcessReturn={onProcessReturn}
                onAddManualOrder={onAddManualOrder}
              />
            )}

            {/* TAB 6: 통장 및 입출금 관리 */}
            {activeTab === 'ledger' && canAccessTab(currentRole, 'ledger') && (
              <BankLedgerTab
                ledger={ledger}
                onAddLedgerEntry={onAddLedgerEntry}
                onDeleteLedgerEntry={onDeleteLedgerEntry}
              />
            )}

            {/* TAB 7: 공지사항, 약관/사업자 설정 및 엑셀 출력 */}
            {activeTab === 'notices_csv' && canAccessTab(currentRole, 'notices_csv') && (
              <div className="space-y-10">
                {/* 7-1: 통합 엑셀(CSV) 데이터 보기 및 다운로드 */}
                <section className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-zinc-950">
                        통합 엑셀(CSV) 데이터 보기 및 다운로드
                      </h3>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {currentRole === 'ACCOUNTING'
                          ? '주문매출·창고재고·통장장부·상품 내역을 UTF-8 BOM 엑셀 파일로 내보냅니다.'
                          : '상품·창고재고·주문배송·통장장부·회원목록·방문자로그를 UTF-8 BOM 엑셀 파일로 내보냅니다.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadCsv}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 transition-colors cursor-pointer shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      <span>선택 데이터 엑셀(.csv) 다운로드</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 p-1 bg-zinc-100 rounded-lg w-fit">
                    {(
                      [
                        { id: 'orders', label: `고객 주문/배송 내역 (${orders.length})` },
                        { id: 'inventory', label: `창고 재고 현황 (${inventory.length})` },
                        { id: 'ledger', label: `통장 입출금 장부 (${ledger.length})` },
                        { id: 'products', label: `상품 목록 (${products.length})` },
                        ...(currentRole === 'ADMIN'
                          ? [
                              {
                                id: 'members' as CsvDataset,
                                label: `회원 목록 (${members.length})`,
                              },
                              {
                                id: 'visitors' as CsvDataset,
                                label: `방문자 로그 (${visitorLogs.length})`,
                              },
                            ]
                          : []),
                      ] as { id: CsvDataset; label: string }[]
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setCsvDataset(tab.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          csvDataset === tab.id
                            ? 'bg-white text-zinc-950 shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="border border-zinc-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto max-h-[38vh]">
                      {csvDataset === 'products' && (
                        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                          <thead className="sticky top-0 bg-zinc-100 border-b border-zinc-200 text-zinc-700">
                            <tr>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">상품ID</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">카테고리</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">상품명</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold text-right">정상가</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold text-right">판매가</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">사이즈</th>
                              <th className="py-2.5 px-3 font-semibold">색상</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200">
                            {products.map((p) => (
                              <tr key={p.id} className="hover:bg-zinc-50">
                                <td className="py-2.5 px-3 border-r border-zinc-200 font-mono text-zinc-500">{p.id}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200">{p.category}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 font-semibold text-zinc-950">{p.name}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 text-right tabular-nums text-zinc-500">
                                  {p.originalPrice.toLocaleString('ko-KR')}원
                                </td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 text-right tabular-nums font-semibold">
                                  {p.price.toLocaleString('ko-KR')}원
                                </td>
                                <td className="py-2.5 px-3 border-r border-zinc-200">{p.sizes.join(', ')}</td>
                                <td className="py-2.5 px-3">{p.colors.join(', ')}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}

                      {csvDataset === 'inventory' && (
                        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                          <thead className="sticky top-0 bg-zinc-100 border-b border-zinc-200 text-zinc-700">
                            <tr>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">상품명</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">카테고리</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">옵션(사이즈/색상)</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold text-right">누적입고</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold text-right">누적출고</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold text-right">현재재고</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">상태</th>
                              <th className="py-2.5 px-3 font-semibold">최근 변경사유</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200">
                            {inventory.map((i) => (
                              <tr key={i.skuKey} className="hover:bg-zinc-50">
                                <td className="py-2.5 px-3 border-r border-zinc-200 font-semibold text-zinc-950">{i.productName}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200">{i.category}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200">{i.size} / {i.color}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 text-right tabular-nums">{i.totalInbound}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 text-right tabular-nums">{i.totalOutbound}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 text-right tabular-nums font-bold">{i.currentStock}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 font-semibold">{getStockStatusLabel(i.currentStock)}</td>
                                <td className="py-2.5 px-3 text-zinc-600">{i.lastAdjustmentNote || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}

                      {csvDataset === 'orders' && (
                        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                          <thead className="sticky top-0 bg-zinc-100 border-b border-zinc-200 text-zinc-700">
                            <tr>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">주문번호</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">주문일시</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">수령인</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">진행상태</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">택배사/운송장</th>
                              <th className="py-2.5 px-3 font-semibold text-right">총결제금액</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200">
                            {orders.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-10 text-center text-zinc-500">
                                  아직 접수된 주문 내역이 없습니다.
                                </td>
                              </tr>
                            ) : (
                              orders.map((o) => (
                                <tr key={o.orderNumber} className="hover:bg-zinc-50">
                                  <td className="py-2.5 px-3 border-r border-zinc-200 font-mono font-semibold">{o.orderNumber}</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 tabular-nums">{o.createdAt}</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200">{o.recipientName} ({o.phone})</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 font-semibold">{o.status}</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 font-mono">
                                    {o.trackingNumber ? `${o.courier} ${o.trackingNumber}` : '미등록'}
                                  </td>
                                  <td className="py-2.5 px-3 text-right tabular-nums font-bold">
                                    {o.totalAmount.toLocaleString('ko-KR')}원
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      )}

                      {csvDataset === 'ledger' && (
                        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                          <thead className="sticky top-0 bg-zinc-100 border-b border-zinc-200 text-zinc-700">
                            <tr>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">거래일</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">구분</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">계좌</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">분류</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">거래처/고객</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold text-right">거래금액</th>
                              <th className="py-2.5 px-3 font-semibold text-right">정산금액(KRW)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200">
                            {ledger.map((l) => (
                              <tr key={l.id} className="hover:bg-zinc-50">
                                <td className="py-2.5 px-3 border-r border-zinc-200 tabular-nums">{l.transactionDate}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 font-semibold">{l.type}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200">{l.accountType}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200">{l.category}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 font-medium">{l.counterparty}</td>
                                <td className="py-2.5 px-3 border-r border-zinc-200 text-right tabular-nums">
                                  {l.amount.toLocaleString('ko-KR')}원
                                </td>
                                <td className="py-2.5 px-3 text-right tabular-nums font-bold">
                                  {l.krwAmount.toLocaleString('ko-KR')}원
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}

                      {csvDataset === 'members' && (
                        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                          <thead className="sticky top-0 bg-zinc-100 border-b border-zinc-200 text-zinc-700">
                            <tr>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">가입일시</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">아이디</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">이름</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">휴대폰 번호</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold text-right">누적주문</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">등급</th>
                              <th className="py-2.5 px-3 font-semibold">관리 메모</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200">
                            {members.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="py-10 text-center text-zinc-500">
                                  가입된 회원이 없습니다.
                                </td>
                              </tr>
                            ) : (
                              members.map((m) => (
                                <tr key={m.id} className="hover:bg-zinc-50">
                                  <td className="py-2.5 px-3 border-r border-zinc-200 tabular-nums">{m.createdAt}</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 font-mono font-semibold">{m.id}</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 font-semibold">{m.name}</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 tabular-nums">{m.phone}</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 text-right tabular-nums font-semibold">
                                    {countOrdersForMember(m, orders)}건
                                  </td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 font-semibold">{m.grade || '일반'}</td>
                                  <td className="py-2.5 px-3 text-zinc-600">{m.adminMemo || '-'}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      )}

                      {csvDataset === 'visitors' && (
                        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                          <thead className="sticky top-0 bg-zinc-100 border-b border-zinc-200 text-zinc-700">
                            <tr>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">날짜</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">접속일시</th>
                              <th className="py-2.5 px-3 border-r border-zinc-200 font-semibold">IP 주소</th>
                              <th className="py-2.5 px-3 font-semibold">접속 국가</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200">
                            {visitorLogs.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="py-10 text-center text-zinc-500">
                                  기록된 방문자 로그가 없습니다.
                                </td>
                              </tr>
                            ) : (
                              visitorLogs.map((v) => (
                                <tr key={v.id} className="hover:bg-zinc-50">
                                  <td className="py-2.5 px-3 border-r border-zinc-200 tabular-nums">{v.dateKey}</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 tabular-nums">{v.timestamp}</td>
                                  <td className="py-2.5 px-3 border-r border-zinc-200 font-mono">{v.ip}</td>
                                  <td className="py-2.5 px-3">{v.country}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </section>

                {/* 7-2: 공지사항 통합 관리 (최고관리자 전용) */}
                {currentRole === 'ADMIN' && (
                <>
                <section className="pt-8 border-t border-zinc-200 grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-5">
                    <form
                      onSubmit={handleNoticeSubmit}
                      className="p-5 rounded-xl border border-zinc-200 bg-[#FAF8F5] space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-zinc-950">
                          {editingNoticeId ? '공지사항 수정' : '새 공지사항 등록'}
                        </h3>
                        {editingNoticeId && (
                          <button
                            type="button"
                            onClick={resetNoticeForm}
                            className="text-xs text-zinc-600 hover:text-zinc-950 underline cursor-pointer"
                          >
                            수정 취소
                          </button>
                        )}
                      </div>

                      {noticeFormError && (
                        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                          {noticeFormError}
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          공지 제목 *
                        </label>
                        <input
                          type="text"
                          required
                          value={noticeTitle}
                          onChange={(e) => setNoticeTitle(e.target.value)}
                          placeholder="예: 설 연휴 국내 택배 출고 및 도매 휴무 일정 안내"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          작성일 *
                        </label>
                        <input
                          type="date"
                          required
                          value={noticeDate}
                          onChange={(e) => setNoticeDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm tabular-nums focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          공지 내용 *
                        </label>
                        <textarea
                          rows={4}
                          required
                          value={noticeContent}
                          onChange={(e) => setNoticeContent(e.target.value)}
                          placeholder="고객에게 안내할 공지사항 상세 내용을 입력해 주세요."
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm focus:outline-none focus:border-amber-500 resize-none"
                        />
                      </div>

                      <div className="space-y-2.5 pt-1">
                        <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={noticePinned}
                            onChange={(e) => setNoticePinned(e.target.checked)}
                            className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
                          />
                          <span>중요 공지 상단 고정</span>
                        </label>

                        <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={noticePopup}
                            onChange={(e) => setNoticePopup(e.target.checked)}
                            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                          />
                          <span>웹사이트 첫 접속 시 팝업으로 띄우기</span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4 text-amber-400" />
                        <span>{editingNoticeId ? '공지 수정 저장' : '공지사항 등록하기'}</span>
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-zinc-950">
                        등록된 공지사항 목록 ({notices.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          resetNoticeForm();
                          onResetNotices();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>기본 공지 3건 복원</span>
                      </button>
                    </div>

                    {sortedNotices.length === 0 ? (
                      <div className="py-16 text-center border border-dashed border-zinc-200 rounded-xl text-sm text-zinc-500">
                        등록된 공지사항이 없습니다.
                      </div>
                    ) : (
                      <ul className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
                        {sortedNotices.map((item) => (
                          <li
                            key={item.id}
                            className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              editingNoticeId === item.id ? 'bg-amber-50/70' : 'bg-white'
                            }`}
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                {item.isPinned && (
                                  <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                                    <Pin className="w-3 h-3" />
                                    <span>상단고정</span>
                                  </span>
                                )}
                                {item.showAsEntryPopup && (
                                  <span className="font-bold text-zinc-950 bg-amber-100 px-1.5 py-0.5 rounded">
                                    첫 접속 팝업
                                  </span>
                                )}
                                <span className="text-zinc-400 tabular-nums">{item.date}</span>
                              </div>
                              <p className="text-sm font-semibold text-zinc-950 truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-zinc-500 line-clamp-1">
                                {item.content}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onPreviewNotice(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 text-xs font-semibold hover:border-zinc-400 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>미리보기</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartEditNotice(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 text-xs font-semibold hover:border-zinc-400 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>수정</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingNoticeId === item.id) resetNoticeForm();
                                  onDeleteNotice(item.id);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>삭제</span>
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>

                {/* 7-3: 이용약관 및 개인정보처리방침 관리 */}
                <section className="pt-8 border-t border-zinc-200">
                  <form onSubmit={handleSaveLegalSubmit} className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-zinc-950">
                          이용약관 및 개인정보처리방침 내용 수정 및 관리
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          고객들이 하단 푸터나 회원가입·주문서에서 확인하는 이용약관 및 개인정보처리방침 전문을 직접 수정하고 저장할 수 있습니다.
                        </p>
                      </div>
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-bold hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                      >
                        약관 내용 변경 저장
                      </button>
                    </div>

                    {legalSaveMessage && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                        {legalSaveMessage}
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-zinc-800">
                          이용약관 전문 (Terms of Service)
                        </label>
                        <textarea
                          rows={12}
                          value={adminTermsInput}
                          onChange={(e) => setAdminTermsInput(e.target.value)}
                          className="w-full p-3.5 rounded-xl border border-zinc-300 text-xs font-mono focus:outline-none focus:border-amber-500 resize-y bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-zinc-800">
                          개인정보처리방침 전문 (Privacy Policy)
                        </label>
                        <textarea
                          rows={12}
                          value={adminPrivacyInput}
                          onChange={(e) => setAdminPrivacyInput(e.target.value)}
                          className="w-full p-3.5 rounded-xl border border-zinc-300 text-xs font-mono focus:outline-none focus:border-amber-500 resize-y bg-white"
                        />
                      </div>
                    </div>
                  </form>
                </section>

                {/* 7-4: 하단 푸터 사업자 정보 및 고객센터 안내 설정 */}
                <section className="pt-8 border-t border-zinc-200">
                  <form onSubmit={handleSaveBusinessSubmit} className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="inline-flex items-center gap-2 text-sm font-bold text-zinc-950">
                          <Building2 className="w-4 h-4 text-amber-600" />
                          <span>하단 푸터(Footer) 사업자 정보 및 고객센터 설정</span>
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          상호명, 대표자명, 사업자번호, 통신판매업신고번호, 고객센터 운영시간·이메일·카카오톡 채널을 저장하면 쇼핑몰 하단에 즉시 반영됩니다.
                        </p>
                      </div>
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 transition-colors cursor-pointer shrink-0"
                      >
                        사업자 정보 저장
                      </button>
                    </div>

                    {bizSaveMessage && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                        {bizSaveMessage}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 rounded-xl border border-zinc-200 bg-zinc-50/70">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          상호명
                        </label>
                        <input
                          type="text"
                          value={bizDraft.companyName}
                          onChange={(e) =>
                            setBizDraft({ ...bizDraft, companyName: e.target.value })
                          }
                          placeholder="망고의류 (MANGO APPAREL)"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          대표자명
                        </label>
                        <input
                          type="text"
                          value={bizDraft.ceoName}
                          onChange={(e) =>
                            setBizDraft({ ...bizDraft, ceoName: e.target.value })
                          }
                          placeholder="미입력 시 '추후 기재 예정' 표시"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          사업자등록번호
                        </label>
                        <input
                          type="text"
                          value={bizDraft.businessNumber}
                          onChange={(e) =>
                            setBizDraft({ ...bizDraft, businessNumber: e.target.value })
                          }
                          placeholder="예: 123-45-67890"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          통신판매업신고번호
                        </label>
                        <input
                          type="text"
                          value={bizDraft.mailOrderNumber}
                          onChange={(e) =>
                            setBizDraft({ ...bizDraft, mailOrderNumber: e.target.value })
                          }
                          placeholder="예: 2026-서울강남-0000"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          고객센터 운영시간
                        </label>
                        <input
                          type="text"
                          value={bizDraft.csHours}
                          onChange={(e) =>
                            setBizDraft({ ...bizDraft, csHours: e.target.value })
                          }
                          placeholder="평일 10:00 ~ 17:00 (주말/공휴일 휴무)"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          고객센터 이메일 문의
                        </label>
                        <input
                          type="email"
                          value={bizDraft.csEmail}
                          onChange={(e) =>
                            setBizDraft({ ...bizDraft, csEmail: e.target.value })
                          }
                          placeholder="cs@mangoapparel.com"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          카카오톡 채널 아이디
                        </label>
                        <input
                          type="text"
                          value={bizDraft.kakaoChannelId}
                          onChange={(e) =>
                            setBizDraft({ ...bizDraft, kakaoChannelId: e.target.value })
                          }
                          placeholder="@망고의류"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="sm:col-span-2 lg:col-span-4">
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          카카오톡 채널 상담 링크 URL
                        </label>
                        <input
                          type="url"
                          value={bizDraft.kakaoChannelUrl}
                          onChange={(e) =>
                            setBizDraft({ ...bizDraft, kakaoChannelUrl: e.target.value })
                          }
                          placeholder="https://pf.kakao.com/..."
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs font-mono focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                  </form>
                </section>
                </>
                )}
              </div>
            )}

            {/* TAB 8: 회원 관리 */}
            {activeTab === 'members' && canAccessTab(currentRole, 'members') && (
              <MemberManagementTab
                members={members}
                orders={orders}
                onUpdateMember={onUpdateMember}
                onResetMemberPassword={onResetMemberPassword}
                onDeleteMember={onDeleteMember}
              />
            )}

            {/* TAB 9: 상품 문의 관리 */}
            {activeTab === 'inquiries' && canAccessTab(currentRole, 'inquiries') && (
              <ProductInquiryTab
                inquiries={inquiries}
                onSaveAnswer={onAnswerInquiry}
                onDeleteInquiry={onDeleteInquiry}
              />
            )}

            {/* TAB 10: 직원 및 권한 관리 (최고관리자 전용) */}
            {activeTab === 'staff' && currentRole === 'ADMIN' && (
              <StaffManagementTab
                staffAccounts={staffAccounts}
                onAddStaff={onAddStaff}
                onUpdateStaff={onUpdateStaff}
                onDeleteStaff={onDeleteStaff}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
