import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Minus,
  Plus,
  Truck,
  ShieldCheck,
  MessageSquarePlus,
  Lock,
  Pencil,
  Trash2,
  CornerDownRight,
  ChevronLeft,
  ChevronRight,
  Ruler,
  Sparkles,
} from 'lucide-react';
import {
  DetailImageLayoutItem,
  ImageDisplaySettings,
  InquiryCategory,
  Product,
  ProductInquiry,
  PublicMemberSession,
} from '../types/store';
import { ProductVisual } from './ProductVisual';
import { getTodayDateKey } from '../utils/storeHelpers';
import {
  getDetailImageLayouts,
  getImageDisplayStyle,
} from '../utils/imageDisplay';
import {
  getGalleryImages,
  getSizeMeasurements,
  getSpecInfo,
  getStoryPoints,
} from '../utils/productSpecs';

interface ProductDetailModalProps {
  product: Product | null;
  inquiries: ProductInquiry[];
  currentMember: PublicMemberSession | null;
  isAdmin: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => void;
  onBuyNow: (product: Product, size: string, color: string, quantity: number) => void;
  onAddInquiry: (inquiry: ProductInquiry) => void;
  onUpdateInquiry: (inquiryId: string, content: string, isSecret: boolean) => void;
  onDeleteInquiry: (inquiryId: string) => void;
}

type DetailTabId = 'story' | 'spec' | 'qna';

const INQUIRY_CATEGORIES: InquiryCategory[] = [
  '사이즈/핏 문의',
  '재고/입고 문의',
  '배송/도매 문의',
  '기타',
];

function maskAuthorName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '익*';
  if (trimmed.length === 1) return `${trimmed}*`;
  if (trimmed.length === 2) return `${trimmed[0]}*`;
  return `${trimmed[0]}${'*'.repeat(trimmed.length - 2)}${trimmed[trimmed.length - 1]}`;
}

function AttributeScaleRow({
  label,
  options,
  activeValue,
}: {
  label: string;
  options: [string, string, string];
  activeValue: 1 | 2 | 3;
}) {
  return (
    <div className="grid grid-cols-12 items-center gap-3 py-2.5 border-b border-zinc-100 last:border-b-0">
      <span className="col-span-3 text-xs font-semibold text-zinc-700">{label}</span>
      <div className="col-span-9 grid grid-cols-3 gap-1.5">
        {options.map((opt, idx) => {
          const level = (idx + 1) as 1 | 2 | 3;
          const isActive = activeValue === level;
          return (
            <div
              key={opt}
              className={`py-1.5 px-2 rounded-md text-center text-[11px] border transition-colors ${
                isActive
                  ? 'bg-zinc-950 text-white border-zinc-950 font-semibold'
                  : 'bg-zinc-50 text-zinc-400 border-zinc-200/70'
              }`}
            >
              {opt}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  inquiries,
  currentMember,
  isAdmin,
  onClose,
  onAddToCart,
  onBuyNow,
  onAddInquiry,
  onUpdateInquiry,
  onDeleteInquiry,
}) => {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<DetailTabId>('story');

  const leftScrollRef = useRef<HTMLDivElement | null>(null);
  const storySectionRef = useRef<HTMLElement | null>(null);
  const specSectionRef = useRef<HTMLElement | null>(null);
  const qnaSectionRef = useRef<HTMLElement | null>(null);

  // Q&A 작성 아코디언 폼 상태
  const [isInquiryFormOpen, setIsInquiryFormOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [inquiryPassword, setInquiryPassword] = useState('');
  const [inquiryCategory, setInquiryCategory] =
    useState<InquiryCategory>('사이즈/핏 문의');
  const [inquiryContent, setInquiryContent] = useState('');
  const [isSecret, setIsSecret] = useState(false);
  const [inquiryFormError, setInquiryFormError] = useState<string | null>(null);

  // 비밀글 잠금 해제 및 수정/삭제 비밀번호 확인 상태
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [passwordPrompt, setPasswordPrompt] = useState<{
    inquiryId: string;
    action: 'unlock' | 'edit' | 'delete';
  } | null>(null);
  const [promptPin, setPromptPin] = useState('');
  const [promptError, setPromptError] = useState<string | null>(null);

  // 수정 중인 문의 상태
  const [editingInquiryId, setEditingInquiryId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [editingIsSecret, setEditingIsSecret] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[0] || 'FREE');
      setSelectedColor(product.colors[0] || '기본 컬러');
      setQuantity(1);
      setActiveImageIndex(0);
      setActiveTab('story');
      setIsInquiryFormOpen(false);
      setAuthorName(currentMember?.name || '');
      setInquiryPassword('');
      setInquiryCategory('사이즈/핏 문의');
      setInquiryContent('');
      setIsSecret(false);
      setInquiryFormError(null);
      setUnlockedIds([]);
      setPasswordPrompt(null);
      setPromptPin('');
      setPromptError(null);
      setEditingInquiryId(null);
      if (leftScrollRef.current) {
        leftScrollRef.current.scrollTop = 0;
      }
    }
  }, [product, currentMember]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  const productInquiries = useMemo(() => {
    if (!product) return [];
    return inquiries
      .filter((item) => item.productId === product.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [inquiries, product]);

  const galleryImages = useMemo(
    () => (product ? getGalleryImages(product) : []),
    [product]
  );
  const detailLayouts = useMemo(
    () => (product ? getDetailImageLayouts(product) : []),
    [product]
  );
  const storyPoints = useMemo(
    () => (product ? getStoryPoints(product) : []),
    [product]
  );
  const sizeMeasurements = useMemo(
    () => (product ? getSizeMeasurements(product) : []),
    [product]
  );
  const specInfo = useMemo(() => (product ? getSpecInfo(product) : null), [product]);

  if (!product || !specInfo) return null;

  const discountRate =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const currentHeroImage =
    galleryImages[activeImageIndex] ?? galleryImages[0] ?? product.imageUrl;

  const getImageSettingsForUrl = (url: string): ImageDisplaySettings | undefined => {
    if (url === product.imageUrl && product.imageSettings) {
      return product.imageSettings;
    }
    return detailLayouts.find((item) => item.url === url)?.displaySettings;
  };

  // 연속된 50% 반폭 상세 이미지를 2단 나란히 그룹으로 묶기
  const detailRenderBlocks: Array<
    | { kind: 'single'; item: DetailImageLayoutItem; key: string }
    | { kind: 'pair'; items: DetailImageLayoutItem[]; key: string }
  > = [];

  detailLayouts.forEach((item, idx) => {
    if (item.widthMode === '50') {
      const lastBlock = detailRenderBlocks[detailRenderBlocks.length - 1];
      if (lastBlock && lastBlock.kind === 'pair') {
        lastBlock.items.push(item);
      } else {
        detailRenderBlocks.push({
          kind: 'pair',
          items: [item],
          key: `pair-${idx}`,
        });
      }
    } else {
      detailRenderBlocks.push({
        kind: 'single',
        item,
        key: `single-${idx}`,
      });
    }
  });

  const hasCustomDetailLayouts = Boolean(
    product.detailImageLayouts && product.detailImageLayouts.length > 0
  );

  const hasShoulder = sizeMeasurements.some((m) => Boolean(m.shoulder));
  const hasChest = sizeMeasurements.some((m) => Boolean(m.chest));
  const hasWaist = sizeMeasurements.some((m) => Boolean(m.waist));
  const hasHip = sizeMeasurements.some((m) => Boolean(m.hip));
  const hasSleeve = sizeMeasurements.some((m) => Boolean(m.sleeve));

  const scrollToSection = (tab: DetailTabId) => {
    setActiveTab(tab);
    const targetRef =
      tab === 'story'
        ? storySectionRef
        : tab === 'spec'
          ? specSectionRef
          : qnaSectionRef;
    targetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLeftPaneScroll = () => {
    const container = leftScrollRef.current;
    if (!container) return;
    const containerTop = container.getBoundingClientRect().top + 96;
    const qnaTop = qnaSectionRef.current?.getBoundingClientRect().top ?? Infinity;
    const specTop = specSectionRef.current?.getBoundingClientRect().top ?? Infinity;

    if (qnaTop <= containerTop) {
      setActiveTab('qna');
    } else if (specTop <= containerTop) {
      setActiveTab('spec');
    } else {
      setActiveTab('story');
    }
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryFormError(null);

    if (!authorName.trim()) {
      setInquiryFormError('작성자명을 입력해 주세요.');
      return;
    }
    if (!/^\d{4}$/.test(inquiryPassword.trim())) {
      setInquiryFormError('비밀번호는 숫자 4자리로 입력해 주세요.');
      return;
    }
    if (!inquiryContent.trim()) {
      setInquiryFormError('문의 내용을 입력해 주세요.');
      return;
    }

    const now = new Date();
    const timePart = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const newInquiry: ProductInquiry = {
      id: `inq-${Date.now()}`,
      productId: product.id,
      productName: product.name,
      category: inquiryCategory,
      authorName: authorName.trim(),
      password: inquiryPassword.trim(),
      content: inquiryContent.trim(),
      isSecret,
      createdAt: `${getTodayDateKey()} ${timePart}`,
    };

    onAddInquiry(newInquiry);
    setUnlockedIds((prev) => [...prev, newInquiry.id]);
    setInquiryPassword('');
    setInquiryContent('');
    setIsSecret(false);
    setIsInquiryFormOpen(false);
  };

  const openPasswordPrompt = (
    inquiryId: string,
    action: 'unlock' | 'edit' | 'delete'
  ) => {
    setPasswordPrompt({ inquiryId, action });
    setPromptPin('');
    setPromptError(null);
  };

  const handleVerifyPassword = (e: React.FormEvent, target: ProductInquiry) => {
    e.preventDefault();
    setPromptError(null);
    if (promptPin.trim() !== target.password) {
      setPromptError('비밀번호가 일치하지 않습니다.');
      return;
    }

    const action = passwordPrompt?.action;
    setPasswordPrompt(null);
    setPromptPin('');

    if (action === 'unlock') {
      setUnlockedIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
      return;
    }
    if (action === 'edit') {
      setUnlockedIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
      setEditingInquiryId(target.id);
      setEditingContent(target.content);
      setEditingIsSecret(target.isSecret);
      setEditError(null);
      return;
    }
    if (action === 'delete') {
      onDeleteInquiry(target.id);
    }
  };

  const handleSaveEdit = (e: React.FormEvent, inquiryId: string) => {
    e.preventDefault();
    setEditError(null);
    if (!editingContent.trim()) {
      setEditError('수정할 문의 내용을 입력해 주세요.');
      return;
    }
    onUpdateInquiry(inquiryId, editingContent.trim(), editingIsSecret);
    setEditingInquiryId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-0 md:p-6 overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} 상세 정보`}
    >
      <div
        className="relative w-full max-w-full md:max-w-6xl xl:max-w-[1200px] bg-white rounded-none md:rounded-2xl shadow-2xl border-0 md:border border-zinc-200 h-[100vh] md:h-[90vh] flex flex-col overflow-hidden lg:grid lg:grid-cols-[minmax(0,1.58fr)_minmax(360px,1fr)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모바일 전용 상단 고정 헤더 바 (데스크톱에서는 숨김) */}
        <div className="md:hidden px-4 py-3 bg-zinc-950 text-white flex items-center justify-between gap-3 shrink-0 z-30">
          <div className="min-w-0">
            <p className="text-[10px] text-amber-400 font-medium truncate">
              {product.category}
            </p>
            <p className="text-xs font-bold truncate">{product.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="상세 모달 닫기"
            className="w-8 h-8 rounded-full bg-zinc-800 text-white flex items-center justify-center hover:bg-zinc-700 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 닫기 버튼 (데스크톱 전용) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="상세 모달 닫기"
          className="hidden md:flex absolute top-4 right-4 z-30 w-9 h-9 rounded-full bg-white/95 border border-zinc-200 shadow-sm items-center justify-center text-zinc-700 hover:text-zinc-950 hover:bg-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 모바일에서는 단일 세로 스크롤 컨테이너, 데스크톱(lg)에서는 2단 그리드 컨테이너 */}
        <div className="flex-1 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] lg:contents">
          {/* 좌측 상세 콘텐츠 영역 */}
          <div
            ref={leftScrollRef}
            onScroll={handleLeftPaneScroll}
            className="bg-white lg:col-start-1 lg:row-start-1 lg:h-full lg:overflow-y-auto lg:overscroll-contain"
          >
          {/* 1) 메인 갤러리 & 멀티 썸네일 전환 */}
          <div className="order-1 px-0 md:p-7 pb-4 bg-[#FAF8F5]/60 border-b border-zinc-100">
            <div className="relative aspect-[4/3] sm:aspect-[16/11] w-full rounded-none md:rounded-xl overflow-hidden bg-zinc-100 border-0 md:border border-zinc-200/80">
              <ProductVisual
                imageUrl={currentHeroImage}
                imageSettings={getImageSettingsForUrl(currentHeroImage)}
                alt={`${product.name} 상세 이미지 ${activeImageIndex + 1}`}
                variant={product.illustrationVariant}
                category={product.category}
              />

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIndex(
                        (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
                      )
                    }
                    aria-label="이전 상세 이미지"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 border border-zinc-200 text-zinc-800 flex items-center justify-center shadow-xs hover:bg-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIndex((prev) => (prev + 1) % galleryImages.length)
                    }
                    aria-label="다음 상세 이미지"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 border border-zinc-200 text-zinc-800 flex items-center justify-center shadow-xs hover:bg-white transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-black/65 text-white text-[11px] font-mono tabular-nums">
                    {activeImageIndex + 1} / {galleryImages.length}
                  </span>
                </>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="mt-3 px-3 md:px-0 grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                {galleryImages.map((imgUrl, idx) => {
                  const isActive = activeImageIndex === idx;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`상세 썸네일 ${idx + 1} 보기`}
                      className={`relative aspect-[4/3] rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        isActive
                          ? 'border-zinc-950 ring-2 ring-zinc-950 opacity-100'
                          : 'border-zinc-200 opacity-70 hover:opacity-100 hover:border-zinc-400'
                      }`}
                    >
                      <ProductVisual
                        imageUrl={imgUrl}
                        imageSettings={getImageSettingsForUrl(imgUrl)}
                        alt={`${product.name} 썸네일 ${idx + 1}`}
                        variant={product.illustrationVariant}
                        category={product.category}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2) 상세페이지 스티키 미니 탭 바 + 본문 */}
          <div className="order-3">
            <nav
              aria-label="상품 상세 정보 섹션"
              className="sticky top-0 md:top-0 z-20 bg-white/95 backdrop-blur-md border-b border-zinc-200 px-3 sm:px-6 md:px-8 flex items-center gap-4 sm:gap-6 overflow-x-auto"
            >
              <button
                type="button"
                onClick={() => scrollToSection('story')}
                className={`py-3.5 text-xs sm:text-sm whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'story'
                    ? 'border-amber-500 text-zinc-950 font-bold'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 font-medium'
                }`}
              >
                상품 상세설명
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('spec')}
                className={`py-3.5 text-xs sm:text-sm whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'spec'
                    ? 'border-amber-500 text-zinc-950 font-bold'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 font-medium'
                }`}
              >
                사이즈 &amp; 소재 정보
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('qna')}
                className={`py-3.5 text-xs sm:text-sm whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'qna'
                    ? 'border-amber-500 text-zinc-950 font-bold'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 font-medium'
                }`}
              >
                상품 문의 (Q&amp;A) ({productInquiries.length})
              </button>
            </nav>

            <div className="px-5 sm:px-8 py-8 space-y-14">
              {/* 3) 비주얼 상세 스토리 섹션 */}
              <section
                ref={storySectionRef}
                className="scroll-mt-16 space-y-8"
                aria-label="상품 상세설명"
              >
                <div className="space-y-3 pb-6 border-b border-zinc-200/80">
                  <p className="text-xs font-semibold tracking-wider text-amber-700 uppercase">
                    MANGO DETAIL EDITORIAL · {product.category}
                  </p>
                  <h3
                    className="text-xl sm:text-2xl font-bold text-zinc-950 leading-snug"
                    style={{ textWrap: 'balance' }}
                  >
                    {product.name}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-zinc-600 leading-relaxed whitespace-pre-line">
                    {product.longDescription || product.description}
                  </p>
                </div>

                {/* 관리자 설정 상세페이지 추가 사진 (100% / 80% / 50% 2단 & 원본 높이 / 1:1 정사각) */}
                {hasCustomDetailLayouts && detailRenderBlocks.length > 0 && (
                  <div className="space-y-6">
                    {detailRenderBlocks.map((block) => {
                      if (block.kind === 'pair') {
                        return (
                          <div
                            key={block.key}
                            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                          >
                            {block.items.map((item, subIdx) => (
                              <div
                                key={`${block.key}-${subIdx}`}
                                className={`relative w-full rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200/80 ${
                                  item.heightMode === 'square' ? 'aspect-square' : ''
                                }`}
                              >
                                <img
                                  src={item.url}
                                  alt={`${product.name} 상세 컷`}
                                  referrerPolicy="no-referrer"
                                  style={
                                    item.heightMode === 'square'
                                      ? getImageDisplayStyle(item.displaySettings)
                                      : item.displaySettings
                                        ? {
                                            ...getImageDisplayStyle(
                                              item.displaySettings
                                            ),
                                            objectFit: undefined,
                                          }
                                        : undefined
                                  }
                                  className={
                                    item.heightMode === 'square'
                                      ? 'w-full h-full'
                                      : 'w-full h-auto block'
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        );
                      }

                      const { item } = block;
                      const widthClass =
                        item.widthMode === '80'
                          ? 'w-full sm:w-[80%] mx-auto'
                          : 'w-full';

                      return (
                        <div
                          key={block.key}
                          className={`relative ${widthClass} rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200/80 ${
                            item.heightMode === 'square' ? 'aspect-square' : ''
                          }`}
                        >
                          <img
                            src={item.url}
                            alt={`${product.name} 상세 컷`}
                            referrerPolicy="no-referrer"
                            style={
                              item.heightMode === 'square'
                                ? getImageDisplayStyle(item.displaySettings)
                                : item.displaySettings
                                  ? {
                                      ...getImageDisplayStyle(
                                        item.displaySettings
                                      ),
                                      objectFit: undefined,
                                    }
                                  : undefined
                            }
                            className={
                              item.heightMode === 'square'
                                ? 'w-full h-full'
                                : 'w-full h-auto block'
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-10">
                  {storyPoints.map((point, idx) => (
                    <article key={`${point.title}-${idx}`} className="space-y-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-amber-700 tracking-wide">
                          {point.badge}
                        </p>
                        <h4 className="text-lg font-bold text-zinc-950 leading-snug">
                          {point.title}
                        </h4>
                        <p className="text-sm text-zinc-600 leading-relaxed">
                          {point.description}
                        </p>
                      </div>

                      {!hasCustomDetailLayouts && point.imageUrl && (
                        <div className="relative aspect-[3/4] w-full max-w-xl mx-auto rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200/80">
                          <ProductVisual
                            imageUrl={point.imageUrl}
                            imageSettings={getImageSettingsForUrl(point.imageUrl)}
                            alt={`${product.name} - ${point.title}`}
                            variant={product.illustrationVariant}
                            category={product.category}
                          />
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>

              {/* 4) 실측 사이즈 가이드 표 & 의류 스펙 정보 */}
              <section
                ref={specSectionRef}
                className="scroll-mt-16 pt-10 border-t border-zinc-200 space-y-8"
                aria-label="사이즈 및 소재 정보"
              >
                {/* 실측 사이즈 가이드 */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <Ruler className="w-4 h-4 text-amber-600 shrink-0" />
                      <h3 className="text-base font-bold text-zinc-950">
                        실측 사이즈 가이드
                      </h3>
                    </div>
                    <span className="text-xs text-zinc-500">단위: cm (단면 기준)</span>
                  </div>

                  <div className="border border-zinc-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-center border-collapse text-xs sm:text-[13px] whitespace-nowrap">
                        <thead className="bg-[#FAF8F5] border-b border-zinc-200 text-zinc-700">
                          <tr>
                            <th className="py-3 px-3 font-semibold text-left">사이즈</th>
                            {hasShoulder && (
                              <th className="py-3 px-3 font-semibold">어깨너비</th>
                            )}
                            {hasChest && (
                              <th className="py-3 px-3 font-semibold">가슴단면</th>
                            )}
                            {hasWaist && (
                              <th className="py-3 px-3 font-semibold">허리단면</th>
                            )}
                            {hasHip && (
                              <th className="py-3 px-3 font-semibold">엉덩이단면</th>
                            )}
                            <th className="py-3 px-3 font-semibold">총장</th>
                            {hasSleeve && (
                              <th className="py-3 px-3 font-semibold">소매/밑단</th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200 tabular-nums">
                          {sizeMeasurements.map((row) => (
                            <tr key={row.size} className="hover:bg-zinc-50/70">
                              <td className="py-3 px-3 font-bold text-zinc-950 text-left bg-zinc-50/50">
                                {row.size}
                              </td>
                              {hasShoulder && (
                                <td className="py-3 px-3 text-zinc-700">
                                  {row.shoulder || '-'}
                                </td>
                              )}
                              {hasChest && (
                                <td className="py-3 px-3 text-zinc-700">
                                  {row.chest || '-'}
                                </td>
                              )}
                              {hasWaist && (
                                <td className="py-3 px-3 text-zinc-700">
                                  {row.waist || '-'}
                                </td>
                              )}
                              {hasHip && (
                                <td className="py-3 px-3 text-zinc-700">
                                  {row.hip || '-'}
                                </td>
                              )}
                              <td className="py-3 px-3 font-medium text-zinc-900">
                                {row.length}
                              </td>
                              {hasSleeve && (
                                <td className="py-3 px-3 text-zinc-700">
                                  {row.sleeve || '-'}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-zinc-500">
                    * 측정 위치 및 원단 신축성에 따라 1~2cm 정도의 오차가 발생할 수 있습니다.
                  </p>
                </div>

                {/* 의류 스펙 & 소재 정보 */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <h3 className="text-base font-bold text-zinc-950">
                      의류 스펙 및 소재 안내
                    </h3>
                  </div>

                  <div className="p-4 sm:p-5 rounded-xl border border-zinc-200 bg-white space-y-4">
                    <div className="border border-zinc-100 rounded-lg divide-y divide-zinc-100 text-xs">
                      <div className="grid grid-cols-12 p-3 gap-2">
                        <span className="col-span-3 font-semibold text-zinc-500">
                          소재 혼용률
                        </span>
                        <span className="col-span-9 font-medium text-zinc-900">
                          {specInfo.material}
                        </span>
                      </div>
                      <div className="grid grid-cols-12 p-3 gap-2">
                        <span className="col-span-3 font-semibold text-zinc-500">
                          안감 유무
                        </span>
                        <span className="col-span-9 text-zinc-800">{specInfo.lining}</span>
                      </div>
                      <div className="grid grid-cols-12 p-3 gap-2">
                        <span className="col-span-3 font-semibold text-zinc-500">
                          세탁 관리법
                        </span>
                        <span className="col-span-9 text-zinc-800 leading-relaxed">
                          {specInfo.washingGuide}
                        </span>
                      </div>
                    </div>

                    <div className="pt-1">
                      <AttributeScaleRow
                        label="신축성"
                        options={['없음', '보통', '좋음']}
                        activeValue={specInfo.elasticity}
                      />
                      <AttributeScaleRow
                        label="두께감"
                        options={['얇음', '보통', '두꺼움']}
                        activeValue={specInfo.thickness}
                      />
                      <AttributeScaleRow
                        label="비침 정도"
                        options={['없음', '약간', '있음']}
                        activeValue={specInfo.sheerness}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* 5) 상품 문의 (Q&A) 섹션 */}
              <section
                ref={qnaSectionRef}
                aria-label="상품 문의 Q&A"
                className="scroll-mt-16 pt-10 border-t border-zinc-200 space-y-4 pb-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-zinc-950">
                      상품 문의 ({productInquiries.length})
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      사이즈·재고·배송 등 궁금한 점을 남겨주시면 빠르게 답변드립니다.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsInquiryFormOpen((prev) => !prev);
                      setInquiryFormError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isInquiryFormOpen ? '작성 닫기' : '문의하기'}</span>
                  </button>
                </div>

                {/* 아코디언 문의 작성 폼 */}
                {isInquiryFormOpen && (
                  <form
                    onSubmit={handleInquirySubmit}
                    className="p-4 rounded-xl border border-zinc-200 bg-[#FAF8F5] space-y-3"
                  >
                    {inquiryFormError && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                        {inquiryFormError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                          작성자명 *
                        </label>
                        <input
                          type="text"
                          required
                          value={authorName}
                          onChange={(e) => setAuthorName(e.target.value)}
                          placeholder="성함 입력"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                          비밀번호 (4자리) *
                        </label>
                        <input
                          type="password"
                          required
                          maxLength={4}
                          inputMode="numeric"
                          value={inquiryPassword}
                          onChange={(e) =>
                            setInquiryPassword(e.target.value.replace(/\D/g, '').slice(0, 4))
                          }
                          placeholder="숫자 4자리"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                        문의 유형
                      </label>
                      <select
                        value={inquiryCategory}
                        onChange={(e) =>
                          setInquiryCategory(e.target.value as InquiryCategory)
                        }
                        className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                      >
                        {INQUIRY_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                        문의 내용 *
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={inquiryContent}
                        onChange={(e) => setInquiryContent(e.target.value)}
                        placeholder="키/몸무게, 희망 사이즈 또는 입고 일정 등 문의 내용을 작성해 주세요."
                        className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500 resize-none"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSecret}
                          onChange={(e) => setIsSecret(e.target.checked)}
                          className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
                        />
                        <span>비밀글로 작성</span>
                      </label>

                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 transition-colors cursor-pointer"
                      >
                        문의 등록
                      </button>
                    </div>
                  </form>
                )}

                {/* 문의 목록 */}
                {productInquiries.length === 0 ? (
                  <div className="py-8 text-center border border-dashed border-zinc-200 rounded-xl text-xs text-zinc-500">
                    아직 등록된 상품 문의가 없습니다. 첫 문의를 남겨보세요.
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {productInquiries.map((inq) => {
                      const isAnswered = Boolean(inq.answer);
                      const isUnlocked =
                        !inq.isSecret || isAdmin || unlockedIds.includes(inq.id);
                      const isPromptOpen = passwordPrompt?.inquiryId === inq.id;
                      const isEditing = editingInquiryId === inq.id;

                      return (
                        <li
                          key={inq.id}
                          className="p-4 rounded-xl border border-zinc-200 bg-white space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className={`font-bold ${
                                  isAnswered ? 'text-emerald-700' : 'text-zinc-500'
                                }`}
                              >
                                {isAnswered ? '답변완료' : '답변대기'}
                              </span>
                              <span aria-hidden="true" className="text-zinc-300">
                                ·
                              </span>
                              <span className="font-medium text-amber-800">
                                {inq.category}
                              </span>
                              <span aria-hidden="true" className="text-zinc-300">
                                ·
                              </span>
                              <span className="font-semibold text-zinc-800">
                                {maskAuthorName(inq.authorName)}
                              </span>
                              <span className="text-zinc-400 tabular-nums text-[11px]">
                                {inq.createdAt}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openPasswordPrompt(inq.id, 'edit')}
                                className="inline-flex items-center gap-0.5 px-2 py-1 rounded border border-zinc-200 text-[11px] font-medium text-zinc-600 hover:text-zinc-950 hover:border-zinc-400 cursor-pointer"
                              >
                                <Pencil className="w-2.5 h-2.5" />
                                <span>수정</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isAdmin) {
                                    onDeleteInquiry(inq.id);
                                  } else {
                                    openPasswordPrompt(inq.id, 'delete');
                                  }
                                }}
                                className="inline-flex items-center gap-0.5 px-2 py-1 rounded border border-red-200 text-[11px] font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                                <span>삭제</span>
                              </button>
                            </div>
                          </div>

                          {isPromptOpen && (
                            <form
                              onSubmit={(e) => handleVerifyPassword(e, inq)}
                              className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200 space-y-2"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="password"
                                  maxLength={4}
                                  inputMode="numeric"
                                  value={promptPin}
                                  onChange={(e) =>
                                    setPromptPin(
                                      e.target.value.replace(/\D/g, '').slice(0, 4)
                                    )
                                  }
                                  placeholder="비밀번호 4자리 입력"
                                  className="flex-1 px-2.5 py-1.5 rounded bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
                                />
                                <button
                                  type="submit"
                                  className="px-3 py-1.5 rounded bg-zinc-950 text-white text-[11px] font-semibold hover:bg-zinc-800 cursor-pointer"
                                >
                                  {passwordPrompt?.action === 'delete'
                                    ? '삭제 확인'
                                    : '확인'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPasswordPrompt(null)}
                                  className="px-2.5 py-1.5 rounded border border-zinc-200 bg-white text-[11px] text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                                >
                                  취소
                                </button>
                              </div>
                              {promptError && (
                                <p className="text-[11px] text-red-600 font-medium">
                                  {promptError}
                                </p>
                              )}
                            </form>
                          )}

                          {isEditing ? (
                            <form
                              onSubmit={(e) => handleSaveEdit(e, inq.id)}
                              className="space-y-2 pt-1"
                            >
                              {editError && (
                                <p className="text-[11px] text-red-600 font-medium">
                                  {editError}
                                </p>
                              )}
                              <textarea
                                rows={2}
                                value={editingContent}
                                onChange={(e) => setEditingContent(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-amber-500 resize-none"
                              />
                              <div className="flex items-center justify-between">
                                <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-700 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={editingIsSecret}
                                    onChange={(e) => setEditingIsSecret(e.target.checked)}
                                    className="w-3.5 h-3.5 accent-zinc-950"
                                  />
                                  <span>비밀글 유지</span>
                                </label>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditingInquiryId(null)}
                                    className="px-2.5 py-1 rounded border border-zinc-200 text-[11px] text-zinc-600 cursor-pointer"
                                  >
                                    취소
                                  </button>
                                  <button
                                    type="submit"
                                    className="px-3 py-1 rounded bg-zinc-950 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    수정 저장
                                  </button>
                                </div>
                              </div>
                            </form>
                          ) : !isUnlocked ? (
                            <div className="flex items-center justify-between gap-2 py-1 text-xs text-zinc-500">
                              <span className="inline-flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5 text-zinc-400" />
                                <span>비밀글로 작성된 문의입니다.</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => openPasswordPrompt(inq.id, 'unlock')}
                                className="px-2.5 py-1 rounded border border-zinc-200 bg-zinc-50 text-[11px] font-semibold text-zinc-700 hover:border-zinc-400 cursor-pointer"
                              >
                                비밀번호 확인
                              </button>
                            </div>
                          ) : (
                            <>
                              <p className="text-xs sm:text-[13px] text-zinc-800 leading-relaxed whitespace-pre-line">
                                {inq.isSecret && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 mr-1.5">
                                    <Lock className="w-3 h-3" />
                                    <span>[비밀글]</span>
                                  </span>
                                )}
                                {inq.content}
                              </p>

                              {inq.answer && (
                                <div className="p-3 rounded-lg bg-[#FAF8F5] border border-amber-200/80 space-y-1">
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="inline-flex items-center gap-1 font-bold text-zinc-950">
                                      <CornerDownRight className="w-3.5 h-3.5 text-amber-600" />
                                      <span>망고의류 관리자 답변</span>
                                    </span>
                                    {inq.answeredAt && (
                                      <span className="text-zinc-400 tabular-nums">
                                        {inq.answeredAt}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line pl-4">
                                    {inq.answer}
                                  </p>
                                </div>
                              )}
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </div>

        {/* 우측 고정(Sticky) 구매 옵션 패널 (데스크톱 약 39%) */}
        <aside
          aria-label="상품 구매 옵션"
          className="order-2 lg:col-start-2 lg:row-start-1 lg:h-full lg:overflow-y-auto lg:overscroll-contain border-b lg:border-b-0 lg:border-l border-zinc-200 bg-white p-6 sm:p-7 flex flex-col justify-between gap-6"
        >
          <div className="space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-zinc-500 pr-10">
                <span className="font-semibold text-zinc-700">{product.category}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 font-medium">도·소매</span>
              </div>

              <h2 className="mt-2 text-xl sm:text-2xl font-bold text-zinc-950 leading-snug pr-8">
                {product.name}
              </h2>

              <div className="mt-3.5 flex items-baseline gap-2.5 tabular-nums">
                {discountRate > 0 && (
                  <span className="text-lg font-bold text-amber-600">{discountRate}%</span>
                )}
                <span className="text-2xl font-bold text-zinc-950">
                  {product.price.toLocaleString('ko-KR')}원
                </span>
                {product.originalPrice > product.price && (
                  <span className="text-sm text-zinc-400 line-through">
                    {product.originalPrice.toLocaleString('ko-KR')}원
                  </span>
                )}
              </div>

              <p className="mt-3.5 text-sm text-zinc-600 leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* 사이즈 선택 */}
            <div className="pt-4 border-t border-zinc-100">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-zinc-900">사이즈 선택</span>
                <span className="text-zinc-500">선택됨: {selectedSize}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 색상 선택 */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-zinc-900">색상 선택</span>
                <span className="text-zinc-500">선택됨: {selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => {
                  const active = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-50 text-amber-950 border-amber-500 font-semibold'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      {color}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 수량 조절 */}
            <div className="flex items-center justify-between pt-4 border-t border-zinc-100">
              <span className="text-xs font-semibold text-zinc-900">수량</span>
              <div className="inline-flex items-center border border-zinc-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="수량 감소"
                  className="p-2 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="수량 증가"
                  className="p-2 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 배송 및 도·소매 안내 박스 */}
            <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200/80 space-y-1.5 text-xs text-zinc-600">
              <div className="flex items-center gap-2">
                <Truck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  {product.originNote ||
                    '국내 물류센터 직발송 · 평일 오후 3시 이전 주문 시 당일 출고'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-zinc-700 shrink-0" />
                <span>10만 원 이상 무료배송 · 도·소매 대량 주문 별도 상담</span>
              </div>
            </div>
          </div>

          {/* 하단 고정 구매 CTA */}
          <div className="pt-4 border-t border-zinc-200 space-y-3">
            <div className="flex items-center justify-between text-sm tabular-nums">
              <span className="text-zinc-500">총 상품 금액</span>
              <span className="text-xl font-bold text-zinc-950">
                {(product.price * quantity).toLocaleString('ko-KR')}원
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onAddToCart(product, selectedSize, selectedColor, quantity)}
                className="py-3 px-4 rounded-lg border border-zinc-950 text-zinc-950 text-sm font-semibold hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                장바구니 담기
              </button>
              <button
                type="button"
                onClick={() => onBuyNow(product, selectedSize, selectedColor, quantity)}
                className="py-3 px-4 rounded-lg bg-amber-500 text-zinc-950 text-sm font-bold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                바로 구매하기
              </button>
            </div>
          </div>
        </aside>
        </div>
      </div>
    </div>
  );
};
