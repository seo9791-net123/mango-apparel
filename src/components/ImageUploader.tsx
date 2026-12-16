import React, { useId, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Loader2,
  Plus,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import {
  DetailImageHeightMode,
  DetailImageLayoutItem,
  DetailImageWidthMode,
  ImageDisplaySettings,
} from '../types/store';
import {
  compressImageFile,
  compressImageFiles,
  estimateUtf8Bytes,
} from '../utils/imageCompression';
import {
  DEFAULT_IMAGE_DISPLAY_SETTINGS,
  UPLOAD_RESOLUTION_PRESETS,
  UploadResolutionPresetId,
  formatImageDisplaySummary,
  getImageDisplayStyle,
} from '../utils/imageDisplay';
import { isSafeImageUrl } from '../utils/storeHelpers';
import { ImageAdjustModal } from './ImageAdjustModal';

export interface SampleImageOption {
  label: string;
  url: string;
}

interface BaseImageUploaderProps {
  label: string;
  helperText?: string;
  buttonLabel?: string;
  urlPlaceholder?: string;
  sampleOptions?: SampleImageOption[];
  previewAspectClass?: string;
  adjustTitle?: string;
  adjustAspectClass?: string;
}

interface SingleImageUploaderProps extends BaseImageUploaderProps {
  mode: 'single';
  value: string;
  onChange: (nextUrl: string) => void;
  displaySettings?: ImageDisplaySettings;
  onChangeDisplaySettings?: (nextSettings: ImageDisplaySettings) => void;
}

interface MultipleImageUploaderProps extends BaseImageUploaderProps {
  mode: 'multiple';
  values: DetailImageLayoutItem[];
  onChange: (nextItems: DetailImageLayoutItem[]) => void;
}

type ImageUploaderProps = SingleImageUploaderProps | MultipleImageUploaderProps;

const WIDTH_OPTIONS: {
  value: DetailImageWidthMode;
  label: string;
  shortLabel: string;
}[] = [
  { value: '100', label: '100% 전체폭', shortLabel: '100% 전체폭' },
  { value: '80', label: '80% 중간폭', shortLabel: '80% 중간폭' },
  { value: '50', label: '50% 반폭 (2단 나란히)', shortLabel: '50% 반폭' },
];

export const ImageUploader: React.FC<ImageUploaderProps> = (props) => {
  const inputId = useId();
  const presetSelectId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [resolutionPresetId, setResolutionPresetId] =
    useState<UploadResolutionPresetId>('standard');

  // 이미지 사이즈/초점 조정 모달 상태 (single 또는 multiple의 특정 index)
  const [adjustTarget, setAdjustTarget] = useState<
    | { kind: 'single' }
    | { kind: 'multiple'; index: number }
    | null
  >(null);

  const {
    mode,
    label,
    buttonLabel,
    urlPlaceholder = 'https://... 이미지 URL 직접 입력',
    sampleOptions = [],
    previewAspectClass = 'aspect-[4/5]',
    adjustTitle,
    adjustAspectClass,
  } = props;

  const activePreset =
    UPLOAD_RESOLUTION_PRESETS.find((p) => p.id === resolutionPresetId) ||
    UPLOAD_RESOLUTION_PRESETS[0];

  const resolvedButtonLabel =
    buttonLabel ||
    (mode === 'multiple' ? '내 PC 파일 업로드 (여러 장 선택)' : '내 PC 파일 업로드');

  const MAX_GALLERY_BYTES = 720 * 1024;
  const currentGalleryBytes =
    mode === 'multiple'
      ? props.values.reduce(
          (sum, item) =>
            sum + (item.url.startsWith('data:image/') ? estimateUtf8Bytes(item.url) : 0),
          0
        )
      : 0;

  const resolvedHelperText =
    props.helperText ||
    `JPG, PNG, WEBP 지원 · 가로 최대 ${activePreset.maxWidth}px · JPEG ${Math.round(
      activePreset.quality * 100
    )}% 자동 압축 (Firestore 직접 저장)`;

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    setIsCompressing(true);

    try {
      if (mode === 'single') {
        const firstFile = fileList[0];
        const compressed = await compressImageFile(firstFile, {
          maxWidth: activePreset.maxWidth,
          quality: activePreset.quality,
          maxBytes: 350 * 1024,
        });
        if (estimateUtf8Bytes(compressed) > 650 * 1024) {
          setUploadError(
            '이미지 용량이 Firestore 문서 제한(1MB)에 가까워 저장할 수 없습니다. 더 작은 이미지를 선택해 주세요.'
          );
          return;
        }
        props.onChange(compressed);
      } else {
        const remainingBytes = MAX_GALLERY_BYTES - currentGalleryBytes;
        if (remainingBytes < 45 * 1024) {
          setUploadError(
            '상세 이미지 합계 용량이 Firestore 안전 기준(720KB)에 도달했습니다. 기존 이미지를 일부 삭제한 뒤 추가해 주세요.'
          );
          return;
        }

        const perImageBudget = Math.max(
          60 * 1024,
          Math.min(220 * 1024, Math.floor(remainingBytes / Math.max(1, fileList.length)))
        );

        const { dataUrls, failedCount, lastError } = await compressImageFiles(
          fileList,
          {
            maxWidth: activePreset.maxWidth,
            quality: activePreset.quality,
            maxBytes: perImageBudget,
          }
        );

        let runningBytes = currentGalleryBytes;
        const acceptedUrls: string[] = [];
        let skippedOverLimit = 0;

        for (const url of dataUrls) {
          const itemBytes = estimateUtf8Bytes(url);
          if (runningBytes + itemBytes <= MAX_GALLERY_BYTES) {
            runningBytes += itemBytes;
            acceptedUrls.push(url);
          } else {
            skippedOverLimit += 1;
          }
        }

        if (acceptedUrls.length > 0) {
          const newItems: DetailImageLayoutItem[] = acceptedUrls.map((url) => ({
            url,
            widthMode: '100',
            heightMode: 'auto',
          }));
          props.onChange([...props.values, ...newItems]);
        }

        if (skippedOverLimit > 0) {
          setUploadError(
            `Firestore 문서당 1MB 제한 보호를 위해 ${skippedOverLimit}장은 추가되지 않았습니다. (현재 상세 사진 용량 한도 초과)`
          );
        } else if (failedCount > 0) {
          setUploadError(
            lastError || `${failedCount}개의 파일을 이미지로 변환하지 못했습니다.`
          );
        }
      }
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : '이미지 업로드 중 오류가 발생했습니다.'
      );
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    await handleFilesSelected(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleAddMultipleUrl = () => {
    if (mode !== 'multiple') return;
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (!isSafeImageUrl(trimmed)) {
      setUploadError(
        '유효한 이미지 URL(http://, https:// 또는 로컬 에셋 경로)을 입력해 주세요.'
      );
      return;
    }
    setUploadError(null);
    if (!props.values.some((item) => item.url === trimmed)) {
      props.onChange([
        ...props.values,
        { url: trimmed, widthMode: '100', heightMode: 'auto' },
      ]);
    }
    setUrlDraft('');
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    if (mode !== 'multiple') return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= props.values.length) return;
    const next = [...props.values];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    props.onChange(next);
  };

  const handleRemoveItem = (index: number) => {
    if (mode !== 'multiple') return;
    props.onChange(props.values.filter((_, idx) => idx !== index));
  };

  const handleUpdateDetailItem = (
    index: number,
    patch: Partial<DetailImageLayoutItem>
  ) => {
    if (mode !== 'multiple') return;
    props.onChange(
      props.values.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      )
    );
  };

  const modalImageUrl =
    adjustTarget?.kind === 'single' && mode === 'single'
      ? props.value
      : adjustTarget?.kind === 'multiple' && mode === 'multiple'
        ? props.values[adjustTarget.index]?.url || ''
        : '';

  const modalInitialSettings =
    adjustTarget?.kind === 'single' && mode === 'single'
      ? props.displaySettings
      : adjustTarget?.kind === 'multiple' && mode === 'multiple'
        ? props.values[adjustTarget.index]?.displaySettings
        : undefined;

  const modalAspectClass =
    adjustTarget?.kind === 'multiple' && mode === 'multiple'
      ? props.values[adjustTarget.index]?.heightMode === 'square'
        ? 'aspect-square'
        : 'aspect-[4/3]'
      : adjustAspectClass || previewAspectClass;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-zinc-700"
        >
          {label}
        </label>

        {/* 업로드 압축 해상도 선택 옵션 */}
        <div className="flex items-center gap-1.5">
          <label
            htmlFor={presetSelectId}
            className="text-[11px] font-medium text-zinc-500 whitespace-nowrap"
          >
            업로드 해상도:
          </label>
          <select
            id={presetSelectId}
            value={resolutionPresetId}
            onChange={(e) =>
              setResolutionPresetId(e.target.value as UploadResolutionPresetId)
            }
            className="px-2 py-1 rounded-md border border-zinc-300 bg-white text-[11px] font-medium text-zinc-800 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            {UPLOAD_RESOLUTION_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 드래그 앤 드롭 & 파일 선택 영역 */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`rounded-xl border-2 border-dashed p-3.5 transition-colors ${
          isDragging
            ? 'border-amber-500 bg-amber-50/70'
            : 'border-zinc-300 bg-zinc-50/70 hover:border-zinc-400'
        }`}
      >
        <input
          id={inputId}
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple={mode === 'multiple'}
          onChange={(e) => handleFilesSelected(e.target.files)}
          className="hidden"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white border border-zinc-200 flex items-center justify-center shrink-0 text-zinc-700">
              {isCompressing ? (
                <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-800">
                {isCompressing
                  ? '이미지 리사이징 및 최적화 압축 중...'
                  : '사진 파일을 이곳에 드래그하거나 버튼으로 선택하세요'}
              </p>
              <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                {resolvedHelperText}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isCompressing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>{resolvedButtonLabel}</span>
          </button>
        </div>

        {/* 이미지 URL 직접 입력 */}
        <div className="mt-3 pt-3 border-t border-zinc-200/80">
          {mode === 'single' ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={props.value}
                onChange={(e) => {
                  setUploadError(null);
                  props.onChange(e.target.value);
                }}
                placeholder={urlPlaceholder}
                className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
              {props.value.trim() && (
                <button
                  type="button"
                  onClick={() => props.onChange('')}
                  title="이미지 비우기"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-300 bg-white text-[11px] font-medium text-zinc-600 hover:bg-zinc-100 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <X className="w-3 h-3" />
                  <span>삭제</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMultipleUrl();
                  }
                }}
                placeholder={urlPlaceholder}
                className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={handleAddMultipleUrl}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs font-semibold text-zinc-800 hover:border-zinc-500 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>URL 추가</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {uploadError && (
        <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {uploadError}
        </div>
      )}

      {/* 샘플 빠른 선택 */}
      {sampleOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {sampleOptions.map((sample) => {
            const isSelected =
              mode === 'single'
                ? props.value === sample.url
                : props.values.some((item) => item.url === sample.url);
            return (
              <button
                key={sample.url}
                type="button"
                onClick={() => {
                  setUploadError(null);
                  if (mode === 'single') {
                    props.onChange(sample.url);
                  } else {
                    const next = isSelected
                      ? props.values.filter((item) => item.url !== sample.url)
                      : [
                          ...props.values,
                          {
                            url: sample.url,
                            widthMode: '100' as const,
                            heightMode: 'auto' as const,
                          },
                        ];
                    props.onChange(next);
                  }
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                  isSelected
                    ? mode === 'multiple'
                      ? 'bg-zinc-950 border-zinc-950 text-white font-semibold'
                      : 'bg-amber-50 border-amber-500 text-amber-950 font-semibold'
                    : 'bg-white border-zinc-200 text-zinc-600 hover:border-zinc-400'
                }`}
              >
                <ImageIcon className="w-3 h-3" />
                <span>{sample.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 단일 모드 미리보기 썸네일 + [사이즈/초점 조정] 버튼 */}
      {mode === 'single' && props.value.trim() && isSafeImageUrl(props.value) && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-2.5 rounded-xl border border-zinc-200 bg-white">
          <div
            className={`relative w-28 ${previewAspectClass} rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0`}
          >
            <img
              src={props.value}
              alt="선택된 이미지 미리보기"
              referrerPolicy="no-referrer"
              style={getImageDisplayStyle(props.displaySettings)}
              className="w-full h-full"
            />
            <button
              type="button"
              onClick={() => props.onChange('')}
              aria-label="선택된 이미지 삭제"
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-zinc-950/80 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-zinc-900">
                {props.value.startsWith('data:image/')
                  ? `내 PC 업로드 이미지 (${Math.round((props.value.length * 0.75) / 1024)}KB)`
                  : '이미지 미리보기'}
              </p>

              {props.onChangeDisplaySettings && (
                <button
                  type="button"
                  onClick={() => setAdjustTarget({ kind: 'single' })}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-[11px] font-bold hover:bg-amber-400 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>사이즈/초점 조정</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-zinc-500 tabular-nums">
              {formatImageDisplaySummary(
                props.displaySettings || DEFAULT_IMAGE_DISPLAY_SETTINGS
              )}
            </p>
          </div>
        </div>
      )}

      {/* 다중 모드 썸네일 그리드 (순서 변경 ◀/▶ + 개별 삭제 × + 가로 폭/높이 비율 조절) */}
      {mode === 'multiple' && props.values.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
            <span>
              등록된 상세 사진 <strong className="text-zinc-900">{props.values.length}장</strong>
              {currentGalleryBytes > 0 && (
                <span className="ml-1.5 text-zinc-500 tabular-nums">
                  (업로드 용량 {Math.round(currentGalleryBytes / 1024)}KB / 720KB)
                </span>
              )}
            </span>
            <span className="text-amber-700 font-medium">
              50% 반폭 연속 선택 시 2단 나란히 배치
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {props.values.map((item, index) => (
              <div
                key={`${index}-${item.url.slice(0, 32)}`}
                className="rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col"
              >
                <div
                  className={`relative ${
                    item.heightMode === 'square' ? 'aspect-square' : 'aspect-[4/3]'
                  } bg-zinc-100 overflow-hidden`}
                >
                  <img
                    src={item.url}
                    alt={`상세 이미지 ${index + 1}`}
                    referrerPolicy="no-referrer"
                    style={getImageDisplayStyle(item.displaySettings)}
                    className="w-full h-full"
                  />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-zinc-950/80 text-white text-[10px] font-bold tabular-nums">
                    #{index + 1} · {item.widthMode}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    aria-label={`상세 이미지 ${index + 1} 삭제`}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-zinc-950/80 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 순서 이동 & 초점 조정 바 */}
                <div className="px-2 py-1.5 bg-zinc-50 border-t border-zinc-200 flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => handleMoveItem(index, -1)}
                    title="이전 순서로 이동"
                    aria-label={`상세 이미지 ${index + 1} 앞으로 이동`}
                    className="px-2 py-1 rounded border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === props.values.length - 1}
                    onClick={() => handleMoveItem(index, 1)}
                    title="다음 순서로 이동"
                    aria-label={`상세 이미지 ${index + 1} 뒤로 이동`}
                    className="px-2 py-1 rounded border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustTarget({ kind: 'multiple', index })}
                    className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-200 bg-white text-[11px] font-semibold text-zinc-700 hover:border-amber-500 hover:text-zinc-950 cursor-pointer whitespace-nowrap"
                  >
                    <SlidersHorizontal className="w-3 h-3 text-amber-600" />
                    <span>초점 조정</span>
                  </button>
                </div>

                {/* 가로 사이즈 & 높이 비율 선택 컨트롤 */}
                <div className="p-2 bg-white border-t border-zinc-100 space-y-1.5">
                  <div className="grid grid-cols-3 gap-1">
                    {WIDTH_OPTIONS.map((opt) => {
                      const active = item.widthMode === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          title={opt.label}
                          onClick={() =>
                            handleUpdateDetailItem(index, {
                              widthMode: opt.value,
                            })
                          }
                          className={`py-1 px-1 rounded border text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-zinc-950 text-white border-zinc-950'
                              : 'bg-zinc-50 text-zinc-600 border-zinc-200 hover:border-zinc-400'
                          }`}
                        >
                          {opt.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        { value: 'auto', label: '원본 높이 유지' },
                        { value: 'square', label: '정사각(1:1) 통일' },
                      ] as { value: DetailImageHeightMode; label: string }[]
                    ).map((hOpt) => {
                      const active = item.heightMode === hOpt.value;
                      return (
                        <button
                          key={hOpt.value}
                          type="button"
                          onClick={() =>
                            handleUpdateDetailItem(index, {
                              heightMode: hOpt.value,
                            })
                          }
                          className={`py-1 px-1.5 rounded border text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-amber-500 text-zinc-950 border-amber-500'
                              : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400'
                          }`}
                        >
                          {hOpt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 이미지 크롭·줌·초점 조정 모달 */}
      <ImageAdjustModal
        isOpen={Boolean(adjustTarget && modalImageUrl)}
        imageUrl={modalImageUrl}
        title={
          adjustTarget?.kind === 'multiple'
            ? `상세 사진 #${adjustTarget.index + 1} 사이즈/초점 조정`
            : adjustTitle || `${label} 조정`
        }
        aspectRatioClass={modalAspectClass}
        initialSettings={modalInitialSettings}
        onClose={() => setAdjustTarget(null)}
        onApply={(nextSettings) => {
          if (adjustTarget?.kind === 'single' && mode === 'single') {
            props.onChangeDisplaySettings?.(nextSettings);
          } else if (adjustTarget?.kind === 'multiple' && mode === 'multiple') {
            handleUpdateDetailItem(adjustTarget.index, {
              displaySettings: nextSettings,
            });
          }
        }}
      />
    </div>
  );
};
