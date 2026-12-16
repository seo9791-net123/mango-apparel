import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import {
  DEFAULT_HERO_CONFIG,
  INITIAL_NOTICES,
  INITIAL_PRODUCTS,
  INITIAL_SLIDE_BANNERS,
} from './data/initialProducts';
import {
  DEFAULT_BUSINESS_INFO,
  INITIAL_INBOUNDS,
  INITIAL_INQUIRIES,
  INITIAL_INVENTORY,
  INITIAL_LEDGER,
  INITIAL_MEMBERS,
  INITIAL_ORDERS,
  INITIAL_STAFF_ACCOUNTS,
} from './data/initialErpData';
import {
  AdminSession,
  BankLedgerEntry,
  BusinessInfo,
  CartItem,
  HeroConfig,
  InventoryRecord,
  MemberAccount,
  MemberGrade,
  NoticeItem,
  OrderRecord,
  OrderReturnInfo,
  OrderStatus,
  Product,
  ProductCategory,
  ProductInquiry,
  PublicMemberSession,
  SlideBannerItem,
  StaffAccount,
  SupplierInboundRecord,
  VisitorLogEntry,
} from './types/store';
import {
  generateRandomSalt,
  getTodayDateKey,
  hashPasswordClient,
} from './utils/storeHelpers';
import { isQuotaExceededError } from './utils/imageCompression';
import {
  loadStateFromFirestore,
  saveStateToFirestore,
} from './services/firebaseSync';
import { Header } from './components/Header';
import { HeroAndSlideBanners } from './components/HeroAndSlideBanners';
import { NoticeSection } from './components/NoticeSection';
import { ProductGrid } from './components/ProductGrid';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { AuthModal } from './components/AuthModal';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { NoticeModal } from './components/NoticeModal';
import { ProductQnaBoardModal } from './components/ProductQnaBoardModal';
import { Footer } from './components/Footer';
import { LegalPolicyModal } from './components/LegalPolicyModal';

const STORAGE_PRODUCTS_KEY = 'mango_apparel_products_v3';
const STORAGE_CART_KEY = 'mango_apparel_cart_v1';
const STORAGE_MEMBERS_LEGACY_KEY = 'mango_apparel_members_v1';
const STORAGE_MEMBERS_KEY = 'mango_apparel_members_v2';
const STORAGE_MEMBER_SESSION_KEY = 'mango_apparel_member_session_v1';
const STORAGE_ADMIN_FLAG_KEY = 'mango_apparel_admin_flag_v1';
const STORAGE_ADMIN_SESSION_KEY = 'mango_apparel_admin_session_v1';
const STORAGE_ORDERS_KEY = 'mango_apparel_orders_v3';
const STORAGE_QUOTA_ERROR_MESSAGE =
  '저장 공간이 부족합니다. 불필요한 상품이나 배너를 삭제하거나 사진 장수를 줄여주세요.';
const STORAGE_INBOUNDS_KEY = 'mango_apparel_inbounds_v2';
const STORAGE_INVENTORY_KEY = 'mango_apparel_inventory_v2';
const STORAGE_LEDGER_KEY = 'mango_apparel_ledger_v2';
const STORAGE_INQUIRIES_KEY = 'mango_apparel_inquiries_v2';
const STORAGE_VISITORS_KEY = 'mango_apparel_visitors_v1';
const STORAGE_NOTICES_KEY = 'mango_apparel_notices_v3';
const STORAGE_NOTICE_HIDE_DATE_KEY = 'mango_apparel_notice_hide_date_v1';
const STORAGE_HERO_KEY = 'mango_apparel_hero_v2';
const STORAGE_BANNERS_KEY = 'mango_apparel_banners_v2';
const STORAGE_BUSINESS_KEY = 'mango_apparel_business_v1';
const STORAGE_STAFF_KEY = 'mango_apparel_staff_v1';
const SESSION_VISITED_KEY = 'mango_apparel_visited_session_v1';

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeHeroConfig(hero: HeroConfig): HeroConfig {
  if (!hero) return DEFAULT_HERO_CONFIG;
  if (
    hero.eyebrow?.includes('OVERSEAS') ||
    hero.headline?.includes('해외 직구') ||
    hero.description?.includes('해외 직구')
  ) {
    return {
      ...DEFAULT_HERO_CONFIG,
      imageUrl: hero.imageUrl || DEFAULT_HERO_CONFIG.imageUrl,
      imageSettings: hero.imageSettings,
    };
  }
  return hero;
}

function normalizeProducts(products: Product[]): Product[] {
  return products.map((p) => {
    const initialMatch = INITIAL_PRODUCTS.find((ip) => ip.id === p.id);
    if (
      initialMatch &&
      (p.description?.includes('해외') ||
        p.description?.includes('항공특송') ||
        p.originNote?.includes('해외'))
    ) {
      return {
        ...p,
        description: initialMatch.description,
        originNote: initialMatch.originNote,
      };
    }
    return {
      ...p,
      description: p.description
        .replace(/해외 직구/g, '국내 도·소매')
        .replace(/항공특송/g, '국내 택배'),
      originNote: p.originNote
        ? p.originNote
            .replace(/해외 직구 물류센터/g, '국내 물류센터')
            .replace(/해외 직구/g, '국내 도·소매')
            .replace(/항공특송/g, '국내 택배')
        : p.originNote,
    };
  });
}

function normalizeNotices(notices: NoticeItem[]): NoticeItem[] {
  return notices.map((n) => {
    const defaultMatch = INITIAL_NOTICES.find((dn) => dn.id === n.id);
    if (
      defaultMatch &&
      (n.title.includes('해외') ||
        n.title.includes('개인통관고유부호') ||
        n.title.includes('항공특송') ||
        n.content.includes('해외') ||
        n.content.includes('개인통관고유부호'))
    ) {
      return defaultMatch;
    }
    return n;
  });
}

function normalizeOrders(orders: OrderRecord[]): OrderRecord[] {
  return orders.map((o) => {
    const rawStatus = o.status as string;
    const status: OrderStatus =
      rawStatus === '해외직구 출고(항공특송)'
        ? '상품출고(국내택배)'
        : o.status;
    return {
      ...o,
      status,
    };
  });
}

function normalizeInbounds(inbounds: SupplierInboundRecord[]): SupplierInboundRecord[] {
  return inbounds.map((item) => {
    const isUsd = (item.currency as string) === 'USD';
    const krwTotal = item.krwEquivalent || item.totalAmount;
    const supplierName =
      item.supplierName === '해외 직구 거래처 (아우룸 텍스타일)'
        ? '아우룸 텍스타일 (국내 도매)'
        : item.supplierName;
    return {
      ...item,
      supplierName,
      currency: 'KRW',
      unitPrice: isUsd && item.quantity > 0 ? Math.round(krwTotal / item.quantity) : item.unitPrice,
      totalAmount: isUsd ? krwTotal : item.totalAmount,
      krwEquivalent: krwTotal,
    };
  });
}

function normalizeLedger(ledger: BankLedgerEntry[]): BankLedgerEntry[] {
  return ledger.map((l) => {
    const rawCategory = l.category as string;
    const rawAccount = l.accountType as string;
    const isUsd = (l.currency as string) === 'USD';
    return {
      ...l,
      category:
        rawCategory === '항공특송배송비' ? '국내택배배송비' : l.category,
      accountType:
        rawAccount === '해외 외화(USD) 통장'
          ? '도매 정산(KRW) 통장'
          : l.accountType,
      amount: isUsd ? l.krwAmount : l.amount,
      currency: 'KRW',
    };
  });
}

function normalizeInquiries(inquiries: ProductInquiry[]): ProductInquiry[] {
  return inquiries.map((inq) => ({
    ...inq,
    category:
      (inq.category as string) === '배송/통관 문의'
        ? '배송/도매 문의'
        : inq.category,
  }));
}

function normalizeLegalText(text: string | undefined): string {
  if (!text) return '';
  if (
    text.includes('해외 직구') ||
    text.includes('개인통관고유부호') ||
    text.includes('항공특송')
  ) {
    return '';
  }
  return text;
}

function loadStoredProducts(): Product[] {
  const parsed = loadJsonStorage<Product[]>(STORAGE_PRODUCTS_KEY, INITIAL_PRODUCTS);
  return Array.isArray(parsed) && parsed.length > 0
    ? normalizeProducts(parsed)
    : INITIAL_PRODUCTS;
}

function loadStoredNotices(): NoticeItem[] {
  const parsed = loadJsonStorage<NoticeItem[]>(STORAGE_NOTICES_KEY, INITIAL_NOTICES);
  return Array.isArray(parsed) ? normalizeNotices(parsed) : INITIAL_NOTICES;
}

function loadStoredBanners(): SlideBannerItem[] {
  const parsed = loadJsonStorage<SlideBannerItem[]>(
    STORAGE_BANNERS_KEY,
    INITIAL_SLIDE_BANNERS
  );
  return Array.isArray(parsed) ? parsed : INITIAL_SLIDE_BANNERS;
}

function loadStoredAdminSession(): AdminSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_ADMIN_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AdminSession;
      if (parsed && parsed.username && parsed.role) {
        return parsed;
      }
    }
    if (localStorage.getItem(STORAGE_ADMIN_FLAG_KEY) === 'true') {
      return {
        username: 'admin',
        name: '최고관리자',
        position: '',
        role: 'ADMIN',
      };
    }
  } catch {
    // ignore
  }
  return null;
}

function findEntryPopupNotice(notices: NoticeItem[]): NoticeItem | null {
  const sorted = [...notices].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.date.localeCompare(a.date);
  });
  return sorted.find((n) => n.showAsEntryPopup) || null;
}

function shouldShowInitialPopup(notices: NoticeItem[]): boolean {
  const entryNotice = findEntryPopupNotice(notices);
  if (!entryNotice) return false;
  try {
    const hiddenDate = localStorage.getItem(STORAGE_NOTICE_HIDE_DATE_KEY);
    return hiddenDate !== getTodayDateKey();
  } catch {
    return true;
  }
}

function loadStoredMembers(): MemberAccount[] {
  try {
    const rawV2 = localStorage.getItem(STORAGE_MEMBERS_KEY);
    if (rawV2) {
      const parsedV2 = JSON.parse(rawV2) as MemberAccount[];
      if (Array.isArray(parsedV2)) return parsedV2;
    }
    const rawV1 = localStorage.getItem(STORAGE_MEMBERS_LEGACY_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as MemberAccount[];
      if (Array.isArray(parsedV1) && parsedV1.length > 0) {
        const existingIds = new Set(parsedV1.map((m) => m.id));
        const extraSamples = INITIAL_MEMBERS.filter((s) => !existingIds.has(s.id));
        return [...parsedV1, ...extraSamples];
      }
    }
  } catch {
    // ignore
  }
  return INITIAL_MEMBERS;
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(loadStoredProducts);
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadJsonStorage<CartItem[]>(STORAGE_CART_KEY, [])
  );
  const [members, setMembers] = useState<MemberAccount[]>(loadStoredMembers);
  const [currentMember, setCurrentMember] = useState<PublicMemberSession | null>(() =>
    loadJsonStorage<PublicMemberSession | null>(STORAGE_MEMBER_SESSION_KEY, null)
  );
  const [adminSession, setAdminSession] = useState<AdminSession | null>(
    loadStoredAdminSession
  );
  const isAdmin = Boolean(adminSession);
  const currentAdminRole = adminSession?.role || null;
  const isSuperAdmin = currentAdminRole === 'ADMIN';
  const canManageOps = currentAdminRole === 'ADMIN' || currentAdminRole === 'SALES';
  const canManageLedger =
    currentAdminRole === 'ADMIN' || currentAdminRole === 'ACCOUNTING';
  const canAnswerQna = currentAdminRole === 'ADMIN' || currentAdminRole === 'SALES';

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    const parsed = loadJsonStorage<OrderRecord[]>(STORAGE_ORDERS_KEY, INITIAL_ORDERS);
    return Array.isArray(parsed) ? normalizeOrders(parsed) : INITIAL_ORDERS;
  });
  const [inbounds, setInbounds] = useState<SupplierInboundRecord[]>(() => {
    const parsed = loadJsonStorage<SupplierInboundRecord[]>(
      STORAGE_INBOUNDS_KEY,
      INITIAL_INBOUNDS
    );
    return Array.isArray(parsed) ? normalizeInbounds(parsed) : INITIAL_INBOUNDS;
  });
  const [inventory, setInventory] = useState<InventoryRecord[]>(() => {
    const parsed = loadJsonStorage<InventoryRecord[]>(
      STORAGE_INVENTORY_KEY,
      INITIAL_INVENTORY
    );
    return Array.isArray(parsed) ? parsed : INITIAL_INVENTORY;
  });
  const [ledger, setLedger] = useState<BankLedgerEntry[]>(() => {
    const parsed = loadJsonStorage<BankLedgerEntry[]>(
      STORAGE_LEDGER_KEY,
      INITIAL_LEDGER
    );
    return Array.isArray(parsed) ? normalizeLedger(parsed) : INITIAL_LEDGER;
  });
  const [inquiries, setInquiries] = useState<ProductInquiry[]>(() => {
    const parsed = loadJsonStorage<ProductInquiry[]>(
      STORAGE_INQUIRIES_KEY,
      INITIAL_INQUIRIES
    );
    return Array.isArray(parsed) ? normalizeInquiries(parsed) : INITIAL_INQUIRIES;
  });
  const [visitorLogs, setVisitorLogs] = useState<VisitorLogEntry[]>(() =>
    loadJsonStorage<VisitorLogEntry[]>(STORAGE_VISITORS_KEY, [])
  );
  const [notices, setNotices] = useState<NoticeItem[]>(loadStoredNotices);
  const [heroConfig, setHeroConfig] = useState<HeroConfig>(() =>
    normalizeHeroConfig(
      loadJsonStorage<HeroConfig>(STORAGE_HERO_KEY, DEFAULT_HERO_CONFIG)
    )
  );
  const [banners, setBanners] = useState<SlideBannerItem[]>(loadStoredBanners);
  const [businessInfo, setBusinessInfo] = useState<BusinessInfo>(() =>
    loadJsonStorage<BusinessInfo>(STORAGE_BUSINESS_KEY, DEFAULT_BUSINESS_INFO)
  );
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>(() => {
    const parsed = loadJsonStorage<StaffAccount[]>(
      STORAGE_STAFF_KEY,
      INITIAL_STAFF_ACCOUNTS
    );
    return Array.isArray(parsed) ? parsed : INITIAL_STAFF_ACCOUNTS;
  });

  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('전체상품');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartInitialStep, setCartInitialStep] = useState<'cart' | 'checkout'>('cart');
  const [isMemberAuthOpen, setIsMemberAuthOpen] = useState(false);
  const [isAdminAuthOpen, setIsAdminAuthOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  const [isHeroBannerEditorOpen, setIsHeroBannerEditorOpen] = useState(false);
  const [isQnaModalOpen, setIsQnaModalOpen] = useState(false);

  const [customTermsText, setCustomTermsText] = useState<string>(() =>
    normalizeLegalText(localStorage.getItem('mango_apparel_terms_v1') || '')
  );
  const [customPrivacyText, setCustomPrivacyText] = useState<string>(() =>
    normalizeLegalText(localStorage.getItem('mango_apparel_privacy_v1') || '')
  );
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy'>('terms');

  const handleOpenTerms = () => {
    setLegalModalType('terms');
    setLegalModalOpen(true);
  };
  const handleOpenPrivacy = () => {
    setLegalModalType('privacy');
    setLegalModalOpen(true);
  };
  const handleSaveLegalPolicies = (terms: string, privacy: string) => {
    if (!isSuperAdmin) return;
    setCustomTermsText(terms);
    setCustomPrivacyText(privacy);
    try {
      localStorage.setItem('mango_apparel_terms_v1', terms);
      localStorage.setItem('mango_apparel_privacy_v1', privacy);
    } catch {}
    saveStateToFirestore({
      products,
      cart,
      members,
      orders,
      inbounds,
      inventory,
      ledger,
      inquiries,
      visitorLogs,
      notices,
      heroConfig,
      banners,
      termsText: terms,
      privacyText: privacy,
      businessInfo,
      staffAccounts,
    });
    showToast('이용약관 및 개인정보처리방침 내용이 저장되었습니다.');
  };

  // 공지 팝업 상태 (첫 접속 팝업 또는 공지 클릭 상세 보기)
  const [activeNoticeModal, setActiveNoticeModal] = useState<{
    notice: NoticeItem;
    mode: 'entry' | 'detail';
  } | null>(() => {
    const initialNotices = loadStoredNotices();
    if (shouldShowInitialPopup(initialNotices)) {
      const target = findEntryPopupNotice(initialNotices);
      if (target) return { notice: target, mode: 'entry' };
    }
    return null;
  });

  const [toastState, setToastState] = useState<{
    message: string;
    variant: 'info' | 'error';
  } | null>(null);

  const gridRef = useRef<HTMLElement | null>(null);
  const visitorTrackedRef = useRef(false);

  const showToast = useCallback(
    (message: string, variant: 'info' | 'error' = 'info') => {
      setToastState({ message, variant });
    },
    []
  );

  const persistStorage = useCallback(
    (key: string, value: unknown): boolean => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (err) {
        if (isQuotaExceededError(err)) {
          showToast(STORAGE_QUOTA_ERROR_MESSAGE, 'error');
        }
        return false;
      }
    },
    [showToast]
  );

  // LocalStorage 동기화
  useEffect(() => {
    persistStorage(STORAGE_PRODUCTS_KEY, products);
  }, [products, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_CART_KEY, cart);
  }, [cart, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_MEMBERS_KEY, members);
  }, [members, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_INQUIRIES_KEY, inquiries);
  }, [inquiries, persistStorage]);

  useEffect(() => {
    try {
      if (currentMember) {
        localStorage.setItem(STORAGE_MEMBER_SESSION_KEY, JSON.stringify(currentMember));
      } else {
        localStorage.removeItem(STORAGE_MEMBER_SESSION_KEY);
      }
    } catch (err) {
      if (isQuotaExceededError(err)) {
        showToast(STORAGE_QUOTA_ERROR_MESSAGE, 'error');
      }
    }
  }, [currentMember, showToast]);

  useEffect(() => {
    persistStorage(STORAGE_ORDERS_KEY, orders);
  }, [orders, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_INBOUNDS_KEY, inbounds);
  }, [inbounds, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_INVENTORY_KEY, inventory);
  }, [inventory, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_LEDGER_KEY, ledger);
  }, [ledger, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_VISITORS_KEY, visitorLogs);
  }, [visitorLogs, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_NOTICES_KEY, notices);
  }, [notices, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_HERO_KEY, heroConfig);
  }, [heroConfig, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_BANNERS_KEY, banners);
  }, [banners, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_BUSINESS_KEY, businessInfo);
  }, [businessInfo, persistStorage]);

  useEffect(() => {
    persistStorage(STORAGE_STAFF_KEY, staffAccounts);
  }, [staffAccounts, persistStorage]);

  const [isRemoteLoaded, setIsRemoteLoaded] = useState(false);

  // Firebase 실시간 동기화 (마운트 시 로드, 변경 시 클라우드 저장)
  useEffect(() => {
    let cancelled = false;
    loadStateFromFirestore()
      .then((remote) => {
        if (cancelled || !remote) return;
        if (remote.products) setProducts(normalizeProducts(remote.products));
        if (remote.cart) setCart(remote.cart);
        if (remote.members) setMembers(remote.members);
        if (remote.orders) setOrders(normalizeOrders(remote.orders));
        if (remote.inbounds) setInbounds(normalizeInbounds(remote.inbounds));
        if (remote.inventory) setInventory(remote.inventory);
        if (remote.ledger) setLedger(normalizeLedger(remote.ledger));
        if (remote.inquiries) setInquiries(normalizeInquiries(remote.inquiries));
        if (remote.visitorLogs) setVisitorLogs(remote.visitorLogs);
        if (remote.notices) setNotices(normalizeNotices(remote.notices));
        if (remote.heroConfig) setHeroConfig(normalizeHeroConfig(remote.heroConfig));
        if (remote.banners) setBanners(remote.banners);
        if (remote.termsText !== undefined) {
          setCustomTermsText(normalizeLegalText(remote.termsText));
        }
        if (remote.privacyText !== undefined) {
          setCustomPrivacyText(normalizeLegalText(remote.privacyText));
        }
        if (remote.businessInfo) setBusinessInfo(remote.businessInfo);
        if (remote.staffAccounts) setStaffAccounts(remote.staffAccounts);
        showToast("Firebase('mango-apparel') 클라우드 데이터 연동 완료");
      })
      .finally(() => {
        if (!cancelled) {
          setIsRemoteLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  useEffect(() => {
    if (!isRemoteLoaded) return;
    const timer = window.setTimeout(() => {
      saveStateToFirestore({
        products,
        cart,
        members,
        orders,
        inbounds,
        inventory,
        ledger,
        inquiries,
        visitorLogs,
        notices,
        heroConfig,
        banners,
        termsText: customTermsText,
        privacyText: customPrivacyText,
        businessInfo,
        staffAccounts,
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [
    isRemoteLoaded,
    products,
    cart,
    members,
    orders,
    inbounds,
    inventory,
    ledger,
    inquiries,
    visitorLogs,
    notices,
    heroConfig,
    banners,
    customTermsText,
    customPrivacyText,
    businessInfo,
    staffAccounts,
  ]);

  // 실제 방문자 IP 및 국가 조회 (관리자 로그인 상태 & 당일 동일 IP/세션 제외)
  useEffect(() => {
    if (visitorTrackedRef.current) return;
    visitorTrackedRef.current = true;

    const alreadyAdmin = Boolean(loadStoredAdminSession());
    if (alreadyAdmin) return;

    try {
      if (sessionStorage.getItem(SESSION_VISITED_KEY) === '1') {
        return;
      }
    } catch {
      // ignore
    }

    let cancelled = false;

    const recordRealVisitor = async () => {
      let ip = '';
      let country = 'Unknown';

      try {
        const res = await fetch('https://ipapi.co/json/');
        if (res.ok) {
          const data = (await res.json()) as {
            ip?: string;
            country_name?: string;
            country?: string;
          };
          if (data.ip) {
            ip = data.ip;
            country = data.country_name || data.country || 'Unknown';
          }
        }
      } catch {
        // fallback below
      }

      if (!ip) {
        try {
          const res = await fetch('https://api.ipify.org?format=json');
          if (res.ok) {
            const data = (await res.json()) as { ip?: string };
            if (data.ip) {
              ip = data.ip;
              country = '미확인';
            }
          }
        } catch {
          // ignore
        }
      }

      if (cancelled || !ip || Boolean(loadStoredAdminSession())) return;

      const todayKey = getTodayDateKey();
      try {
        sessionStorage.setItem(SESSION_VISITED_KEY, '1');
      } catch {
        // ignore
      }

      setVisitorLogs((prev) => {
        const duplicateToday = prev.some(
          (entry) => entry.dateKey === todayKey && entry.ip === ip
        );
        if (duplicateToday) return prev;

        const newEntry: VisitorLogEntry = {
          id: `v-${Date.now()}`,
          dateKey: todayKey,
          timestamp: new Date().toLocaleString('ko-KR'),
          ip,
          country,
        };
        return [...prev, newEntry];
      });
    };

    recordRealVisitor();

    return () => {
      cancelled = true;
    };
  }, []);

  // 토스트 자동 닫기
  useEffect(() => {
    if (!toastState) return;
    const duration = toastState.variant === 'error' ? 5200 : 2600;
    const timer = window.setTimeout(() => setToastState(null), duration);
    return () => window.clearTimeout(timer);
  }, [toastState]);

  // 모든 모달/팝업 열릴 때 배경 스크롤 완전 잠금
  const isAnyModalOpen =
    Boolean(selectedProduct) ||
    isCartOpen ||
    isMemberAuthOpen ||
    isAdminAuthOpen ||
    (isAdmin && isAdminDashboardOpen) ||
    isHeroBannerEditorOpen ||
    isQnaModalOpen ||
    legalModalOpen ||
    Boolean(activeNoticeModal);

  useEffect(() => {
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isAnyModalOpen]);

  const handleSelectCategory = (category: ProductCategory) => {
    setSelectedCategory(category);
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const upsertCartItem = (
    product: Product,
    size: string,
    color: string,
    quantity: number
  ) => {
    const key = `${product.id}__${size}__${color}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          imageUrl: product.imageUrl,
          illustrationVariant: product.illustrationVariant,
          size,
          color,
          quantity,
        },
      ];
    });
  };

  const handleAddToCart = (
    product: Product,
    size: string,
    color: string,
    quantity: number
  ) => {
    upsertCartItem(product, size, color, quantity);
    setSelectedProduct(null);
    showToast(`장바구니에 "${product.name}" (${size}) 담았습니다.`);
  };

  const handleBuyNow = (
    product: Product,
    size: string,
    color: string,
    quantity: number
  ) => {
    upsertCartItem(product, size, color, quantity);
    setSelectedProduct(null);
    setCartInitialStep('checkout');
    setIsCartOpen(true);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const shouldTriggerFulfillment = (status: OrderStatus): boolean =>
    status === '결제완료(출고준비)' ||
    status === '상품출고(국내택배)' ||
    status === '배송완료';

  const applyInventoryDelta = (
    items: CartItem[],
    direction: 'deduct' | 'restore'
  ) => {
    const today = getTodayDateKey();
    setInventory((prev) => {
      const next = [...prev];
      for (const item of items) {
        const skuKey = `${item.productId}__${item.size}__${item.color}`;
        const idx = next.findIndex((inv) => inv.skuKey === skuKey);
        if (idx >= 0) {
          const existing = next[idx];
          if (direction === 'deduct') {
            next[idx] = {
              ...existing,
              totalOutbound: existing.totalOutbound + item.quantity,
              currentStock: Math.max(0, existing.currentStock - item.quantity),
              updatedAt: today,
            };
          } else {
            next[idx] = {
              ...existing,
              totalOutbound: Math.max(0, existing.totalOutbound - item.quantity),
              currentStock: existing.currentStock + item.quantity,
              lastAdjustmentNote: '반품 입고 자동 복구',
              updatedAt: today,
            };
          }
        } else if (direction === 'deduct') {
          const catalogMatch = products.find((p) => p.id === item.productId);
          next.unshift({
            skuKey,
            productId: item.productId,
            productName: item.name,
            category: item.category,
            imageUrl: catalogMatch?.imageUrl || item.imageUrl,
            illustrationVariant:
              catalogMatch?.illustrationVariant || item.illustrationVariant,
            size: item.size,
            color: item.color,
            totalInbound: 0,
            totalOutbound: item.quantity,
            currentStock: 0,
            lastAdjustmentNote: '주문 출고 자동 생성 (미입고 SKU)',
            updatedAt: today,
          });
        } else {
          const catalogMatch = products.find((p) => p.id === item.productId);
          next.unshift({
            skuKey,
            productId: item.productId,
            productName: item.name,
            category: item.category,
            imageUrl: catalogMatch?.imageUrl || item.imageUrl,
            illustrationVariant:
              catalogMatch?.illustrationVariant || item.illustrationVariant,
            size: item.size,
            color: item.color,
            totalInbound: item.quantity,
            totalOutbound: 0,
            currentStock: item.quantity,
            lastAdjustmentNote: '반품 입고 자동 복구',
            updatedAt: today,
          });
        }
      }
      return next;
    });
  };

  const recordOrderDepositToLedger = (order: OrderRecord) => {
    const today = getTodayDateKey();
    const methodLabel =
      order.paymentMethod === 'bank_transfer'
        ? `무통장입금(${order.depositorName || order.recipientName})`
        : order.easyPayProvider || '간편결제';
    const entry: BankLedgerEntry = {
      id: `ldg-sale-${order.orderNumber}-${Date.now()}`,
      transactionDate: today,
      type: '입금',
      accountType: '한국 원화(KRW) 통장',
      category: '상품판매매출',
      counterparty: order.recipientName,
      amount: order.totalAmount,
      currency: 'KRW',
      krwAmount: order.totalAmount,
      memo: `주문 ${order.orderNumber} 판매 입금 (${methodLabel})`,
      linkedRefId: order.orderNumber,
    };
    setLedger((prev) => [entry, ...prev]);
  };

  const handleOrderCompleted = (order: OrderRecord) => {
    const paid = shouldTriggerFulfillment(order.status);
    const finalized: OrderRecord = paid
      ? { ...order, stockDeducted: true, paymentRecorded: true }
      : order;

    setOrders((prev) => [finalized, ...prev]);
    if (paid) {
      applyInventoryDelta(order.items, 'deduct');
      recordOrderDepositToLedger(finalized);
    }
  };

  // 회원/관리자·직원 인증 핸들러
  const handleMemberLoginSuccess = (session: PublicMemberSession) => {
    setAdminSession(null);
    try {
      localStorage.removeItem(STORAGE_ADMIN_FLAG_KEY);
      localStorage.removeItem(STORAGE_ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
    setCurrentMember(session);
    showToast(`${session.name}님 환영합니다.`);
  };

  const handleRegisterMember = (newMember: MemberAccount) => {
    setMembers((prev) => [...prev, newMember]);
  };

  const handleAdminLoginSuccess = (session: AdminSession) => {
    setCurrentMember(null);
    setAdminSession(session);
    try {
      localStorage.setItem(STORAGE_ADMIN_FLAG_KEY, 'true');
      localStorage.setItem(STORAGE_ADMIN_SESSION_KEY, JSON.stringify(session));
    } catch {
      // ignore
    }
    setIsAdminDashboardOpen(true);
    showToast(
      session.role === 'ADMIN' && session.username === 'admin'
        ? '최고관리자 모드로 로그인되었습니다.'
        : `${session.name}${session.position ? ` ${session.position}` : ''} 계정으로 로그인되었습니다.`
    );
  };

  const handleLogout = () => {
    const wasAdmin = isAdmin;
    setCurrentMember(null);
    setAdminSession(null);
    setIsAdminDashboardOpen(false);
    try {
      localStorage.removeItem(STORAGE_ADMIN_FLAG_KEY);
      localStorage.removeItem(STORAGE_ADMIN_SESSION_KEY);
      localStorage.removeItem(STORAGE_MEMBER_SESSION_KEY);
    } catch {
      // ignore
    }
    showToast(wasAdmin ? '관리자/직원 로그아웃 되었습니다.' : '로그아웃 되었습니다.');
  };

  // 권한별 상품/공지/히어로/배너 관리 핸들러
  const handleAddProduct = (newProduct: Product): boolean => {
    if (!canManageOps) return false;
    const nextProducts = [newProduct, ...products];
    if (!persistStorage(STORAGE_PRODUCTS_KEY, nextProducts)) {
      return false;
    }
    setProducts(nextProducts);
    setSelectedCategory('전체상품');
    showToast(`새 상품 "${newProduct.name}"이(가) 등록되었습니다.`);
    return true;
  };

  const handleUpdateProduct = (updatedProduct: Product): boolean => {
    if (!canManageOps) return false;
    const nextProducts = products.map((p) =>
      p.id === updatedProduct.id ? updatedProduct : p
    );
    if (!persistStorage(STORAGE_PRODUCTS_KEY, nextProducts)) {
      return false;
    }
    setProducts(nextProducts);
    showToast(`"${updatedProduct.name}" 정보가 수정되었습니다.`);
    return true;
  };

  const handleDeleteProduct = (productId: string) => {
    if (!canManageOps) return;
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    showToast('선택한 상품이 삭제되었습니다.');
  };

  const handleResetSamples = () => {
    if (!canManageOps) return;
    setProducts(INITIAL_PRODUCTS);
    showToast('초기 샘플 상품 8종으로 복원되었습니다.');
  };

  const handleAddNotice = (newNotice: NoticeItem) => {
    if (!isSuperAdmin) return;
    setNotices((prev) => [newNotice, ...prev]);
    showToast('새 공지사항이 등록되었습니다.');
  };

  const handleUpdateNotice = (updatedNotice: NoticeItem) => {
    if (!isSuperAdmin) return;
    setNotices((prev) =>
      prev.map((n) => (n.id === updatedNotice.id ? updatedNotice : n))
    );
    showToast('공지사항이 수정되었습니다.');
  };

  const handleDeleteNotice = (noticeId: string) => {
    if (!isSuperAdmin) return;
    setNotices((prev) => prev.filter((n) => n.id !== noticeId));
    showToast('공지사항이 삭제되었습니다.');
  };

  const handleResetNotices = () => {
    if (!isSuperAdmin) return;
    setNotices(INITIAL_NOTICES);
    showToast('기본 공지사항 3건으로 복원되었습니다.');
  };

  const handleUpdateHero = (nextHero: HeroConfig): boolean => {
    if (!isSuperAdmin) return false;
    if (!persistStorage(STORAGE_HERO_KEY, nextHero)) {
      return false;
    }
    setHeroConfig(nextHero);
    showToast('메인 히어로 영역이 업데이트되었습니다.');
    return true;
  };

  const handleSaveBanner = (banner: SlideBannerItem, isNew: boolean): boolean => {
    if (!isSuperAdmin) return false;
    const nextBanners = isNew
      ? [...banners, banner]
      : banners.map((b) => (b.id === banner.id ? banner : b));
    if (!persistStorage(STORAGE_BANNERS_KEY, nextBanners)) {
      return false;
    }
    setBanners(nextBanners);
    showToast(isNew ? '새 슬라이드 배너가 추가되었습니다.' : '슬라이드 배너가 수정되었습니다.');
    return true;
  };

  const handleDeleteBanner = (bannerId: string) => {
    if (!isSuperAdmin) return;
    setBanners((prev) => prev.filter((b) => b.id !== bannerId));
    showToast('슬라이드 배너가 삭제되었습니다.');
  };

  // ERP 통합 관리 핸들러 (입고 · 재고 · 배송/반품 · 통장장부)
  const handleAddInbound = (record: SupplierInboundRecord) => {
    if (!canManageOps) return;
    setInbounds((prev) => [record, ...prev]);

    const skuKey = `${record.productId}__${record.size}__${record.color}`;
    const today = getTodayDateKey();
    setInventory((prev) => {
      const idx = prev.findIndex((i) => i.skuKey === skuKey);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          totalInbound: next[idx].totalInbound + record.quantity,
          currentStock: next[idx].currentStock + record.quantity,
          lastAdjustmentNote: `업체 입고 (+${record.quantity}개 / ${record.supplierName})`,
          updatedAt: today,
        };
        return next;
      }
      const catalogMatch = products.find((p) => p.id === record.productId);
      const created: InventoryRecord = {
        skuKey,
        productId: record.productId,
        productName: record.productName,
        category: record.category,
        imageUrl: catalogMatch?.imageUrl || '',
        illustrationVariant: catalogMatch?.illustrationVariant,
        size: record.size,
        color: record.color,
        totalInbound: record.quantity,
        totalOutbound: 0,
        currentStock: record.quantity,
        lastAdjustmentNote: `신규 입고 등록 (${record.supplierName})`,
        updatedAt: today,
      };
      return [created, ...prev];
    });

    if (record.paymentStatus === '지급완료') {
      const ledgerEntry: BankLedgerEntry = {
        id: `ldg-inb-${record.id}`,
        transactionDate: record.inboundDate,
        type: '출금',
        accountType: '한국 원화(KRW) 통장',
        category: '업체매입대금',
        counterparty: record.supplierName,
        amount: record.totalAmount,
        currency: 'KRW',
        krwAmount: record.krwEquivalent,
        memo: `${record.productName} (${record.size}/${record.color} x${record.quantity}) 매입 정산`,
        linkedRefId: record.id,
      };
      setLedger((prev) => [ledgerEntry, ...prev]);
    }

    showToast(
      `입고 등록 완료: 창고 재고 +${record.quantity}개 반영${
        record.paymentStatus === '지급완료' ? ' 및 통장 출금 기록' : ''
      }`
    );
  };

  const handleMarkInboundPaid = (inboundId: string) => {
    if (!canManageOps) return;
    const target = inbounds.find((i) => i.id === inboundId);
    if (!target || target.paymentStatus === '지급완료') return;

    setInbounds((prev) =>
      prev.map((i) =>
        i.id === inboundId ? { ...i, paymentStatus: '지급완료' } : i
      )
    );

    const ledgerEntry: BankLedgerEntry = {
      id: `ldg-inb-pay-${Date.now()}`,
      transactionDate: getTodayDateKey(),
      type: '출금',
      accountType: '한국 원화(KRW) 통장',
      category: '업체매입대금',
      counterparty: target.supplierName,
      amount: target.totalAmount,
      currency: 'KRW',
      krwAmount: target.krwEquivalent,
      memo: `${target.productName} (${target.quantity}개) 미지급 매입대금 정산 완료`,
      linkedRefId: target.id,
    };
    setLedger((prev) => [ledgerEntry, ...prev]);
    showToast(`"${target.supplierName}" 매입대금 지급완료 및 통장 출금 반영되었습니다.`);
  };

  const handleDeleteInbound = (inboundId: string) => {
    if (!canManageOps) return;
    setInbounds((prev) => prev.filter((i) => i.id !== inboundId));
    showToast('선택한 입고 내역이 삭제되었습니다.');
  };

  const handleAdjustStock = (
    skuKey: string,
    mode: 'set' | 'defect',
    amount: number,
    reason: string
  ) => {
    if (!canManageOps) return;
    const today = getTodayDateKey();
    setInventory((prev) =>
      prev.map((item) => {
        if (item.skuKey !== skuKey) return item;
        const nextStock =
          mode === 'set' ? amount : Math.max(0, item.currentStock - amount);
        return {
          ...item,
          currentStock: nextStock,
          lastAdjustmentNote:
            mode === 'defect'
              ? `[불량/분실 차감 ${amount}개] ${reason}`
              : `[실사 조정] ${reason}`,
          updatedAt: today,
        };
      })
    );
    showToast('창고 재고 수량이 조정되었습니다.');
  };

  const handleUpdateOrderStatus = (orderNumber: string, newStatus: OrderStatus) => {
    if (!canManageOps) return;
    const target = orders.find((o) => o.orderNumber === orderNumber);
    if (!target) return;

    const trigger = shouldTriggerFulfillment(newStatus);
    if (trigger && !target.stockDeducted) {
      applyInventoryDelta(target.items, 'deduct');
    }
    if (trigger && !target.paymentRecorded) {
      recordOrderDepositToLedger(target);
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber
          ? {
              ...o,
              status: newStatus,
              stockDeducted: o.stockDeducted || trigger,
              paymentRecorded: o.paymentRecorded || trigger,
            }
          : o
      )
    );
    showToast(`주문 ${orderNumber} 상태가 "${newStatus}"(으)로 변경되었습니다.`);
  };

  const handleSaveTracking = (
    orderNumber: string,
    courier: string,
    trackingNumber: string
  ) => {
    if (!canManageOps) return;
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber ? { ...o, courier, trackingNumber } : o
      )
    );
    showToast(`주문 ${orderNumber} 운송장 번호가 저장되었습니다.`);
  };

  const handleProcessReturn = (
    orderNumber: string,
    returnInfo: OrderReturnInfo
  ) => {
    if (!canManageOps) return;
    const target = orders.find((o) => o.orderNumber === orderNumber);
    if (!target) return;

    if (returnInfo.restoreStock && target.stockDeducted) {
      applyInventoryDelta(target.items, 'restore');
    }

    if (returnInfo.refundAmount > 0) {
      const refundEntry: BankLedgerEntry = {
        id: `ldg-ref-${orderNumber}-${Date.now()}`,
        transactionDate: getTodayDateKey(),
        type: '출금',
        accountType: '한국 원화(KRW) 통장',
        category: '환불출금',
        counterparty: target.recipientName,
        amount: returnInfo.refundAmount,
        currency: 'KRW',
        krwAmount: returnInfo.refundAmount,
        memo: `주문 ${orderNumber} 반품/환불 처리 (${returnInfo.reason}${
          returnInfo.deductRoundTripFee ? ' · 왕복택배비 6,000원 차감' : ''
        })`,
        linkedRefId: orderNumber,
      };
      setLedger((prev) => [refundEntry, ...prev]);
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber
          ? { ...o, status: '반품/환불완료', returnInfo }
          : o
      )
    );
    showToast(`주문 ${orderNumber} 반품 및 환불 정산이 완료되었습니다.`);
  };

  const handleAddManualOrder = (order: OrderRecord) => {
    if (!canManageOps) return;
    const trigger = shouldTriggerFulfillment(order.status);
    const finalized: OrderRecord = trigger
      ? { ...order, stockDeducted: true, paymentRecorded: true }
      : order;

    setOrders((prev) => [finalized, ...prev]);
    if (trigger) {
      applyInventoryDelta(order.items, 'deduct');
      recordOrderDepositToLedger(finalized);
    }
    showToast(`수기 주문 ${order.orderNumber}이(가) 등록되었습니다.`);
  };

  const handleAddLedgerEntry = (entry: BankLedgerEntry) => {
    if (!canManageLedger) return;
    setLedger((prev) => [entry, ...prev]);
    showToast('통장 입출금 내역이 장부에 등록되었습니다.');
  };

  const handleDeleteLedgerEntry = (entryId: string) => {
    if (!canManageLedger) return;
    setLedger((prev) => prev.filter((l) => l.id !== entryId));
    showToast('선택한 장부 내역이 삭제되었습니다.');
  };

  // 관리자 회원 관리 핸들러 (등급/메모 수정 · 비밀번호 초기화 · 삭제)
  const handleUpdateMember = (
    memberId: string,
    updates: {
      grade: MemberGrade;
      adminMemo: string;
    }
  ) => {
    if (!canManageOps) return;
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              grade: updates.grade,
              adminMemo: updates.adminMemo,
            }
          : m
      )
    );
    if (currentMember?.id === memberId && updates.grade === '이용정지') {
      setCurrentMember(null);
    }
    showToast('회원 정보 및 등급이 저장되었습니다.');
  };

  const handleResetMemberPassword = async (memberId: string) => {
    if (!canManageOps) return;
    const target = members.find((m) => m.id === memberId);
    if (!target) return;

    const newSalt = generateRandomSalt();
    const newHash = await hashPasswordClient('123456', newSalt);

    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? { ...m, passwordSalt: newSalt, passwordHash: newHash }
          : m
      )
    );
    showToast(
      `${target.name} (${target.id})님의 비밀번호가 123456으로 초기화되었습니다.`
    );
  };

  const handleDeleteMember = (memberId: string) => {
    if (!canManageOps) return;
    const target = members.find((m) => m.id === memberId);
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    if (currentMember?.id === memberId) {
      setCurrentMember(null);
    }
    showToast(
      target
        ? `${target.name} (${target.id}) 회원 계정이 삭제되었습니다.`
        : '회원 계정이 삭제되었습니다.'
    );
  };

  // 상품 문의(Q&A) 등록/수정/삭제 및 관리자 답변 핸들러
  const handleAddInquiry = (inquiry: ProductInquiry) => {
    setInquiries((prev) => [inquiry, ...prev]);
    showToast('상품 문의가 등록되었습니다.');
  };

  const handleUpdateInquiry = (
    inquiryId: string,
    content: string,
    isSecret: boolean
  ) => {
    setInquiries((prev) =>
      prev.map((item) =>
        item.id === inquiryId ? { ...item, content, isSecret } : item
      )
    );
    showToast('상품 문의가 수정되었습니다.');
  };

  const handleDeleteInquiry = (inquiryId: string) => {
    setInquiries((prev) => prev.filter((item) => item.id !== inquiryId));
    showToast('상품 문의가 삭제되었습니다.');
  };

  const handleAnswerInquiry = (inquiryId: string, answer: string) => {
    if (!canAnswerQna) return;
    const now = new Date();
    const answeredAt = `${getTodayDateKey()} ${String(now.getHours()).padStart(
      2,
      '0'
    )}:${String(now.getMinutes()).padStart(2, '0')}`;
    setInquiries((prev) =>
      prev.map((item) =>
        item.id === inquiryId ? { ...item, answer, answeredAt } : item
      )
    );
    showToast('상품 문의 답변이 저장되었습니다.');
  };

  // 사업자·고객센터 정보 및 직원 계정 관리 핸들러 (최고관리자 전용)
  const handleSaveBusinessInfo = (nextInfo: BusinessInfo) => {
    if (!isSuperAdmin) return;
    setBusinessInfo(nextInfo);
    persistStorage(STORAGE_BUSINESS_KEY, nextInfo);
    showToast('하단 푸터 사업자 및 고객센터 정보가 저장되었습니다.');
  };

  const handleAddStaff = (staff: StaffAccount) => {
    if (!isSuperAdmin) return;
    setStaffAccounts((prev) => [staff, ...prev]);
    showToast(`직원 계정 "${staff.name} (${staff.id})"이(가) 생성되었습니다.`);
  };

  const handleUpdateStaff = (updatedStaff: StaffAccount) => {
    if (!isSuperAdmin) return;
    setStaffAccounts((prev) =>
      prev.map((s) => (s.id === updatedStaff.id ? updatedStaff : s))
    );
    if (adminSession?.username === updatedStaff.id) {
      if (!updatedStaff.isActive) {
        handleLogout();
      } else {
        const nextSession: AdminSession = {
          username: updatedStaff.id,
          name: updatedStaff.name,
          position: updatedStaff.position,
          role: updatedStaff.role,
        };
        setAdminSession(nextSession);
        persistStorage(STORAGE_ADMIN_SESSION_KEY, nextSession);
      }
    }
    showToast(`직원 "${updatedStaff.name}" 계정 정보가 업데이트되었습니다.`);
  };

  const handleDeleteStaff = (staffId: string) => {
    if (!isSuperAdmin) return;
    const target = staffAccounts.find((s) => s.id === staffId);
    setStaffAccounts((prev) => prev.filter((s) => s.id !== staffId));
    if (adminSession?.username === staffId) {
      handleLogout();
    }
    showToast(
      target
        ? `직원 "${target.name} (${target.id})" 계정이 삭제되었습니다.`
        : '직원 계정이 삭제되었습니다.'
    );
  };

  const handleCloseNoticeModal = (hideToday: boolean) => {
    if (hideToday) {
      try {
        localStorage.setItem(STORAGE_NOTICE_HIDE_DATE_KEY, getTodayDateKey());
      } catch {
        // ignore
      }
    }
    setActiveNoticeModal(null);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-900">
      <Header
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        isQnaOpen={isQnaModalOpen}
        onOpenQna={() => setIsQnaModalOpen(true)}
        cartCount={cartCount}
        onOpenCart={() => {
          setCartInitialStep('cart');
          setIsCartOpen(true);
        }}
        currentMember={currentMember}
        isAdmin={isAdmin}
        adminSession={adminSession}
        onOpenMemberAuth={() => setIsMemberAuthOpen(true)}
        onOpenAdminAuth={() => setIsAdminAuthOpen(true)}
        onOpenAdminDashboard={() => {
          if (isAdmin) setIsAdminDashboardOpen(true);
        }}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        <HeroAndSlideBanners
          heroConfig={heroConfig}
          banners={banners}
          isAdmin={isSuperAdmin}
          onBrowseCollection={() =>
            gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
          onSelectBannerCategory={handleSelectCategory}
          onUpdateHero={handleUpdateHero}
          onSaveBanner={handleSaveBanner}
          onDeleteBanner={handleDeleteBanner}
          onEditorOpenChange={setIsHeroBannerEditorOpen}
        />

        <NoticeSection
          notices={notices}
          onSelectNotice={(notice) =>
            setActiveNoticeModal({ notice, mode: 'detail' })
          }
        />

        <ProductGrid
          products={products}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onSelectProduct={(p) => setSelectedProduct(p)}
          gridRef={gridRef}
        />
      </main>

      <Footer
        businessInfo={businessInfo}
        onOpenTerms={handleOpenTerms}
        onOpenPrivacy={handleOpenPrivacy}
        onNotifyCopy={(msg) => showToast(msg)}
      />

      {/* 상품 상세 모달 */}
      <ProductDetailModal
        product={selectedProduct}
        inquiries={inquiries}
        currentMember={currentMember}
        isAdmin={canAnswerQna}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        onAddInquiry={handleAddInquiry}
        onUpdateInquiry={handleUpdateInquiry}
        onDeleteInquiry={handleDeleteInquiry}
      />

      {/* 장바구니 & 주문서 드로어 */}
      <CartCheckoutDrawer
        isOpen={isCartOpen}
        initialStep={cartInitialStep}
        items={cart}
        currentMember={currentMember}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onOrderCompleted={handleOrderCompleted}
        onOpenTerms={handleOpenTerms}
        onOpenPrivacy={handleOpenPrivacy}
      />

      {/* 일반 회원 로그인 / 회원가입 모달 */}
      <AuthModal
        isOpen={isMemberAuthOpen}
        members={members}
        onClose={() => setIsMemberAuthOpen(false)}
        onLoginSuccess={handleMemberLoginSuccess}
        onRegisterMember={handleRegisterMember}
        onOpenTerms={handleOpenTerms}
        onOpenPrivacy={handleOpenPrivacy}
      />

      {/* 관리자 · 직원 통합 로그인 모달 */}
      <AdminAuthModal
        isOpen={isAdminAuthOpen}
        staffAccounts={staffAccounts}
        onClose={() => setIsAdminAuthOpen(false)}
        onAdminLoginSuccess={handleAdminLoginSuccess}
      />

      {/* 관리자 · 직원 권한별 통합 ERP 대시보드 */}
      <AdminDashboardModal
        isOpen={isAdminDashboardOpen}
        isAdmin={isAdmin}
        adminSession={adminSession}
        products={products}
        orders={orders}
        visitorLogs={visitorLogs}
        notices={notices}
        inbounds={inbounds}
        inventory={inventory}
        ledger={ledger}
        members={members}
        inquiries={inquiries}
        staffAccounts={staffAccounts}
        businessInfo={businessInfo}
        customTermsText={customTermsText}
        customPrivacyText={customPrivacyText}
        onSaveLegalPolicies={handleSaveLegalPolicies}
        onSaveBusinessInfo={handleSaveBusinessInfo}
        onAddStaff={handleAddStaff}
        onUpdateStaff={handleUpdateStaff}
        onDeleteStaff={handleDeleteStaff}
        onClose={() => setIsAdminDashboardOpen(false)}
        onAddProduct={handleAddProduct}
        onUpdateProduct={handleUpdateProduct}
        onDeleteProduct={handleDeleteProduct}
        onResetSamples={handleResetSamples}
        onAddNotice={handleAddNotice}
        onUpdateNotice={handleUpdateNotice}
        onDeleteNotice={handleDeleteNotice}
        onResetNotices={handleResetNotices}
        onPreviewNotice={(notice) =>
          setActiveNoticeModal({
            notice,
            mode: notice.showAsEntryPopup ? 'entry' : 'detail',
          })
        }
        onAddInbound={handleAddInbound}
        onMarkInboundPaid={handleMarkInboundPaid}
        onDeleteInbound={handleDeleteInbound}
        onAdjustStock={handleAdjustStock}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onSaveTracking={handleSaveTracking}
        onProcessReturn={handleProcessReturn}
        onAddManualOrder={handleAddManualOrder}
        onAddLedgerEntry={handleAddLedgerEntry}
        onDeleteLedgerEntry={handleDeleteLedgerEntry}
        onUpdateMember={handleUpdateMember}
        onResetMemberPassword={handleResetMemberPassword}
        onDeleteMember={handleDeleteMember}
        onAnswerInquiry={handleAnswerInquiry}
        onDeleteInquiry={handleDeleteInquiry}
      />

      {/* 이용약관 및 개인정보처리방침 상세 모달 */}
      <LegalPolicyModal
        isOpen={legalModalOpen}
        type={legalModalType}
        customTermsText={customTermsText}
        customPrivacyText={customPrivacyText}
        onClose={() => setLegalModalOpen(false)}
      />

      {/* 메인 공지사항 팝업 / 공지 상세 모달 */}
      <NoticeModal
        isOpen={Boolean(activeNoticeModal)}
        notice={activeNoticeModal?.notice || null}
        mode={activeNoticeModal?.mode || 'detail'}
        onClose={handleCloseNoticeModal}
      />

      {/* 상단 메뉴 '상품 문의(Q&A)' 전체 게시판 모달 */}
      <ProductQnaBoardModal
        isOpen={isQnaModalOpen}
        products={products}
        inquiries={inquiries}
        currentMember={currentMember}
        isAdmin={canAnswerQna}
        onClose={() => setIsQnaModalOpen(false)}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onAddInquiry={handleAddInquiry}
        onUpdateInquiry={handleUpdateInquiry}
        onDeleteInquiry={handleDeleteInquiry}
      />

      {/* 토스트 알림 (모달 위에서도 보이도록 z-[90] 적용) */}
      {toastState && (
        <div
          role={toastState.variant === 'error' ? 'alert' : 'status'}
          aria-live={toastState.variant === 'error' ? 'assertive' : 'polite'}
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] max-w-[92vw] flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs sm:text-sm font-medium shadow-2xl border ${
            toastState.variant === 'error'
              ? 'bg-red-950 text-red-50 border-red-700'
              : 'bg-zinc-950 text-white border-zinc-800'
          }`}
        >
          {toastState.variant === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>{toastState.message}</span>
          {toastState.variant === 'error' && (
            <button
              type="button"
              onClick={() => setToastState(null)}
              aria-label="알림 닫기"
              className="p-0.5 rounded hover:bg-red-900 text-red-200 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
