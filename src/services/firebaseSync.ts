import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  Product,
  CartItem,
  MemberAccount,
  OrderRecord,
  SupplierInboundRecord,
  InventoryRecord,
  BankLedgerEntry,
  ProductInquiry,
  VisitorLogEntry,
  NoticeItem,
  HeroConfig,
  SlideBannerItem,
  BusinessInfo,
  StaffAccount,
} from '../types/store';

const STATE_DOC_REF = doc(db, 'mango_apparel', 'store_state');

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

export async function loadStateFromFirestore(): Promise<FullStoreState | null> {
  try {
    const snap = await getDoc(STATE_DOC_REF);
    if (snap.exists()) {
      return snap.data() as FullStoreState;
    }
  } catch (err) {
    console.warn('Firestore load warning (using local fallback):', err);
  }
  return null;
}

export async function saveStateToFirestore(state: FullStoreState): Promise<boolean> {
  try {
    await setDoc(STATE_DOC_REF, state, { merge: true });
    return true;
  } catch (err) {
    console.warn('Firestore save warning:', err);
    return false;
  }
}
