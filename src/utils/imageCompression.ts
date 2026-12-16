export interface ImageCompressionOptions {
  maxWidth?: number;
  quality?: number;
  maxBytes?: number;
}

export const DEFAULT_MAX_WIDTH = 800;
export const DEFAULT_QUALITY = 0.7;
export const DEFAULT_MAX_IMAGE_BYTES = 350 * 1024; // 단일 이미지 기본 상한 350KB
export const FIRESTORE_SAFE_DOC_BYTES = 900 * 1024; // Firestore 1MB(1,048,576B) 문서 제한 안전 상한

export function estimateUtf8Bytes(value: unknown): number {
  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  if (!serialized) return 0;
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(serialized).length;
  }
  return serialized.length * 2;
}

export function isQuotaExceededError(error: unknown): boolean {
  if (!error) return false;
  if (typeof DOMException !== 'undefined' && error instanceof DOMException) {
    return (
      error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      error.code === 22 ||
      error.code === 1014
    );
  }
  if (typeof error === 'object' && error !== null) {
    const record = error as { name?: unknown; code?: unknown; message?: unknown };
    if (
      record.name === 'QuotaExceededError' ||
      record.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      record.code === 22 ||
      record.code === 1014
    ) {
      return true;
    }
    if (
      typeof record.message === 'string' &&
      /quota|storage|exceeded/i.test(record.message)
    ) {
      return true;
    }
  }
  return false;
}

function renderImageToJpegDataUrl(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number
): string {
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  if (!naturalWidth || !naturalHeight) {
    throw new Error('이미지 크기를 확인할 수 없습니다.');
  }

  const targetWidth = naturalWidth > maxWidth ? maxWidth : naturalWidth;
  const targetHeight = Math.max(
    1,
    Math.round((naturalHeight * targetWidth) / naturalWidth)
  );

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('브라우저 캔버스 초기화에 실패했습니다.');
  }

  // 투명 배경 PNG/WEBP를 JPEG로 변환할 때 검정 배경이 생기지 않도록 흰색으로 채움
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return canvas.toDataURL('image/jpeg', quality);
}

function compressLoadedImageWithinLimit(
  img: HTMLImageElement,
  initialMaxWidth: number,
  initialQuality: number,
  maxBytes: number
): string {
  const widthSteps = Array.from(
    new Set(
      [initialMaxWidth, 640, 500, 400, 320].filter((w) => w <= initialMaxWidth)
    )
  );
  const qualitySteps = Array.from(
    new Set(
      [initialQuality, 0.6, 0.5, 0.4, 0.32].filter((q) => q <= initialQuality)
    )
  );

  let bestResult = renderImageToJpegDataUrl(img, initialMaxWidth, initialQuality);
  if (estimateUtf8Bytes(bestResult) <= maxBytes) {
    return bestResult;
  }

  for (const width of widthSteps) {
    for (const quality of qualitySteps) {
      const candidate = renderImageToJpegDataUrl(img, width, quality);
      if (estimateUtf8Bytes(candidate) < estimateUtf8Bytes(bestResult)) {
        bestResult = candidate;
      }
      if (estimateUtf8Bytes(candidate) <= maxBytes) {
        return candidate;
      }
    }
  }

  return bestResult;
}

export function compressImageFile(
  file: File,
  options: ImageCompressionOptions = {}
): Promise<string> {
  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH;
  const quality = options.quality ?? DEFAULT_QUALITY;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_IMAGE_BYTES;

  return new Promise((resolve, reject) => {
    if (!file.type || !file.type.startsWith('image/')) {
      reject(new Error('이미지 파일(JPG, PNG, WEBP)만 업로드할 수 있습니다.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const compressedDataUrl = compressLoadedImageWithinLimit(
          img,
          maxWidth,
          quality,
          maxBytes
        );
        resolve(compressedDataUrl);
      } catch (err) {
        reject(
          err instanceof Error
            ? err
            : new Error('이미지 압축 처리 중 오류가 발생했습니다.')
        );
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`"${file.name}" 이미지를 불러오지 못했습니다.`));
    };

    img.src = objectUrl;
  });
}

export async function recompressDataUrlToLimit(
  dataUrl: string,
  maxBytes: number
): Promise<string> {
  if (typeof window === 'undefined' || !dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }
  if (estimateUtf8Bytes(dataUrl) <= maxBytes) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const compressed = compressLoadedImageWithinLimit(
          img,
          DEFAULT_MAX_WIDTH,
          0.62,
          maxBytes
        );
        resolve(
          estimateUtf8Bytes(compressed) < estimateUtf8Bytes(dataUrl)
            ? compressed
            : dataUrl
        );
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function compressImageFiles(
  files: FileList | File[],
  options: ImageCompressionOptions = {}
): Promise<{ dataUrls: string[]; failedCount: number; lastError: string | null }> {
  const list = Array.from(files);
  const dataUrls: string[] = [];
  let failedCount = 0;
  let lastError: string | null = null;

  for (const file of list) {
    try {
      const dataUrl = await compressImageFile(file, options);
      dataUrls.push(dataUrl);
    } catch (err) {
      failedCount += 1;
      lastError =
        err instanceof Error
          ? err.message
          : '일부 이미지 처리 중 오류가 발생했습니다.';
    }
  }

  return { dataUrls, failedCount, lastError };
}
