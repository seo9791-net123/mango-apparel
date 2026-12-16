import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  HeroConfig,
  ProductCategory,
  SlideBannerItem,
} from '../types/store';
import { CATEGORIES } from './Header';
import { HERO_IMAGE_URL, STUDIO_SAMPLE_IMAGES } from '../data/initialProducts';
import { getImageDisplayStyle } from '../utils/imageDisplay';
import { isSafeImageUrl } from '../utils/storeHelpers';
import { ImageUploader } from './ImageUploader';

interface HeroAndSlideBannersProps {
  heroConfig: HeroConfig;
  banners: SlideBannerItem[];
  isAdmin: boolean;
  onBrowseCollection: () => void;
  onSelectBannerCategory: (category: ProductCategory) => void;
  onUpdateHero: (nextHero: HeroConfig) => boolean | void;
  onSaveBanner: (banner: SlideBannerItem, isNew: boolean) => boolean | void;
  onDeleteBanner: (bannerId: string) => void;
  onEditorOpenChange: (isOpen: boolean) => void;
}

export const HeroAndSlideBanners: React.FC<HeroAndSlideBannersProps> = ({
  heroConfig,
  banners,
  isAdmin,
  onBrowseCollection,
  onSelectBannerCategory,
  onUpdateHero,
  onSaveBanner,
  onDeleteBanner,
  onEditorOpenChange,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);

  // 관리자 메인 직접 편집 모달 상태
  const [isHeroEditOpen, setIsHeroEditOpen] = useState(false);
  const [heroDraft, setHeroDraft] = useState<HeroConfig>(heroConfig);
  const [heroError, setHeroError] = useState<string | null>(null);

  const [editingBanner, setEditingBanner] = useState<SlideBannerItem | null>(null);
  const [isNewBanner, setIsNewBanner] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    setHeroDraft(heroConfig);
  }, [heroConfig]);

  useEffect(() => {
    onEditorOpenChange(isHeroEditOpen || Boolean(editingBanner));
  }, [isHeroEditOpen, editingBanner, onEditorOpenChange]);

  useEffect(() => {
    if (slideIndex >= banners.length && banners.length > 0) {
      setSlideIndex(0);
    }
  }, [banners.length, slideIndex]);

  const handlePrevSlide = () => {
    if (banners.length === 0) return;
    setSlideIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const handleNextSlide = () => {
    if (banners.length === 0) return;
    setSlideIndex((prev) => (prev + 1) % banners.length);
  };

  // 현재 슬라이드 기준으로 순환 노출할 최대 3개 카드 계산
  const visibleCount = Math.min(3, banners.length);
  const visibleBanners: SlideBannerItem[] = [];
  for (let i = 0; i < visibleCount; i++) {
    visibleBanners.push(banners[(slideIndex + i) % banners.length]);
  }

  const handleHeroSave = (e: React.FormEvent) => {
    e.preventDefault();
    setHeroError(null);
    if (!heroDraft.headline.trim()) {
      setHeroError('메인 히어로 제목을 입력해 주세요.');
      return;
    }
    if (!isSafeImageUrl(heroDraft.imageUrl)) {
      setHeroError('유효한 이미지 URL(https://, http:// 또는 로컬 경로)을 입력해 주세요.');
      return;
    }
    const saved = onUpdateHero({
      ...heroDraft,
      eyebrow: heroDraft.eyebrow.trim() || 'WHOLESALE & RETAIL',
      headline: heroDraft.headline.trim(),
      description: heroDraft.description.trim(),
      curationLabel: heroDraft.curationLabel.trim() || '2027 SEASON CURATION',
      curationSubtext: heroDraft.curationSubtext.trim(),
      imageUrl: heroDraft.imageUrl.trim() || HERO_IMAGE_URL,
    });
    if (saved === false) {
      setHeroError(
        '저장 공간이 부족합니다. 불필요한 상품이나 배너를 삭제하거나 사진 장수를 줄여주세요.'
      );
      return;
    }
    setIsHeroEditOpen(false);
  };

  const openAddBanner = () => {
    setIsNewBanner(true);
    setBannerError(null);
    setEditingBanner({
      id: `banner-${Date.now()}`,
      tag: 'SPECIAL PICK',
      title: '',
      subtitle: '',
      imageUrl: STUDIO_SAMPLE_IMAGES[0].url,
      targetCategory: '전체상품',
    });
  };

  const openEditBanner = (banner: SlideBannerItem) => {
    setIsNewBanner(false);
    setBannerError(null);
    setEditingBanner({ ...banner });
  };

  const handleBannerSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner) return;
    setBannerError(null);
    if (!editingBanner.title.trim()) {
      setBannerError('배너 제목을 입력해 주세요.');
      return;
    }
    if (!isSafeImageUrl(editingBanner.imageUrl)) {
      setBannerError('유효한 이미지 URL(https://, http:// 또는 로컬 경로)을 입력해 주세요.');
      return;
    }
    const saved = onSaveBanner(
      {
        ...editingBanner,
        tag: editingBanner.tag.trim() || 'CURATION',
        title: editingBanner.title.trim(),
        subtitle: editingBanner.subtitle.trim(),
        imageUrl: editingBanner.imageUrl.trim() || STUDIO_SAMPLE_IMAGES[0].url,
      },
      isNewBanner
    );
    if (saved === false) {
      setBannerError(
        '저장 공간이 부족합니다. 불필요한 상품이나 배너를 삭제하거나 사진 장수를 줄여주세요.'
      );
      return;
    }
    setEditingBanner(null);
  };

  return (
    <>
      {/* 메인 히어로 섹션 */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-stretch">
            {/* 좌측 타이포그래피 & 브랜드 메시지 */}
            <div className="lg:col-span-5 flex flex-col justify-between py-1 sm:py-2">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] sm:text-xs font-semibold tracking-wider text-amber-600 uppercase mb-1 sm:mb-0">
                    {heroConfig.eyebrow}
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setHeroDraft(heroConfig);
                        setHeroError(null);
                        setIsHeroEditOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-950 text-white text-[11px] font-semibold hover:bg-zinc-800 cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3 h-3 text-amber-400" />
                      <span>히어로 수정</span>
                    </button>
                  )}
                </div>

                <h1
                  className="mt-1.5 sm:mt-3 text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-zinc-950 leading-snug sm:leading-[1.18]"
                  style={{ textWrap: 'balance' }}
                >
                  {heroConfig.headline}
                </h1>

                <p className="mt-2 sm:mt-4 text-xs sm:text-base text-zinc-600 leading-relaxed max-w-md">
                  {heroConfig.description}
                </p>

                <div className="mt-4 sm:mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onBrowseCollection}
                    className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-6 sm:py-3 rounded-lg bg-zinc-950 text-white text-xs sm:text-sm font-semibold hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>전체 컬렉션 보기</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 도·소매 및 국내 배송 핵심 안내 스트립 */}
              <div className="mt-4 pt-4 sm:mt-8 sm:pt-6 border-t border-zinc-200 grid grid-cols-3 gap-2 sm:gap-4">
                <div>
                  <p className="text-[11px] sm:text-xs text-zinc-500">국내 택배 빠른 배송</p>
                  <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm font-semibold text-zinc-950 tabular-nums">
                    평일 당일~익일 출고
                  </p>
                </div>
                <div>
                  <p className="text-[11px] sm:text-xs text-zinc-500">무료배송 기준</p>
                  <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm font-semibold text-zinc-950 tabular-nums">
                    100,000원 이상
                  </p>
                </div>
                <div>
                  <p className="text-[11px] sm:text-xs text-zinc-500">도·소매 대량 구매</p>
                  <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm font-semibold text-zinc-950 tabular-nums">
                    사업자·단체 주문 환영
                  </p>
                </div>
              </div>
            </div>

            {/* 우측 16:9 캠페인 화보 (좌측 하단 2027 SEASON CURATION 유지, 우측 하단 통관 문구 삭제 유지) */}
            <div className="lg:col-span-7">
              <div className="relative w-full aspect-[16/9] lg:h-full lg:min-h-[380px] rounded-xl overflow-hidden bg-zinc-100">
                <img
                  src={heroConfig.imageUrl}
                  alt="리조트 골프 코스에서 촬영한 망고의류 남녀 골프웨어 캠페인 화보"
                  referrerPolicy="no-referrer"
                  style={getImageDisplayStyle(heroConfig.imageSettings)}
                  className="w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-start text-white">
                  <div>
                    <p className="text-xs font-medium text-amber-300">
                      {heroConfig.curationLabel}
                    </p>
                    <p className="text-base sm:text-lg font-semibold mt-0.5">
                      {heroConfig.curationSubtext}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 멀티 카드 슬라이드 배너 */}
      <section
        aria-label="시즌 프로모션 멀티 카드 슬라이드 배너"
        className="border-b border-zinc-200 bg-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-bold text-zinc-950 tracking-tight">
                시즌 큐레이션 하이라이트
              </h2>
              <span className="text-xs text-zinc-400 tabular-nums">
                {banners.length > 0 ? `${slideIndex + 1} / ${banners.length}` : '0 / 0'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={openAddBanner}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>배너 추가</span>
                </button>
              )}

              {banners.length > 1 && (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="이전 배너"
                    className="p-1.5 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="다음 배너"
                    className="p-1.5 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {banners.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-zinc-200 rounded-xl text-xs text-zinc-500">
              등록된 슬라이드 배너가 없습니다.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleBanners.map((banner) => (
                <div
                  key={banner.id}
                  className="group relative rounded-xl overflow-hidden border border-zinc-200 bg-zinc-100 aspect-[16/9]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectBannerCategory(banner.targetCategory)}
                    className="w-full h-full text-left cursor-pointer block"
                  >
                    <div className="w-full h-full overflow-hidden transition-transform duration-300 group-hover:scale-[1.03]">
                      <img
                        src={banner.imageUrl}
                        alt={banner.title}
                        referrerPolicy="no-referrer"
                        style={getImageDisplayStyle(banner.imageSettings)}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                    <div className="absolute bottom-3.5 left-4 right-4 text-white">
                      <p className="text-[11px] font-semibold text-amber-300 tracking-wide">
                        {banner.tag} · {banner.targetCategory}
                      </p>
                      <h3 className="mt-0.5 text-sm sm:text-base font-bold leading-snug line-clamp-1">
                        {banner.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-white/85 line-clamp-1">
                        {banner.subtitle}
                      </p>
                    </div>
                  </button>

                  {/* 관리자 직접 수정/삭제 컨트롤 */}
                  {isAdmin && (
                    <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditBanner(banner)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/95 text-zinc-900 text-[11px] font-semibold shadow-xs hover:bg-white cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>수정</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBanner(banner.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-600/95 text-white text-[11px] font-semibold shadow-xs hover:bg-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>삭제</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 관리자용 메인 히어로 직접 수정 모달 */}
      {isAdmin && isHeroEditOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overscroll-contain"
          onClick={() => setIsHeroEditOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="메인 히어로 직접 수정"
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-zinc-950 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">메인 히어로 영역 수정</h3>
              <button
                type="button"
                onClick={() => setIsHeroEditOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleHeroSave} className="p-6 space-y-4 overflow-y-auto overscroll-contain">
              {heroError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {heroError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  상단 영문 서브 타이틀
                </label>
                <input
                  type="text"
                  value={heroDraft.eyebrow}
                  onChange={(e) => setHeroDraft({ ...heroDraft, eyebrow: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  메인 헤드라인 *
                </label>
                <input
                  type="text"
                  required
                  value={heroDraft.headline}
                  onChange={(e) => setHeroDraft({ ...heroDraft, headline: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  설명 문구
                </label>
                <textarea
                  rows={2}
                  value={heroDraft.description}
                  onChange={(e) => setHeroDraft({ ...heroDraft, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    화보 좌측 하단 라벨
                  </label>
                  <input
                    type="text"
                    value={heroDraft.curationLabel}
                    onChange={(e) =>
                      setHeroDraft({ ...heroDraft, curationLabel: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    화보 좌측 하단 문구
                  </label>
                  <input
                    type="text"
                    value={heroDraft.curationSubtext}
                    onChange={(e) =>
                      setHeroDraft({ ...heroDraft, curationSubtext: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <ImageUploader
                  mode="single"
                  label="히어로 배너 이미지 (파일 업로드 또는 URL 입력)"
                  value={heroDraft.imageUrl}
                  onChange={(nextUrl) =>
                    setHeroDraft({
                      ...heroDraft,
                      imageUrl: nextUrl,
                      imageSettings: nextUrl ? heroDraft.imageSettings : undefined,
                    })
                  }
                  displaySettings={heroDraft.imageSettings}
                  onChangeDisplaySettings={(nextSettings) =>
                    setHeroDraft({ ...heroDraft, imageSettings: nextSettings })
                  }
                  adjustTitle="메인 히어로 이미지 사이즈/초점 조정"
                  adjustAspectClass="aspect-[16/9]"
                  buttonLabel="내 PC에서 배너 이미지 선택"
                  urlPlaceholder="https://... 또는 아래 샘플 이미지 클릭"
                  previewAspectClass="aspect-[16/9]"
                  sampleOptions={[
                    { label: '기본 골프 화보', url: HERO_IMAGE_URL },
                    ...STUDIO_SAMPLE_IMAGES.slice(0, 3),
                  ]}
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsHeroEditOpen(false)}
                  className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
                >
                  히어로 저장
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 관리자용 슬라이드 배너 추가/수정 모달 */}
      {isAdmin && editingBanner && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overscroll-contain"
          onClick={() => setEditingBanner(null)}
          role="dialog"
          aria-modal="true"
          aria-label="슬라이드 배너 편집"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-zinc-950 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {isNewBanner ? '새 슬라이드 배너 추가' : '슬라이드 배너 수정'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBannerSave} className="p-6 space-y-3.5 overflow-y-auto overscroll-contain">
              {bannerError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {bannerError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  상단 영문 태그
                </label>
                <input
                  type="text"
                  value={editingBanner.tag}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, tag: e.target.value })
                  }
                  placeholder="MEN GOLF"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  배너 제목 *
                </label>
                <input
                  type="text"
                  required
                  value={editingBanner.title}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, title: e.target.value })
                  }
                  placeholder="예: 여름 필드 쿨링 골프웨어"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  부제목
                </label>
                <input
                  type="text"
                  value={editingBanner.subtitle}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, subtitle: e.target.value })
                  }
                  placeholder="예: 흡한속건 피케 카라티 특가"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  연결 카테고리
                </label>
                <select
                  value={editingBanner.targetCategory}
                  onChange={(e) =>
                    setEditingBanner({
                      ...editingBanner,
                      targetCategory: e.target.value as ProductCategory,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white focus:outline-none focus:border-amber-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <ImageUploader
                  mode="single"
                  label="슬라이드 배너 이미지 (파일 업로드 또는 URL 입력)"
                  value={editingBanner.imageUrl}
                  onChange={(nextUrl) =>
                    setEditingBanner({
                      ...editingBanner,
                      imageUrl: nextUrl,
                      imageSettings: nextUrl ? editingBanner.imageSettings : undefined,
                    })
                  }
                  displaySettings={editingBanner.imageSettings}
                  onChangeDisplaySettings={(nextSettings) =>
                    setEditingBanner({
                      ...editingBanner,
                      imageSettings: nextSettings,
                    })
                  }
                  adjustTitle="슬라이드 배너 이미지 사이즈/초점 조정"
                  adjustAspectClass="aspect-[16/9]"
                  buttonLabel="내 PC에서 배너 이미지 선택"
                  urlPlaceholder="https://... 또는 아래 샘플 이미지 클릭"
                  previewAspectClass="aspect-[16/9]"
                  sampleOptions={STUDIO_SAMPLE_IMAGES}
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBanner(null)}
                  className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 cursor-pointer"
                >
                  {isNewBanner ? '배너 추가' : '배너 저장'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
