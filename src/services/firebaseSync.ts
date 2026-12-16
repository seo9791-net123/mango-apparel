import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  BankLedgerEntry,
  BusinessInfo,
  CartItem,
  HeroConfig,
  InventoryRecord,
  MemberAccount,
  NoticeItem,
  OrderRecord,
  Product,
  ProductInquiry,
  SlideBannerItem,
  StaffAccount,
  SupplierInboundRecord,
  VisitorLogEntry,
} from '../types/store';
import {
  FIRESTORE_SAFE_DOC_BYTES,
  estimateUtf8Bytes,
  recompressDataUrlToLimit,
} from '../utils/imageCompression';

const COLLECTION_NAME = 'mango_apparel';
const STATE_DOC_ID = 'store_state';
const HERO_DOC_ID = 'hero_config';

const STATE_DOC_REF = doc(db, COLLECTION_NAME, STATE_DOC_ID);
const HERO_DOC_REF = doc(db, COLLECTION_NAME, HERO_DOC_ID);

const productDocId = (id: string) => `product_${id}`;
const bannerDocId = (id: string) => `banner_${id}`;

const lastSyncedDocJson = new Map<string, string>();
let lastSyncedProductIds = new Set<string>();
let lastSyncedBannerIds = new Set<string>();

export interface FullStoreState {
  products?: Product[];
  cart?: CartItem[];
  members?: MemberAccount[];
  orders?: OrderRecord[];
  inbounds?: SupplierInboundRecord[];
  inventory?: InventoryRecord[];
  ledger?: BankLedgerEntry[];
  inquiries?: ProductInquiry[];
  visitorLogs?: VisitorLogEntry[];
  notices?: NoticeItem[];
  heroConfig?: HeroConfig;
  banners?: SlideBannerItem[];
  termsText?: string;
  privacyText?: string;
  businessInfo?: BusinessInfo;
  staffAccounts?: StaffAccount[];
}

interface StoredMetaDocument extends Omit<FullStoreState, 'products' | 'banners' | 'heroConfig'> {
  schemaVersion?: number;
  productIds?: string[];
  bannerIds?: string[];
  // 하위 호환(이전 단일 문서 구조) 읽기 전용
  products?: Product[];
  banners?: SlideBannerItem[];
  heroConfig?: HeroConfig;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        result[key] = stripUndefinedDeep(val);
      }
    }
    return result as T;
  }
  return value;
}

async function fitHeroToFirestoreLimit(hero: HeroConfig): Promise<HeroConfig> {
  const clean = stripUndefinedDeep(hero);
  if (
    estimateUtf8Bytes({ heroConfig: clean }) > FIRESTORE_SAFE_DOC_BYTES &&
    clean.imageUrl.startsWith('data:image/')
  ) {
    const compressedUrl = await recompressDataUrlToLimit(
      clean.imageUrl,
      FIRESTORE_SAFE_DOC_BYTES - 32 * 1024
    );
    return { ...clean, imageUrl: compressedUrl };
  }
  return clean;
}

async function fitBannerToFirestoreLimit(banner: SlideBannerItem): Promise<SlideBannerItem> {
  const clean = stripUndefinedDeep(banner);
  if (
    estimateUtf8Bytes({ banner: clean }) > FIRESTORE_SAFE_DOC_BYTES &&
    clean.imageUrl.startsWith('data:image/')
  ) {
    const compressedUrl = await recompressDataUrlToLimit(
      clean.imageUrl,
      FIRESTORE_SAFE_DOC_BYTES - 32 * 1024
    );
    return { ...clean, imageUrl: compressedUrl };
  }
  return clean;
}

async function fitProductToFirestoreLimit(product: Product): Promise<Product> {
  let clean = stripUndefinedDeep(product);
  if (estimateUtf8Bytes({ product: clean }) <= FIRESTORE_SAFE_DOC_BYTES) {
    return clean;
  }

  // 문서 크기가 안전 상한(900KB)을 넘으면 Base64 이미지를 자동 추가 압축
  const imageCount =
    (clean.imageUrl.startsWith('data:image/') ? 1 : 0) +
    (clean.detailImages?.filter((u) => u.startsWith('data:image/')).length || 0);
  const perImageBudget = Math.max(
    45 * 1024,
    Math.floor((FIRESTORE_SAFE_DOC_BYTES - 64 * 1024) / Math.max(1, imageCount))
  );

  const nextMainUrl = clean.imageUrl.startsWith('data:image/')
    ? await recompressDataUrlToLimit(clean.imageUrl, Math.min(240 * 1024, perImageBudget * 2))
    : clean.imageUrl;

  const urlCache = new Map<string, string>();
  const compressCached = async (url: string) => {
    if (!url.startsWith('data:image/')) return url;
    const cached = urlCache.get(url);
    if (cached) return cached;
    const next = await recompressDataUrlToLimit(url, perImageBudget);
    urlCache.set(url, next);
    return next;
  };

  const nextDetailImages = clean.detailImages
    ? await Promise.all(clean.detailImages.map(compressCached))
    : undefined;

  const nextDetailLayouts = clean.detailImageLayouts
    ? await Promise.all(
        clean.detailImageLayouts.map(async (item) => ({
          ...item,
          url: await compressCached(item.url),
        }))
      )
    : undefined;

  clean = stripUndefinedDeep({
    ...clean,
    imageUrl: nextMainUrl,
    ...(nextDetailImages ? { detailImages: nextDetailImages } : {}),
    ...(nextDetailLayouts ? { detailImageLayouts: nextDetailLayouts } : {}),
  });

  return clean;
}

function fitMetaPayloadToFirestoreLimit(
  payload: StoredMetaDocument
): StoredMetaDocument {
  const clean = stripUndefinedDeep(payload);
  if (estimateUtf8Bytes(clean) <= FIRESTORE_SAFE_DOC_BYTES) {
    return clean;
  }
  // 로그가 지나치게 누적된 경우 오래된 방문 로그를 줄여 1MB 제한 내 유지
  const trimmedLogs = (clean.visitorLogs || []).slice(0, 50);
  return {
    ...clean,
    visitorLogs: trimmedLogs,
  };
}

async function writeDocIfChanged(
  docId: string,
  ref: ReturnType<typeof doc>,
  payload: unknown
): Promise<boolean> {
  const cleanPayload = stripUndefinedDeep(payload);
  const serialized = JSON.stringify(cleanPayload);

  if (lastSyncedDocJson.get(docId) === serialized) {
    return true;
  }

  if (estimateUtf8Bytes(serialized) > 1000 * 1024) {
    console.warn(`Firestore doc "${docId}" exceeds safe 1MB limit and was skipped.`);
    return false;
  }

  await setDoc(ref, cleanPayload);
  lastSyncedDocJson.set(docId, serialized);
  return true;
}

export async function loadStateFromFirestore(): Promise<FullStoreState | null> {
  try {
    const [metaSnap, heroSnap] = await Promise.all([
      getDoc(STATE_DOC_REF),
      getDoc(HERO_DOC_REF),
    ]);

    if (!metaSnap.exists() && !heroSnap.exists()) {
      return null;
    }

    const meta = (metaSnap.exists() ? metaSnap.data() : {}) as StoredMetaDocument;
    const heroData = heroSnap.exists()
      ? (heroSnap.data() as { heroConfig?: HeroConfig })
      : null;

    let products: Product[] | undefined = meta.products;
    if (Array.isArray(meta.productIds)) {
      const productSnaps = await Promise.all(
        meta.productIds.map((id) => getDoc(doc(db, COLLECTION_NAME, productDocId(id))))
      );
      const loadedProducts: Product[] = [];
      productSnaps.forEach((snap, idx) => {
        if (snap.exists()) {
          const data = snap.data() as { product?: Product };
          if (data.product) {
            loadedProducts.push(data.product);
            lastSyncedDocJson.set(
              productDocId(data.product.id),
              JSON.stringify(stripUndefinedDeep({ product: data.product }))
            );
          }
        } else if (meta.products) {
          const legacy = meta.products.find((p) => p.id === meta.productIds?.[idx]);
          if (legacy) loadedProducts.push(legacy);
        }
      });
      products = loadedProducts;
      lastSyncedProductIds = new Set(loadedProducts.map((p) => p.id));
    }

    let banners: SlideBannerItem[] | undefined = meta.banners;
    if (Array.isArray(meta.bannerIds)) {
      const bannerSnaps = await Promise.all(
        meta.bannerIds.map((id) => getDoc(doc(db, COLLECTION_NAME, bannerDocId(id))))
      );
      const loadedBanners: SlideBannerItem[] = [];
      bannerSnaps.forEach((snap, idx) => {
        if (snap.exists()) {
          const data = snap.data() as { banner?: SlideBannerItem };
          if (data.banner) {
            loadedBanners.push(data.banner);
            lastSyncedDocJson.set(
              bannerDocId(data.banner.id),
              JSON.stringify(stripUndefinedDeep({ banner: data.banner }))
            );
          }
        } else if (meta.banners) {
          const legacy = meta.banners.find((b) => b.id === meta.bannerIds?.[idx]);
          if (legacy) loadedBanners.push(legacy);
        }
      });
      banners = loadedBanners;
      lastSyncedBannerIds = new Set(loadedBanners.map((b) => b.id));
    }

    const heroConfig = heroData?.heroConfig || meta.heroConfig;
    if (heroData?.heroConfig) {
      lastSyncedDocJson.set(
        HERO_DOC_ID,
        JSON.stringify(stripUndefinedDeep({ heroConfig: heroData.heroConfig }))
      );
    }

    if (metaSnap.exists() && meta.schemaVersion === 2) {
      lastSyncedDocJson.set(
        STATE_DOC_ID,
        JSON.stringify(stripUndefinedDeep(meta))
      );
    }

    return {
      products,
      cart: meta.cart,
      members: meta.members,
      orders: meta.orders,
      inbounds: meta.inbounds,
      inventory: meta.inventory,
      ledger: meta.ledger,
      inquiries: meta.inquiries,
      visitorLogs: meta.visitorLogs,
      notices: meta.notices,
      heroConfig,
      banners,
      termsText: meta.termsText,
      privacyText: meta.privacyText,
      businessInfo: meta.businessInfo,
      staffAccounts: meta.staffAccounts,
    };
  } catch (err) {
    console.warn('Firestore load warning (using local fallback):', err);
  }
  return null;
}

export async function saveStateToFirestore(state: FullStoreState): Promise<boolean> {
  try {
    const products = state.products || [];
    const banners = state.banners || [];
    const writeTasks: Promise<boolean>[] = [];

    // 1. 상품별 개별 문서 저장 (이미지 Base64 포함 시 1MB 제한 자동 준수)
    const nextProductIds = new Set<string>();
    for (const product of products) {
      nextProductIds.add(product.id);
      writeTasks.push(
        (async () => {
          const safeProduct = await fitProductToFirestoreLimit(product);
          const docId = productDocId(safeProduct.id);
          return writeDocIfChanged(
            docId,
            doc(db, COLLECTION_NAME, docId),
            { product: safeProduct }
          );
        })()
      );
    }

    // 삭제된 상품 문서 정리
    for (const oldId of lastSyncedProductIds) {
      if (!nextProductIds.has(oldId)) {
        const docId = productDocId(oldId);
        lastSyncedDocJson.delete(docId);
        writeTasks.push(
          deleteDoc(doc(db, COLLECTION_NAME, docId))
            .then(() => true)
            .catch(() => false)
        );
      }
    }
    lastSyncedProductIds = nextProductIds;

    // 2. 배너별 개별 문서 저장
    const nextBannerIds = new Set<string>();
    for (const banner of banners) {
      nextBannerIds.add(banner.id);
      writeTasks.push(
        (async () => {
          const safeBanner = await fitBannerToFirestoreLimit(banner);
          const docId = bannerDocId(safeBanner.id);
          return writeDocIfChanged(
            docId,
            doc(db, COLLECTION_NAME, docId),
            { banner: safeBanner }
          );
        })()
      );
    }

    for (const oldId of lastSyncedBannerIds) {
      if (!nextBannerIds.has(oldId)) {
        const docId = bannerDocId(oldId);
        lastSyncedDocJson.delete(docId);
        writeTasks.push(
          deleteDoc(doc(db, COLLECTION_NAME, docId))
            .then(() => true)
            .catch(() => false)
        );
      }
    }
    lastSyncedBannerIds = nextBannerIds;

    // 3. 히어로 배너 문서 저장
    if (state.heroConfig) {
      const hero = state.heroConfig;
      writeTasks.push(
        (async () => {
          const safeHero = await fitHeroToFirestoreLimit(hero);
          return writeDocIfChanged(HERO_DOC_ID, HERO_DOC_REF, {
            heroConfig: safeHero,
          });
        })()
      );
    }

    // 4. 코어 스토어/ERP 메타 문서 저장 (무거운 이미지 데이터 제외)
    const metaPayload = fitMetaPayloadToFirestoreLimit({
      schemaVersion: 2,
      productIds: products.map((p) => p.id),
      bannerIds: banners.map((b) => b.id),
      cart: state.cart,
      members: state.members,
      orders: state.orders,
      inbounds: state.inbounds,
      inventory: state.inventory,
      ledger: state.ledger,
      inquiries: state.inquiries,
      visitorLogs: state.visitorLogs,
      notices: state.notices,
      termsText: state.termsText,
      privacyText: state.privacyText,
      businessInfo: state.businessInfo,
      staffAccounts: state.staffAccounts,
    });

    writeTasks.push(writeDocIfChanged(STATE_DOC_ID, STATE_DOC_REF, metaPayload));

    const results = await Promise.all(writeTasks);
    return results.every(Boolean);
  } catch (err) {
    console.warn('Firestore save warning:', err);
    return false;
  }
}
