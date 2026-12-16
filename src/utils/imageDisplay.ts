import React from 'react';
import {
  DetailImageLayoutItem,
  ImageDisplaySettings,
  Product,
} from '../types/store';

export const DEFAULT_IMAGE_DISPLAY_SETTINGS: ImageDisplaySettings = {
  scale: 100,
  posX: 50,
  posY: 50,
  objectFit: 'cover',
};

export type UploadResolutionPresetId = 'standard' | 'high' | 'light';

export interface UploadResolutionPreset {
  id: UploadResolutionPresetId;
  label: string;
  maxWidth: number;
  quality: number;
}

export const UPLOAD_RESOLUTION_PRESETS: UploadResolutionPreset[] = [
  {
    id: 'standard',
    label: 'Firestore 최적화 (가로 800px · 품질 70% 권장)',
    maxWidth: 800,
    quality: 0.7,
  },
  {
    id: 'high',
    label: '배너·대표 선명 (가로 800px · 품질 78%)',
    maxWidth: 800,
    quality: 0.78,
  },
  {
    id: 'light',
    label: '초경량 다중 업로드 (가로 600px · 품질 60%)',
    maxWidth: 600,
    quality: 0.6,
  },
];

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function normalizeImageDisplaySettings(
  settings?: Partial<ImageDisplaySettings> | null
): ImageDisplaySettings {
  return {
    scale: clampNumber(
      settings?.scale,
      50,
      200,
      DEFAULT_IMAGE_DISPLAY_SETTINGS.scale
    ),
    posX: clampNumber(
      settings?.posX,
      0,
      100,
      DEFAULT_IMAGE_DISPLAY_SETTINGS.posX
    ),
    posY: clampNumber(
      settings?.posY,
      0,
      100,
      DEFAULT_IMAGE_DISPLAY_SETTINGS.posY
    ),
    objectFit: settings?.objectFit === 'contain' ? 'contain' : 'cover',
  };
}

export function getImageDisplayStyle(
  settings?: Partial<ImageDisplaySettings> | null
): React.CSSProperties {
  const s = normalizeImageDisplaySettings(settings);
  const style: React.CSSProperties = {
    objectFit: s.objectFit,
    objectPosition: `${s.posX}% ${s.posY}%`,
    transformOrigin: `${s.posX}% ${s.posY}%`,
  };
  if (s.scale !== 100) {
    style.transform = `scale(${s.scale / 100})`;
  }
  return style;
}

export function isDefaultImageDisplaySettings(
  settings?: Partial<ImageDisplaySettings> | null
): boolean {
  const s = normalizeImageDisplaySettings(settings);
  return (
    s.scale === 100 &&
    s.posX === 50 &&
    s.posY === 50 &&
    s.objectFit === 'cover'
  );
}

export function formatImageDisplaySummary(
  settings?: Partial<ImageDisplaySettings> | null
): string {
  const s = normalizeImageDisplaySettings(settings);
  const fitLabel = s.objectFit === 'contain' ? '여백 유지(Contain)' : '꽉 채우기(Cover)';
  return `${fitLabel} · 확대 ${s.scale}% · 초점 X ${s.posX}% / Y ${s.posY}%`;
}

export function getDetailImageLayouts(product: Product): DetailImageLayoutItem[] {
  if (product.detailImageLayouts && product.detailImageLayouts.length > 0) {
    return product.detailImageLayouts
      .filter((item) => Boolean(item.url?.trim()))
      .map((item) => ({
        url: item.url.trim(),
        widthMode:
          item.widthMode === '80' || item.widthMode === '50'
            ? item.widthMode
            : '100',
        heightMode: item.heightMode === 'square' ? 'square' : 'auto',
        displaySettings: item.displaySettings
          ? normalizeImageDisplaySettings(item.displaySettings)
          : undefined,
      }));
  }

  return (product.detailImages || [])
    .map((u) => u.trim())
    .filter(Boolean)
    .map((url) => ({
      url,
      widthMode: '100' as const,
      heightMode: 'auto' as const,
    }));
}
