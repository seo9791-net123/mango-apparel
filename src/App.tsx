import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import {
  DEFAULT_HERO_CONFIG,
  INITIAL_NOTICES,
  INITIAL_PRODUCTS,
  INITIAL_SLIDE_BANNERS,
} from './data/initialProducts';
import {
  INITIAL_INBOUNDS,
  INITIAL_INQUIRIES,
  INITIAL_INVENTORY,
  INITIAL_LEDGER,
  INITIAL_MEMBERS,
  INITIAL_ORDERS,
} from './data/initialErpData';
import {
  BankLedgerEntry,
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

const STORAGE_PRODUCTS_KEY = 'mango_apparel_products_v3';
const STORAGE_CART_KEY = 'mango_apparel_cart_v1';
const STORAGE_MEMBERS_LEGACY_KEY = 'mango_apparel_members_v1';
const STORAGE_MEMBERS_KEY = 'mango_apparel_members_v2';
const STORAGE_MEMBER_SESSION_KEY = 'mango_apparel_member_session_v1';
const STORAGE_ADMIN_FLAG_KEY = 'mango_apparel_admin_flag_v1';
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

function loadStoredProducts(): Product[] {
  const parsed = loadJsonStorage<Product[]>(STORAGE_PRODUCTS_KEY, INITIAL_PRODUCTS);
  return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_PRODUCTS;
}

function loadStoredNotices(): NoticeItem[] {
  const parsed = loadJsonStorage<NoticeItem[]>(STORAGE_NOTICES_KEY, INITIAL_NOTICES);
  return Array.isArray(parsed) ? parsed : INITIAL_NOTICES;
}

function loadStoredBanners(): SlideBannerItem[] {
  const parsed = loadJsonStorage<SlideBannerItem[]>(
    STORAGE_BANNERS_KEY,
    INITIAL_SLIDE_BANNERS
  );
  return Array.isArray(parsed) ? parsed : INITIAL_SLIDE_BANNERS;
}

function loadStoredAdminFlag(): boolean {
  try {
    return localStorage.getItem(STORAGE_ADMIN_FLAG_KEY) === 'true';
  } catch {
    return false;
  }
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
  const [isAdmin, setIsAdmin] = useState<boolean>(loadStoredAdminFlag);
  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    const parsed = loadJsonStorage<OrderRecord[]>(STORAGE_ORDERS_KEY, INITIAL_ORDERS);
    return Array.isArray(parsed) ? parsed : INITIAL_ORDERS;
  });
  const [inbounds, setInbounds] = useState<SupplierInboundRecord[]>(() => {
    const parsed = loadJsonStorage<SupplierInboundRecord[]>(
      STORAGE_INBOUNDS_KEY,
      INITIAL_INBOUNDS
    );
    return Array.isArray(parsed) ? parsed : INITIAL_INBOUNDS;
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
    return Array.isArray(parsed) ? parsed : INITIAL_LEDGER;
  });
  const [inquiries, setInquiries] = useState<ProductInquiry[]>(() => {
    const parsed = loadJsonStorage<ProductInquiry[]>(
      STORAGE_INQUIRIES_KEY,
      INITIAL_INQUIRIES
    );
    return Array.isArray(parsed) ? parsed : INITIAL_INQUIRIES;
  });
  const [visitorLogs, setVisitorLogs] = useState<VisitorLogEntry[]>(() =>
    loadJsonStorage<VisitorLogEntry[]>(STORAGE_VISITORS_KEY, [])
  );
  const [notices, setNotices] = useState<NoticeItem[]>(loadStoredNotices);
  const [heroConfig, setHeroConfig] = useState<HeroConfig>(() =>
    loadJsonStorage<HeroConfig>(STORAGE_HERO_KEY, DEFAULT_HERO_CONFIG)
  );
  const [banners, setBanners] = useState<SlideBannerItem[]>(loadStoredBanners);

  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('전체상품');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartInitialStep, setCartInitialStep] = useState<'cart' | 'checkout'>('cart');
  const [isMemberAuthOpen, setIsMemberAuthOpen] = useState(false);
  const [isAdminAuthOpen, setIsAdminAuthOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  const [isHeroBannerEditorOpen, setIsHeroBannerEditorOpen] = useState(false);
  const [isQnaModalOpen, setIsQnaModalOpen] = useState(false);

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

  // Firebase 실시간 동기화 (마운트 시 로드, 변경 시 클라우드 저장)
  useEffect(() => {
    let cancelled = false;
    loadStateFromFirestore().then((remote) => {
      if (cancelled || !remote) return;
      if (remote.products) setProducts(remote.products);
      if (remote.cart) setCart(remote.cart);
      if (remote.members) setMembers(remote.members);
      if (remote.orders) setOrders(remote.orders);
      if (remote.inbounds) setInbounds(remote.inbounds);
      if (remote.inventory) setInventory(remote.inventory);
      if (remote.ledger) setLedger(remote.ledger);
      if (remote.inquiries) setInquiries(remote.inquiries);
      if (remote.visitorLogs) setVisitorLogs(remote.visitorLogs);
      if (remote.notices) setNotices(remote.notices);
      if (remote.heroConfig) setHeroConfig(remote.heroConfig);
      if (remote.banners) setBanners(remote.banners);
      showToast("Firebase('mango-apparel') 클라우드 데이터 연동 완료");
    });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  useEffect(() => {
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
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [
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
  ]);

  // 실제 방문자 IP 및 국가 조회 (관리자 로그인 상태 & 당일 동일 IP/세션 제외)
  useEffect(() => {
    if (visitorTrackedRef.current) return;
    visitorTrackedRef.current = true;

    const alreadyAdmin = loadStoredAdminFlag();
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

      if (cancelled || !ip || loadStoredAdminFlag()) return;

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
    status === '해외직구 출고(항공특송)' ||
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

  // 회원/관리자 인증 핸들러
  const handleMemberLoginSuccess = (session: PublicMemberSession) => {
    setIsAdmin(false);
    try {
      localStorage.removeItem(STORAGE_ADMIN_FLAG_KEY);
    } catch {
      // ignore
    }
    setCurrentMember(session);
    showToast(`${session.name}님 환영합니다.`);
  };

  const handleRegisterMember = (newMember: MemberAccount) => {
    setMembers((prev) => [...prev, newMember]);
  };

  const handleAdminLoginSuccess = () => {
    setCurrentMember(null);
    setIsAdmin(true);
    try {
      localStorage.setItem(STORAGE_ADMIN_FLAG_KEY, 'true');
    } catch {
      // ignore
    }
    setIsAdminDashboardOpen(true);
    showToast('관리자 모드로 로그인되었습니다.');
  };

  const handleLogout = () => {
    const wasAdmin = isAdmin;
    setCurrentMember(null);
    setIsAdmin(false);
    setIsAdminDashboardOpen(false);
    try {
      localStorage.removeItem(STORAGE_ADMIN_FLAG_KEY);
      localStorage.removeItem(STORAGE_MEMBER_SESSION_KEY);
    } catch {
      // ignore
    }
    showToast(wasAdmin ? '관리자 로그아웃 되었습니다.' : '로그아웃 되었습니다.');
  };

  // 관리자 전용 상품/공지/히어로/배너 관리 핸들러
  const handleAddProduct = (newProduct: Product): boolean => {
    if (!isAdmin) return false;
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
    if (!isAdmin) return false;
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
    if (!isAdmin) return;
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    showToast('선택한 상품이 삭제되었습니다.');
  };

  const handleResetSamples = () => {
    if (!isAdmin) return;
    setProducts(INITIAL_PRODUCTS);
    showToast('초기 샘플 상품 8종으로 복원되었습니다.');
  };

  const handleAddNotice = (newNotice: NoticeItem) => {
    if (!isAdmin) return;
    setNotices((prev) => [newNotice, ...prev]);
    showToast('새 공지사항이 등록되었습니다.');
  };

  const handleUpdateNotice = (updatedNotice: NoticeItem) => {
    if (!isAdmin) return;
    setNotices((prev) =>
      prev.map((n) => (n.id === updatedNotice.id ? updatedNotice : n))
    );
    showToast('공지사항이 수정되었습니다.');
  };

  const handleDeleteNotice = (noticeId: string) => {
    if (!isAdmin) return;
    setNotices((prev) => prev.filter((n) => n.id !== noticeId));
    showToast('공지사항이 삭제되었습니다.');
  };

  const handleResetNotices = () => {
    if (!isAdmin) return;
    setNotices(INITIAL_NOTICES);
    showToast('기본 공지사항 3건으로 복원되었습니다.');
  };

  const handleUpdateHero = (nextHero: HeroConfig): boolean => {
    if (!isAdmin) return false;
    if (!persistStorage(STORAGE_HERO_KEY, nextHero)) {
      return false;
    }
    setHeroConfig(nextHero);
    showToast('메인 히어로 영역이 업데이트되었습니다.');
    return true;
  };

  const handleSaveBanner = (banner: SlideBannerItem, isNew: boolean): boolean => {
    if (!isAdmin) return false;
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
    if (!isAdmin) return;
    setBanners((prev) => prev.filter((b) => b.id !== bannerId));
    showToast('슬라이드 배너가 삭제되었습니다.');
  };

  // ERP 통합 관리 핸들러 (입고 · 재고 · 배송/반품 · 통장장부)
  const handleAddInbound = (record: SupplierInboundRecord) => {
    if (!isAdmin) return;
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
        accountType:
          record.currency === 'KRW'
            ? '한국 원화(KRW) 통장'
            : '해외 외화(USD) 통장',
        category: '업체매입대금',
        counterparty: record.supplierName,
        amount: record.totalAmount,
        currency: record.currency,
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
    if (!isAdmin) return;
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
      accountType:
        target.currency === 'KRW'
          ? '한국 원화(KRW) 통장'
          : '해외 외화(USD) 통장',
      category: '업체매입대금',
      counterparty: target.supplierName,
      amount: target.totalAmount,
      currency: target.currency,
      krwAmount: target.krwEquivalent,
      memo: `${target.productName} (${target.quantity}개) 미지급 매입대금 정산 완료`,
      linkedRefId: target.id,
    };
    setLedger((prev) => [ledgerEntry, ...prev]);
    showToast(`"${target.supplierName}" 매입대금 지급완료 및 통장 출금 반영되었습니다.`);
  };

  const handleDeleteInbound = (inboundId: string) => {
    if (!isAdmin) return;
    setInbounds((prev) => prev.filter((i) => i.id !== inboundId));
    showToast('선택한 입고 내역이 삭제되었습니다.');
  };

  const handleAdjustStock = (
    skuKey: string,
    mode: 'set' | 'defect',
    amount: number,
    reason: string
  ) => {
    if (!isAdmin) return;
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
    if (!isAdmin) return;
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
    if (!isAdmin) return;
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
    if (!isAdmin) return;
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
          returnInfo.deductRoundTripFee ? ' · 왕복배송비 25,000원 차감' : ''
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
    if (!isAdmin) return;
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
    if (!isAdmin) return;
    setLedger((prev) => [entry, ...prev]);
    showToast('통장 입출금 내역이 장부에 등록되었습니다.');
  };

  const handleDeleteLedgerEntry = (entryId: string) => {
    if (!isAdmin) return;
    setLedger((prev) => prev.filter((l) => l.id !== entryId));
    showToast('선택한 장부 내역이 삭제되었습니다.');
  };

  // 관리자 회원 관리 핸들러 (등급/통관번호/메모 수정 · 비밀번호 초기화 · 삭제)
  const handleUpdateMember = (
    memberId: string,
    updates: {
      grade: MemberGrade;
      customsCode?: string;
      adminMemo: string;
    }
  ) => {
    if (!isAdmin) return;
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              grade: updates.grade,
              customsCode: updates.customsCode,
              adminMemo: updates.adminMemo,
            }
          : m
      )
    );
    if (currentMember?.id === memberId) {
      if (updates.grade === '이용정지') {
        setCurrentMember(null);
      } else {
        setCurrentMember((prev) =>
          prev ? { ...prev, customsCode: updates.customsCode } : prev
        );
      }
    }
    showToast('회원 정보 및 등급이 저장되었습니다.');
  };

  const handleResetMemberPassword = async (memberId: string) => {
    if (!isAdmin) return;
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
    if (!isAdmin) return;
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
    if (!isAdmin) return;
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
          isAdmin={isAdmin}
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

      <Footer />

      {/* 상품 상세 모달 */}
      <ProductDetailModal
        product={selectedProduct}
        inquiries={inquiries}
        currentMember={currentMember}
        isAdmin={isAdmin}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        onAddInquiry={handleAddInquiry}
        onUpdateInquiry={handleUpdateInquiry}
        onDeleteInquiry={handleDeleteInquiry}
      />

      {/* 장바구니 & 해외직구 주문서 드로어 */}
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
      />

      {/* 일반 회원 로그인 / 회원가입 모달 */}
      <AuthModal
        isOpen={isMemberAuthOpen}
        members={members}
        onClose={() => setIsMemberAuthOpen(false)}
        onLoginSuccess={handleMemberLoginSuccess}
        onRegisterMember={handleRegisterMember}
      />

      {/* 관리자 로그인 모달 */}
      <AdminAuthModal
        isOpen={isAdminAuthOpen}
        onClose={() => setIsAdminAuthOpen(false)}
        onAdminLoginSuccess={handleAdminLoginSuccess}
      />

      {/* 관리자 전용 통합 ERP 대시보드 */}
      <AdminDashboardModal
        isOpen={isAdminDashboardOpen}
        isAdmin={isAdmin}
        products={products}
        orders={orders}
        visitorLogs={visitorLogs}
        notices={notices}
        inbounds={inbounds}
        inventory={inventory}
        ledger={ledger}
        members={members}
        inquiries={inquiries}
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
        isAdmin={isAdmin}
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
