import {
  ExcludeAllCategory,
  Product,
  ProductSizeMeasurement,
  ProductSpecInfo,
  ProductStoryPoint,
} from '../types/store';

const CATEGORY_FALLBACK_IMAGES: Record<ExcludeAllCategory, string[]> = {
  '남성 골프웨어': [
    '/src/assets/images/detail_polo_fabric_macro_1797358290575.jpg',
    '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
    '/src/assets/images/hero_mango_golf_resort_1797354233220.jpg',
  ],
  '여성 골프웨어': [
    '/src/assets/images/detail_womens_pleats_stitch_1797358291917.jpg',
    '/src/assets/images/detail_windbreaker_zipper_1797358292238.jpg',
    '/src/assets/images/hero_mango_golf_resort_1797354233220.jpg',
  ],
  '남성 일반의류': [
    '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
    '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
    '/src/assets/images/mens_linen_shirt_sand_1797354232255.jpg',
  ],
  '여성 일반의류': [
    '/src/assets/images/detail_womens_resort_dress_1797358292656.jpg',
    '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
    '/src/assets/images/detail_womens_pleats_stitch_1797358291917.jpg',
  ],
  '잡화 악세서리': [
    '/src/assets/images/detail_polo_fabric_macro_1797358290575.jpg',
    '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
    '/src/assets/images/detail_windbreaker_zipper_1797358292238.jpg',
  ],
};

export function getGalleryImages(product: Product): string[] {
  const candidates = [
    product.imageUrl?.trim() || '',
    ...(product.detailImages || []).map((u) => u.trim()),
  ].filter(Boolean);

  const unique: string[] = [];
  for (const url of candidates) {
    if (!unique.includes(url)) unique.push(url);
  }

  if (unique.length < 3) {
    for (const fallbackUrl of CATEGORY_FALLBACK_IMAGES[product.category]) {
      if (!unique.includes(fallbackUrl)) {
        unique.push(fallbackUrl);
      }
      if (unique.length >= 3) break;
    }
  }

  return unique.slice(0, 6);
}

export function getStoryPoints(product: Product): ProductStoryPoint[] {
  if (product.storyPoints && product.storyPoints.length > 0) {
    return product.storyPoints;
  }
  const gallery = getGalleryImages(product);
  const secondary = gallery[1] || gallery[0];
  const tertiary = gallery[2] || gallery[0];

  return [
    {
      badge: '01. 원단 디테일',
      title: '고밀도 수출 라인 원단의 쾌적한 터치감',
      description:
        product.longDescription ||
        product.description ||
        '철저한 정품 및 품질 검수를 거친 고품질 기능성 원단으로 하루 종일 가볍고 산뜻한 착용감을 제공합니다.',
      imageUrl: secondary,
    },
    {
      badge: '02. 핏 & 마감 퀄리티',
      title: '자연스러운 실루엣과 정교한 봉제 완성도',
      description:
        '활동 시 움직임을 방해하지 않는 입체 패턴과 세탁 후에도 형태가 무너지지 않는 꼼꼼한 마감으로 오래도록 깔끔하게 입을 수 있습니다.',
      imageUrl: tertiary,
    },
  ];
}

export function getSizeMeasurements(product: Product): ProductSizeMeasurement[] {
  if (product.sizeMeasurements && product.sizeMeasurements.length > 0) {
    return product.sizeMeasurements;
  }

  const isPants =
    product.name.includes('팬츠') ||
    product.name.includes('슬랙스') ||
    product.illustrationVariant === 'mens-trousers';

  return product.sizes.map((size, idx) => {
    if (isPants) {
      return {
        size,
        waist: String(39 + idx * 2.5),
        hip: String(48.5 + idx * 2.5),
        length: String(99 + idx * 1.5),
        sleeve: `밑단 ${17 + idx * 0.5}`,
      };
    }
    return {
      size,
      shoulder: String(42 + idx * 2),
      chest: String(49 + idx * 2.5),
      length: String(67 + idx * 2),
      sleeve: String(22 + idx),
    };
  });
}

export function getSpecInfo(product: Product): ProductSpecInfo {
  if (product.specInfo) return product.specInfo;

  const isGolf =
    product.category === '남성 골프웨어' || product.category === '여성 골프웨어';

  return {
    material: isGolf
      ? '폴리에스터 85%, 폴리우레탄 15% (기능성 스트레치)'
      : '코튼 65%, 린넨/레이온 블렌드 35%',
    elasticity: isGolf ? 3 : 2,
    thickness: 1,
    sheerness: 1,
    lining: '없음 (단독 착용 적정 두께)',
    washingGuide: '찬물 중성세제 단독 손세탁 또는 세탁망 울코스 권장 (건조기 금지)',
  };
}

export function serializeSizeMeasurements(rows?: ProductSizeMeasurement[]): string {
  if (!rows || rows.length === 0) return '';
  return rows
    .map((row) => {
      const parts = [row.size];
      if (row.shoulder) parts.push(`어깨 ${row.shoulder}`);
      if (row.chest) parts.push(`가슴 ${row.chest}`);
      if (row.waist) parts.push(`허리 ${row.waist}`);
      if (row.hip) parts.push(`엉덩이 ${row.hip}`);
      if (row.length) parts.push(`총장 ${row.length}`);
      if (row.sleeve) parts.push(`소매/기타 ${row.sleeve}`);
      return parts.join(' | ');
    })
    .join('\n');
}

export function parseSizeMeasurementsInput(
  raw: string
): ProductSizeMeasurement[] | undefined {
  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return undefined;

  const parsed: ProductSizeMeasurement[] = [];

  for (const line of lines) {
    const tokens = line
      .split('|')
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) continue;

    const entry: ProductSizeMeasurement = {
      size: tokens[0],
      length: '-',
    };

    for (const token of tokens.slice(1)) {
      if (token.startsWith('어깨')) {
        entry.shoulder = token.replace(/^어깨\s*:?\s*/, '').trim();
      } else if (token.startsWith('가슴')) {
        entry.chest = token.replace(/^가슴\s*:?\s*/, '').trim();
      } else if (token.startsWith('허리')) {
        entry.waist = token.replace(/^허리\s*:?\s*/, '').trim();
      } else if (token.startsWith('엉덩이')) {
        entry.hip = token.replace(/^엉덩이\s*:?\s*/, '').trim();
      } else if (token.startsWith('총장')) {
        entry.length = token.replace(/^총장\s*:?\s*/, '').trim() || '-';
      } else if (token.startsWith('소매') || token.startsWith('밑단')) {
        entry.sleeve = token.replace(/^소매\/기타\s*:?\s*|^소매\s*:?\s*/, '').trim();
      } else if (entry.length === '-') {
        entry.length = token;
      }
    }

    parsed.push(entry);
  }

  return parsed.length > 0 ? parsed : undefined;
}
