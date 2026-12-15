export interface ImageCompressionOptions {
  maxWidth?: number;
  quality?: number;
}

const DEFAULT_MAX_WIDTH = 1000;
const DEFAULT_QUALITY = 0.8;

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

export function compressImageFile(
  file: File,
  options: ImageCompressionOptions = {}
): Promise<string> {
  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH;
  const quality = options.quality ?? DEFAULT_QUALITY;

  return new Promise((resolve, reject) => {
    if (!file.type || !file.type.startsWith('image/')) {
      reject(new Error('이미지 파일(JPG, PNG, WEBP)만 업로드할 수 있습니다.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const naturalWidth = img.naturalWidth || img.width;
        const naturalHeight = img.naturalHeight || img.height;

        if (!naturalWidth || !naturalHeight) {
          reject(new Error('이미지 크기를 확인할 수 없습니다.'));
          return;
        }

        const targetWidth =
          naturalWidth > maxWidth ? maxWidth : naturalWidth;
        const targetHeight = Math.max(
          1,
          Math.round((naturalHeight * targetWidth) / naturalWidth)
        );

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('브라우저 캔버스 초기화에 실패했습니다.'));
          return;
        }

        // 투명 배경 PNG/WEBP를 JPEG로 변환할 때 검정 배경이 생기지 않도록 흰색으로 채움
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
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
