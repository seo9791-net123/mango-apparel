import { HeroConfig, NoticeItem, Product, SlideBannerItem } from '../types/store';

export const HERO_IMAGE_URL = '/src/assets/images/hero_mango_golf_resort_1797354233220.jpg';

export const DEFAULT_HERO_CONFIG: HeroConfig = {
  eyebrow: 'OVERSEAS DIRECT · GOLF & DAILY COLLECTION',
  headline: '필드의 퍼포먼스를 일상의 여유로, 해외 직구 셀렉션',
  description:
    '해외 직구 전문 프리미엄 남녀 골프웨어와 통기성 높은 데일리 리조트웨어를 중간 유통 마진 없이 항공특송 3~5일 내 받아보세요.',
  curationLabel: '2027 SEASON CURATION',
  curationSubtext: '해외 직구 직소싱 · 합리적인 직구 가격',
  imageUrl: HERO_IMAGE_URL,
};

export const INITIAL_SLIDE_BANNERS: SlideBannerItem[] = [
  {
    id: 'banner-1',
    tag: 'MEN GOLF',
    title: '여름 필드 쿨링 골프웨어',
    subtitle: '흡한속건 피케 카라티 · 4-WAY 스트레치 팬츠',
    imageUrl: '/src/assets/images/mens_golf_polo_ice_1797354231014.jpg',
    targetCategory: '남성 골프웨어',
  },
  {
    id: 'banner-2',
    tag: 'WOMEN GOLF',
    title: '망고 시그니처 라운딩 셋업',
    subtitle: 'UV 차단 슬리브리스 & 플리츠 스커트 특가',
    imageUrl: '/src/assets/images/womens_golf_setup_mango_1797354231556.jpg',
    targetCategory: '여성 골프웨어',
  },
  {
    id: 'banner-3',
    tag: 'RESORT DAILY',
    title: '프렌치 린넨 오픈카라 데일리 셔츠',
    subtitle: '가볍고 시원한 천연 린넨 · 데일리 리조트룩',
    imageUrl: '/src/assets/images/mens_linen_shirt_sand_1797354232255.jpg',
    targetCategory: '남성 일반의류',
  },
  {
    id: 'banner-4',
    tag: 'LIGHT OUTER',
    title: '초경량 UV 차단 크롭 바람막이',
    subtitle: '145g 패커블 아우터 · 새벽 라운딩 필수템',
    imageUrl: '/src/assets/images/womens_golf_windbreaker_1797354231830.jpg',
    targetCategory: '여성 골프웨어',
  },
];

export const INITIAL_NOTICES: NoticeItem[] = [
  {
    id: 'notice-1',
    title: '해외 직구 물류센터 항공특송 배송 안내',
    content:
      '평일 오후 3시 이전 결제 완료 주문 건은 당일 해외 직구 물류센터에서 정품 검수 후 항공특송으로 출고됩니다.\n\n인천공항 통관 및 국내 택배 인계를 거쳐 영업일 기준 3~5일 내 수령하실 수 있으며, 15만 원 이상 주문 시 국제 항공특송 배송비(9,000원)가 무료로 자동 적용됩니다.',
    date: '2026-12-15',
    isPinned: true,
    showAsEntryPopup: true,
  },
  {
    id: 'notice-2',
    title: '개인통관고유부호 입력 및 목록통관 $150 안내',
    content:
      '해외직구 세관 통관을 위해 주문서 작성 시 수령인 명의의 P로 시작하는 13자리 개인통관고유부호 입력이 필수입니다.\n\n총 상품 금액이 미화 $150(한화 약 200,000원)을 초과하는 경우 한국 세관 통관 시 관부가세가 부과될 수 있으므로 장바구니 내 자동 안내 메시지를 확인해 주세요.',
    date: '2026-12-12',
    isPinned: true,
    showAsEntryPopup: false,
  },
  {
    id: 'notice-3',
    title: '신규 회원가입 적립금 및 무료배송 혜택 안내',
    content:
      '망고의류 일반 회원으로 가입하시면 주문 시 수령인 성함, 연락처, 개인통관고유부호가 자동으로 연동되어 더욱 빠르고 편리하게 해외직구 주문을 완료하실 수 있습니다.\n\n15만 원 이상 구매 시 전 품목 무료 항공특송 혜택이 상시 제공됩니다.',
    date: '2026-12-08',
    isPinned: false,
    showAsEntryPopup: false,
  },
];

export const STUDIO_SAMPLE_IMAGES = [
  {
    label: '남성 쿨링 골프 폴로',
    url: '/src/assets/images/mens_golf_polo_ice_1797354231014.jpg',
  },
  {
    label: '남성 테일러드 골프 팬츠',
    url: '/src/assets/images/mens_golf_pants_navy_1797354230418.jpg',
  },
  {
    label: '여성 망고 플리츠 셋업',
    url: '/src/assets/images/womens_golf_setup_mango_1797354231556.jpg',
  },
  {
    label: '여성 UV 크롭 바람막이',
    url: '/src/assets/images/womens_golf_windbreaker_1797354231830.jpg',
  },
  {
    label: '남성 린넨 리조트 셔츠',
    url: '/src/assets/images/mens_linen_shirt_sand_1797354232255.jpg',
  },
];

export const DETAIL_SAMPLE_IMAGES = [
  {
    label: '피케 원단·카라 디테일',
    url: '/src/assets/images/detail_polo_fabric_macro_1797358290575.jpg',
  },
  {
    label: '테일러드 팬츠 핏·주름',
    url: '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
  },
  {
    label: '여성 플리츠·니트 봉제',
    url: '/src/assets/images/detail_womens_pleats_stitch_1797358291917.jpg',
  },
  {
    label: '프렌치 린넨·자개단추',
    url: '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
  },
  {
    label: '원피스·자켓 리조트 핏',
    url: '/src/assets/images/detail_womens_resort_dress_1797358292656.jpg',
  },
  {
    label: '바람막이 지퍼·통기 타공',
    url: '/src/assets/images/detail_windbreaker_zipper_1797358292238.jpg',
  },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'mg-golf-m-01',
    name: '[아우룸 골프] 아이스 피케 쿨링 카라티',
    category: '남성 골프웨어',
    originalPrice: 148000,
    price: 89000,
    sizes: ['95', '100', '105', '110'],
    colors: ['아이보리/차콜', '스노우 화이트', '딥 네이비'],
    imageUrl: '/src/assets/images/mens_golf_polo_ice_1797354231014.jpg',
    detailImages: [
      '/src/assets/images/mens_golf_polo_ice_1797354231014.jpg',
      '/src/assets/images/detail_polo_fabric_macro_1797358290575.jpg',
      '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
      '/src/assets/images/hero_mango_golf_resort_1797354233220.jpg',
    ],
    illustrationVariant: 'mens-polo',
    description:
      '해외 직구 프리미엄 수출 공장에서 생산된 고밀도 아이스 피케 원단을 적용해 한여름 라운딩에서도 땀이 차지 않고 쾌적한 스윙을 돕습니다. 칼라와 소매 배색 디테일로 단정한 필드룩을 완성합니다.',
    longDescription:
      '무더운 여름철 18홀 내내 처음 입은 듯한 청량감을 유지하도록 설계된 아우룸 골프의 시그니처 쿨링 카라티입니다. 미세 공기층을 형성하는 기능성 벌집 피케 조직이 땀을 빠르게 흡수하고 건조시켜 피부에 달라붙지 않으며, UV50+ 자외선 차단 가공으로 강한 필드 햇볕 아래서도 쾌적한 컨디션을 지켜줍니다.',
    storyPoints: [
      {
        badge: '01. 원단 디테일',
        title: '닿자마자 시원한 고밀도 아이스 피케 조직',
        description:
          '일반 면 피케 대비 2배 빠른 흡한속건 기능성 냉감 원사를 적용해 땀 배출 후에도 끈적임 없이 산뜻한 터치감을 유지합니다.',
        imageUrl: '/src/assets/images/detail_polo_fabric_macro_1797358290575.jpg',
      },
      {
        badge: '02. 핏 & 착용감',
        title: '스윙 궤적을 방해하지 않는 입체 레귤러 핏',
        description:
          '어깨와 암홀 라인에 여유를 준 인체공학적 패턴으로 백스윙과 피니시 동작에서도 당김 없이 자연스럽게 떨어집니다.',
        imageUrl: '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
      },
      {
        badge: '03. 마감 퀄리티',
        title: '세탁 후에도 무너지지 않는 고탄력 히든 카라',
        description:
          '이중 직조된 립 카라와 매트 각인 단추, 피부 쓸림을 줄인 플랫락 봉제로 클럽하우스 격식까지 완벽히 갖췄습니다.',
        imageUrl: '/src/assets/images/hero_mango_golf_resort_1797354233220.jpg',
      },
    ],
    sizeMeasurements: [
      { size: '95', shoulder: '44', chest: '51', length: '69', sleeve: '22' },
      { size: '100', shoulder: '46', chest: '53.5', length: '71', sleeve: '23' },
      { size: '105', shoulder: '48', chest: '56', length: '73', sleeve: '24' },
      { size: '110', shoulder: '50', chest: '58.5', length: '75', sleeve: '25' },
    ],
    specInfo: {
      material: '나일론 78%, 폴리우레탄 22% (기능성 쿨링 피케)',
      elasticity: 3,
      thickness: 1,
      sheerness: 1,
      lining: '없음 (단독 착용 쾌적)',
      washingGuide: '30℃ 이하 중성세제 단독 손세탁 또는 세탁망 약한 코스 권장 (건조기 사용 금지)',
    },
    originNote: '해외 직구 물류센터 직발송 · 흡한속건 UV50+ 기능성',
  },
  {
    id: 'mg-golf-m-02',
    name: '[망고 퍼포먼스] 4-WAY 스트레치 테일러드 골프 팬츠',
    category: '남성 골프웨어',
    originalPrice: 169000,
    price: 109000,
    sizes: ['S(30)', 'M(32)', 'L(34)', 'XL(36)'],
    colors: ['딥 네이비', '차콜 블랙', '샌드 베이지'],
    imageUrl: '/src/assets/images/mens_golf_pants_navy_1797354230418.jpg',
    detailImages: [
      '/src/assets/images/mens_golf_pants_navy_1797354230418.jpg',
      '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
      '/src/assets/images/detail_polo_fabric_macro_1797358290575.jpg',
    ],
    illustrationVariant: 'mens-trousers',
    description:
      '사방 스판 원단과 허리 히든 밴딩을 결합해 어드레스와 풀스윙 시 복부 압박이 없는 필드 전용 치노 팬츠입니다. 구김이 적어 출장·여행 라운딩룩으로도 활용도가 높습니다.',
    longDescription:
      '정장 슬랙스처럼 매끈한 테일러드 실루엣 속에 4방향 고탄성 스판과 발수 코팅을 숨긴 퍼포먼스 팬츠입니다. 그린 위에서 쪼그려 앉아 라이를 읽을 때도 무릎과 허벅지가 편안하며, 이슬이나 가벼운 비를 튕겨내는 생활 발수 처리로 하루 종일 깔끔한 핏을 유지합니다.',
    storyPoints: [
      {
        badge: '01. 핏 & 착용감',
        title: '허리 히든 E-BAND와 슬림 테이퍼드 라인',
        description:
          '겉으로는 정갈한 벨트 루프 팬츠로 보이지만 허리 안쪽에 최대 3cm 늘어나는 히든 밴딩이 적용되어 장시간 라운딩에도 복부가 편안합니다.',
        imageUrl: '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
      },
      {
        badge: '02. 원단 디테일',
        title: '생활 발수 가공된 4-WAY 스트레치 트윌',
        description:
          '구김 복원력이 우수해 캐리어나 보스턴백에 접어 넣었다 꺼내도 다림질 없이 바로 착용할 수 있습니다.',
        imageUrl: '/src/assets/images/detail_polo_fabric_macro_1797358290575.jpg',
      },
    ],
    sizeMeasurements: [
      { size: 'S(30)', waist: '39', hip: '48.5', length: '99', sleeve: '밑단 17' },
      { size: 'M(32)', waist: '41.5', hip: '51', length: '101', sleeve: '밑단 17.5' },
      { size: 'L(34)', waist: '44', hip: '53.5', length: '102', sleeve: '밑단 18' },
      { size: 'XL(36)', waist: '46.5', hip: '56', length: '103', sleeve: '밑단 18.5' },
    ],
    specInfo: {
      material: '폴리에스터 86%, 폴리우레탄 14% (생활 발수 트윌)',
      elasticity: 3,
      thickness: 2,
      sheerness: 1,
      lining: '없음 (안감 포켓 메시 처리)',
      washingGuide: '찬물 뒤집어 세탁 권장 · 염소계 표백제 사용 금지',
    },
    originNote: '해외 직구 물류센터 직발송 · 생활 발수 & 구김 방지 가공',
  },
  {
    id: 'mg-golf-w-01',
    name: '[망고 시그니처] UV 쿨링 슬리브리스 & 플리츠 스커트 셋업',
    category: '여성 골프웨어',
    originalPrice: 219000,
    price: 139000,
    sizes: ['S', 'M', 'L'],
    colors: ['화이트/망고골드', '화이트/딥네이비'],
    imageUrl: '/src/assets/images/womens_golf_setup_mango_1797354231556.jpg',
    detailImages: [
      '/src/assets/images/womens_golf_setup_mango_1797354231556.jpg',
      '/src/assets/images/detail_womens_pleats_stitch_1797358291917.jpg',
      '/src/assets/images/detail_windbreaker_zipper_1797358292238.jpg',
      '/src/assets/images/hero_mango_golf_resort_1797354233220.jpg',
    ],
    illustrationVariant: 'womens-setup',
    description:
      '시원한 터치감의 화이트 슬리브리스 니트 카라톱과 화사한 망고골드 컬러의 A라인 플리츠 큐롯 스커트로 구성된 여름 라운딩 베스트셀러 셋업입니다. 속바지가 내장되어 활동성이 뛰어납니다.',
    longDescription:
      '필드의 푸른 잔디 위에서 가장 화사하게 빛나는 망고골드 시그니처 투피스 셋업입니다. 상의는 목선을 단정하게 잡아주는 골지 배색 슬리브리스 니트로 제작되었고, 하의는 바람에 흔들릴 때마다 입체적인 실루엣이 살아나는 하이웨이스트 플리츠 스코트로 다리가 길어 보이는 비율을 완성합니다.',
    storyPoints: [
      {
        badge: '01. 원단 & 플리츠',
        title: '풀리지 않는 고열 세팅 칼각 A라인 플리츠',
        description:
          '스윙과 워킹 시 경쾌하게 퍼지는 와이드 플리츠에 신축성 좋은 속바지(이너팬츠)를 일체형으로 내장해 안심하고 라운딩에 집중할 수 있습니다.',
        imageUrl: '/src/assets/images/detail_womens_pleats_stitch_1797358291917.jpg',
      },
      {
        badge: '02. 핏 & 착용감',
        title: 'UV 차단 냉감 니트와 하이웨이스트 비율',
        description:
          '상의의 미세 통기 메시 니트가 열기를 빠르게 방출하며, 스커트 사이드 콘실 지퍼와 포켓 디테일로 실용성까지 높였습니다.',
        imageUrl: '/src/assets/images/detail_windbreaker_zipper_1797358292238.jpg',
      },
    ],
    sizeMeasurements: [
      { size: 'S', shoulder: '34', chest: '41', waist: '33', length: '상의 56 / 스커트 38' },
      { size: 'M', shoulder: '35.5', chest: '43.5', waist: '35.5', length: '상의 57.5 / 스커트 39.5' },
      { size: 'L', shoulder: '37', chest: '46', waist: '38', length: '상의 59 / 스커트 41' },
    ],
    specInfo: {
      material: '상의: 레이온 65%, 나일론 35% / 하의: 폴리에스터 92%, 스판 8%',
      elasticity: 3,
      thickness: 1,
      sheerness: 1,
      lining: '스커트 이너팬츠 일체형 내장',
      washingGuide: '찬물 중성세제 단독 손세탁 권장 · 비틀어 짜기 금지',
    },
    originNote: '해외 직구 직소싱 · 이너팬츠 일체형',
  },
  {
    id: 'mg-golf-w-02',
    name: '[세올라 골프] 초경량 시어 UV 차단 크롭 바람막이',
    category: '여성 골프웨어',
    originalPrice: 245000,
    price: 159000,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['쉬어 아이보리', '소프트 망고'],
    imageUrl: '/src/assets/images/womens_golf_windbreaker_1797354231830.jpg',
    detailImages: [
      '/src/assets/images/womens_golf_windbreaker_1797354231830.jpg',
      '/src/assets/images/detail_windbreaker_zipper_1797358292238.jpg',
      '/src/assets/images/detail_womens_pleats_stitch_1797358291917.jpg',
    ],
    illustrationVariant: 'womens-linen-set',
    description:
      '자외선 차단(UPF 50+) 기능과 미세 통기 타공이 적용된 초경량 시어 원단의 크롭 윈드브레이커입니다. 매트 골드 투웨이 지퍼와 래글런 소매 라인으로 스윙 시 어깨 걸림이 없습니다.',
    longDescription:
      '새벽 티오프의 선선한 바람부터 한낮의 따가운 자외선까지 한 벌로 막아주는 145g 초경량 아우터입니다. 손바닥 크기로 가볍게 접어 골프 파우치에 쏙 들어가는 패커블 사양이며, 은은한 시어 텍스처와 크롭 기장이 스커트·조거팬츠 어디에나 세련되게 매치됩니다.',
    storyPoints: [
      {
        badge: '01. 마감 퀄리티',
        title: '매트 골드 투웨이 지퍼 & 미세 통기 펀칭 원단',
        description:
          '하단 지퍼를 살짝 열어 스윙 시 허리 라인을 더욱 편안하게 연출할 수 있으며, 미세 마이크로 타공으로 땀이 차는 현상을 막아줍니다.',
        imageUrl: '/src/assets/images/detail_windbreaker_zipper_1797358292238.jpg',
      },
      {
        badge: '02. 핏 & 착용감',
        title: '어깨 움직임이 자유로운 래글런 크롭 실루엣',
        description:
          '이너 슬리브리스나 카라티 위에 가볍게 걸쳐도 부해 보이지 않으며 밑단 스트링으로 원하는 핏 조절이 가능합니다.',
        imageUrl: '/src/assets/images/detail_womens_pleats_stitch_1797358291917.jpg',
      },
    ],
    sizeMeasurements: [
      { size: 'S', chest: '48', length: '48', sleeve: '래글런 70' },
      { size: 'M', chest: '50.5', length: '49.5', sleeve: '래글런 71.5' },
      { size: 'L', chest: '53', length: '51', sleeve: '래글런 73' },
      { size: 'XL', chest: '55.5', length: '52.5', sleeve: '래글런 74.5' },
    ],
    specInfo: {
      material: '나일론 90%, 폴리우레탄 10% (UPF 50+ 초경량 시어 립스탑)',
      elasticity: 2,
      thickness: 1,
      sheerness: 2,
      lining: '없음 (145g 초경량 홑겹)',
      washingGuide: '지퍼를 채운 상태에서 미온수 가벼운 손세탁 후 그늘 건조',
    },
    originNote: '해외 직구 프리미엄 라인 · 145g 초경량 패커블',
  },
  {
    id: 'mg-daily-m-01',
    name: '[망고 리조트] 프렌치 린넨 오픈카라 데일리 셔츠',
    category: '남성 일반의류',
    originalPrice: 98000,
    price: 59000,
    sizes: ['95', '100', '105'],
    colors: ['샌드 베이지', '스노우 화이트', '올리브'],
    imageUrl: '/src/assets/images/mens_linen_shirt_sand_1797354232255.jpg',
    detailImages: [
      '/src/assets/images/mens_linen_shirt_sand_1797354232255.jpg',
      '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
      '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
    ],
    illustrationVariant: 'mens-polo',
    description:
      '해외 직구 고급 천연 린넨과 코튼을 황금 비율로 혼방해 까슬거림을 줄이고 통기성을 극대화한 오픈카라 반팔 셔츠입니다. 천연 자개 단추와 여유로운 릴렉스 핏으로 가성비 좋은 데일리룩을 완성합니다.',
    longDescription:
      '리조트 여행부터 주말 브런치, 비즈니스 캐주얼까지 여름철 가장 손이 자주 가는 프렌치 린넨 오픈카라 셔츠입니다. 바이오 워싱 공정을 거쳐 첫 세탁 이후에도 수축이나 뒤틀림을 최소화했으며, 목선을 따라 자연스럽게 눕는 캠프 카라가 시원하고 여유로운 인상을 완성합니다.',
    storyPoints: [
      {
        badge: '01. 원단 디테일',
        title: '프렌치 린넨의 통기성과 천연 자개 단추의 조화',
        description:
          '피부에 닿는 까슬거림을 잡기 위해 고밀도 코튼을 45% 혼방하고, 천연 자개 단추와 싱글 니들 스티치로 고급스러운 완성도를 높였습니다.',
        imageUrl: '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
      },
      {
        badge: '02. 핏 & 착용감',
        title: '단독 착용도, 이너 티셔츠 레이어드도 완벽한 릴렉스 핏',
        description:
          '슬랙스나 린넨 쇼츠 위에 가볍게 꺼내 입기 좋은 기장감과 옆선 트임으로 체형을 깔끔하게 보완합니다.',
        imageUrl: '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
      },
    ],
    sizeMeasurements: [
      { size: '95', shoulder: '46', chest: '54', length: '70', sleeve: '24' },
      { size: '100', shoulder: '48', chest: '56.5', length: '72', sleeve: '25' },
      { size: '105', shoulder: '50', chest: '59', length: '74', sleeve: '26' },
    ],
    specInfo: {
      material: '프렌치 린넨 55%, 코튼 45% (바이오 워싱 가공)',
      elasticity: 1,
      thickness: 1,
      sheerness: 1,
      lining: '없음',
      washingGuide: '찬물 단독 울코스 또는 드라이클리닝 · 젖은 상태로 털어 그늘 건조',
    },
    originNote: '해외 직영 아틀리에 · 워싱 가공으로 수축 최소화',
  },
  {
    id: 'mg-daily-m-02',
    name: '[아우룸 테일러] 서머 쿨 울 블렌드 원턱 슬랙스',
    category: '남성 일반의류',
    originalPrice: 115000,
    price: 69000,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['차콜 그레이', '스톤 베이지', '블랙'],
    imageUrl: '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
    detailImages: [
      '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
      '/src/assets/images/mens_golf_pants_navy_1797354230418.jpg',
      '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
    ],
    illustrationVariant: 'mens-trousers',
    description:
      '얇고 찰랑거리는 트로피컬 울 혼방 원단으로 제작되어 출근룩과 주말 데일리룩 모두에 어울리는 세미 와이드 슬랙스입니다. 원턱 디테일이 다리 라인을 길고 정갈하게 정돈해 줍니다.',
    longDescription:
      '한여름 오피스에서도 쾌적하게 입을 수 있도록 가벼운 트로피컬 평직 울 블렌드 원단으로 테일러링한 원턱 슬랙스입니다. 허벅지에 여유를 주고 밑단으로 매끈하게 떨어지는 스트레이트 테이퍼드 실루엣이 셔츠, 폴로, 티셔츠와 모두 훌륭한 균형을 이룹니다.',
    storyPoints: [
      {
        badge: '01. 핏 & 착용감',
        title: '클래식 원턱과 곧게 떨어지는 크리즈 라인',
        description:
          '앞판 원턱 주름이 앉았다 일어날 때도 골반을 편안하게 감싸주며, 세로 주름 라인이 다리를 한층 길고 곧아 보이게 만듭니다.',
        imageUrl: '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
      },
      {
        badge: '02. 원단 디테일',
        title: '물세탁 가능한 이지케어 트로피컬 울 블렌드',
        description:
          '고급 울 특유의 찰랑이는 드레이프감을 살리면서도 구김이 적고 가정 내 물세탁 관리가 가능한 실용적인 원단입니다.',
        imageUrl: '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
      },
    ],
    sizeMeasurements: [
      { size: 'S', waist: '38.5', hip: '49', length: '100', sleeve: '밑단 19.5' },
      { size: 'M', waist: '41', hip: '51.5', length: '102', sleeve: '밑단 20' },
      { size: 'L', waist: '43.5', hip: '54', length: '103.5', sleeve: '밑단 20.5' },
      { size: 'XL', waist: '46', hip: '56.5', length: '105', sleeve: '밑단 21' },
    ],
    specInfo: {
      material: '폴리에스터 68%, 울 29%, 스판 3% (트로피컬 쿨 울 블렌드)',
      elasticity: 2,
      thickness: 1,
      sheerness: 1,
      lining: '앞판 무릎 반안감 처리',
      washingGuide: '세탁망에 넣어 찬물 울코스 또는 드라이클리닝 권장',
    },
    originNote: '해외 직영 아틀리에 · 물세탁 가능 이지케어',
  },
  {
    id: 'mg-daily-w-01',
    name: '[세올라 아틀리에] 코튼 포플린 퍼프 썸머 원피스',
    category: '여성 일반의류',
    originalPrice: 129000,
    price: 79000,
    sizes: ['S', 'M', 'L'],
    colors: ['크림 화이트', '망고 앰버', '블랙'],
    imageUrl: '/src/assets/images/detail_womens_resort_dress_1797358292656.jpg',
    detailImages: [
      '/src/assets/images/detail_womens_resort_dress_1797358292656.jpg',
      '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
      '/src/assets/images/womens_golf_windbreaker_1797354231830.jpg',
    ],
    illustrationVariant: 'womens-dress',
    description:
      '바삭하고 가벼운 고밀도 코튼 포플린 소재의 A라인 썸머 미디 원피스입니다. 허리 핀턱과 자연스러운 퍼프 소매가 우아한 실루엣을 만들어 휴양지 리조트룩부터 일상 데이트룩까지 완벽합니다.',
    longDescription:
      '피부에 닿는 바스락거리는 촉감이 매력적인 60수 고밀도 코튼 포플린으로 완성한 썸머 미디 원피스입니다. 허리선을 잘록하게 잡아주는 정교한 핀턱 디테일과 풍성하게 떨어지는 스커트 플레어가 체형을 우아하게 감싸며, 양쪽 사이드 포켓과 통기성 좋은 코튼 안감을 더해 비침 걱정 없이 입을 수 있습니다.',
    storyPoints: [
      {
        badge: '01. 핏 & 실루엣',
        title: '잘록한 허리 핀턱과 우아한 A라인 플레어',
        description:
          '과하지 않은 퍼프 소매와 허리 입체 핀턱이 상체는 슬림하게, 하체는 우아한 볼륨감으로 연출해 줍니다.',
        imageUrl: '/src/assets/images/detail_womens_resort_dress_1797358292656.jpg',
      },
      {
        badge: '02. 마감 퀄리티',
        title: '실용적인 사이드 포켓 & 100% 코튼 속치마 안감',
        description:
          '밝은 크림 화이트 컬러에도 비침이 없도록 얇고 시원한 코튼 보일 안감을 꼼꼼히 덧대어 완성했습니다.',
        imageUrl: '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
      },
    ],
    sizeMeasurements: [
      { size: 'S', shoulder: '35', chest: '44', waist: '34', length: '116', sleeve: '28' },
      { size: 'M', shoulder: '36.5', chest: '46.5', waist: '36.5', length: '118', sleeve: '29' },
      { size: 'L', shoulder: '38', chest: '49', waist: '39', length: '120', sleeve: '30' },
    ],
    specInfo: {
      material: '겉감: 코튼 100% (60수 고밀도 포플린) / 안감: 코튼 100%',
      elasticity: 1,
      thickness: 1,
      sheerness: 1,
      lining: '스커트 코튼 보일 안감 있음',
      washingGuide: '찬물 중성세제 단독 세탁 후 옷걸이에 걸어 자연 건조',
    },
    originNote: '해외 직구 아틀리에 직배송 · 사이드 포켓 & 코튼 안감',
  },
  {
    id: 'mg-daily-w-02',
    name: '[망고 데일리] 린넨 블렌드 크롭 자켓 & 와이드 팬츠 세트',
    category: '여성 일반의류',
    originalPrice: 189000,
    price: 118000,
    sizes: ['S', 'M', 'L'],
    colors: ['오트밀 베이지', '모카 브라운'],
    imageUrl: '/src/assets/images/detail_womens_resort_dress_1797358292656.jpg',
    detailImages: [
      '/src/assets/images/detail_womens_resort_dress_1797358292656.jpg',
      '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
      '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
    ],
    illustrationVariant: 'womens-linen-set',
    description:
      '단독으로도, 셋업으로도 활용도가 높은 린넨 혼방 반팔 크롭 자켓과 하이웨이스트 와이드 팬츠 투피스입니다. 통기성이 뛰어나 한여름 오피스룩과 클럽하우스 애프터 라운딩룩으로 인기가 높습니다.',
    longDescription:
      '한 벌만 갖춰도 스타일링 고민을 덜어주는 여름용 린넨 블렌드 셋업입니다. 군더더기 없는 테일러드 라펠 크롭 자켓과 다리가 길어 보이는 하이웨이스트 투턱 와이드 팬츠 구성으로, 출근룩은 물론 리조트·애프터 라운딩 복장으로도 손색이 없습니다.',
    storyPoints: [
      {
        badge: '01. 원단 디테일',
        title: '탄탄하고 시원한 린넨·레이온 블렌드 조직',
        description:
          '순수 린넨의 단점인 심한 구김을 레이온과 코튼 혼방으로 보완해 하루 종일 단정한 수트 핏을 유지합니다.',
        imageUrl: '/src/assets/images/detail_linen_weave_buttons_1797358293040.jpg',
      },
      {
        badge: '02. 핏 & 활용도',
        title: '세퍼레이트 매치까지 가능한 투피스 세트 구성',
        description:
          '자켓은 원피스나 데님 위에 가볍게 걸쳐 아우터로, 와이드 팬츠는 슬리브리스나 티셔츠와 매치해 데일리로 활용할 수 있습니다.',
        imageUrl: '/src/assets/images/detail_womens_resort_dress_1797358292656.jpg',
      },
    ],
    sizeMeasurements: [
      { size: 'S', shoulder: '39', chest: '47', waist: '33.5', length: '자켓 46 / 팬츠 101' },
      { size: 'M', shoulder: '40.5', chest: '49.5', waist: '36', length: '자켓 47.5 / 팬츠 102.5' },
      { size: 'L', shoulder: '42', chest: '52', waist: '38.5', length: '자켓 49 / 팬츠 104' },
    ],
    specInfo: {
      material: '린넨 45%, 레이온 35%, 코튼 20%',
      elasticity: 1,
      thickness: 2,
      sheerness: 1,
      lining: '자켓 앞판 심지·바이어스 깔끔 마감',
      washingGuide: '형태 유지를 위해 드라이클리닝 권장',
    },
    originNote: '해외 직구 직배송 · 자켓+팬츠 2PCS 구성',
  },
  {
    id: 'mg-acc-01',
    name: '[아우룸 골프] 프리미엄 천연양피 골프 장갑 2종 세트',
    category: '잡화 악세서리',
    originalPrice: 58000,
    price: 38000,
    sizes: ['21(S)', '23(M)', '25(L)', '27(XL)'],
    colors: ['스노우 화이트', '제트 블랙'],
    imageUrl: '/src/assets/images/mens_golf_polo_ice_1797354231014.jpg',
    detailImages: [
      '/src/assets/images/mens_golf_polo_ice_1797354231014.jpg',
      '/src/assets/images/detail_polo_fabric_macro_1797358290575.jpg',
    ],
    illustrationVariant: 'mens-polo',
    description: '최상급 양피 가죽을 적용해 뛰어난 밀착감과 그립 안정감을 제공하는 해외 직구 프리미엄 골프 장갑 세트입니다.',
    longDescription: '필드 위 스윙의 완성도를 높여주는 최고급 천연 양피 골프 장갑입니다. 손바닥 면의 펀칭 가공으로 땀 배출이 원활하며, 미끄러짐 없는 단단한 그립감을 선사합니다.',
    sizeMeasurements: [
      { size: '21(S)', length: '손바닥둘레 21cm' },
      { size: '23(M)', length: '손바닥둘레 23cm' },
      { size: '25(L)', length: '손바닥둘레 25cm' },
      { size: '27(XL)', length: '손바닥둘레 27cm' },
    ],
    specInfo: {
      material: '천연 양피 가죽 100%',
      elasticity: 2,
      thickness: 1,
      sheerness: 1,
      lining: '없음',
      washingGuide: '그늘진 곳에서 자연 건조 (세탁기 금지)',
    },
    originNote: '해외 직구 물류센터 직발송 · 정품 검수 완료',
  },
  {
    id: 'mg-acc-02',
    name: '[망고 퍼포먼스] 이탈리안 가죽 리버시블 골프 벨트',
    category: '잡화 악세서리',
    originalPrice: 89000,
    price: 59000,
    sizes: ['FREE (조절형 최대 42인치)'],
    colors: ['블랙/다크브라운 리버시블', '화이트/블랙 리버시블'],
    imageUrl: '/src/assets/images/mens_golf_pants_navy_1797354230418.jpg',
    detailImages: [
      '/src/assets/images/mens_golf_pants_navy_1797354230418.jpg',
      '/src/assets/images/detail_tailored_trouser_fit_1797358291701.jpg',
    ],
    illustrationVariant: 'mens-trousers',
    description: '양면으로 활용 가능한 리버시블 디자인과 고급 사각 버클이 어우러져 필드와 일상에서 모두 돋보이는 가죽 벨트입니다.',
    longDescription: '이탈리아산 소가죽 표면에 스크래치 방지 가공을 더해 내구성이 뛰어나며, 버클 회전식 리버시블 기능으로 하나의 벨트로 두 가지 스타일을 연출할 수 있습니다.',
    sizeMeasurements: [
      { size: 'FREE', length: '벨트 총장 125cm (조절 가능)' },
    ],
    specInfo: {
      material: '천연 소가죽, 메탈 버클',
      elasticity: 1,
      thickness: 2,
      sheerness: 1,
      lining: '해당없음',
      washingGuide: '가죽 클리너 사용 권장',
    },
    originNote: '해외 직구 물류센터 직발송',
  },
  {
    id: 'mg-acc-03',
    name: '[아우룸 리조트] UV 차단 쿨링 페이스 마스크 & 넥가드 스카프',
    category: '잡화 악세서리',
    originalPrice: 32000,
    price: 19800,
    sizes: ['FREE'],
    colors: ['스노우 화이트', '실버 그레이', '네이비'],
    imageUrl: '/src/assets/images/womens_golf_windbreaker_1797354231830.jpg',
    detailImages: [
      '/src/assets/images/womens_golf_windbreaker_1797354231830.jpg',
      '/src/assets/images/detail_windbreaker_zipper_1797358292238.jpg',
    ],
    illustrationVariant: 'womens-setup',
    description: '자외선을 완벽히 차단하고 숨쉬기 편한 에어메쉬 홀을 적용한 라운딩 필수 넥가드 스카프입니다.',
    longDescription: '강한 햇볕으로부터 목과 얼굴 피부를 안전하게 보호하는 쿨링 넥가드입니다. 입과 코 부위에 통기성 에어메쉬가 있어 라운딩 중에도 숨쉬기가 답답하지 않습니다.',
    sizeMeasurements: [
      { size: 'FREE', length: '총길이 55cm' },
    ],
    specInfo: {
      material: '아이스 쿨링 폴리 스판',
      elasticity: 3,
      thickness: 1,
      sheerness: 1,
      lining: '없음',
      washingGuide: '중성세제 손세탁 권장',
    },
    originNote: '해외 직구 물류센터 직발송',
  },
  {
    id: 'mg-acc-04',
    name: '[망고 골프] 마그네틱 볼마커 골프 파우치 & 벨트 백',
    category: '잡화 악세서리',
    originalPrice: 45000,
    price: 29000,
    sizes: ['FREE'],
    colors: ['제트 블랙', '아이보리', '네이비'],
    imageUrl: '/src/assets/images/womens_golf_setup_mango_1797354231556.jpg',
    detailImages: [
      '/src/assets/images/womens_golf_setup_mango_1797354231556.jpg',
      '/src/assets/images/detail_womens_pleats_stitch_1797358291917.jpg',
    ],
    illustrationVariant: 'womens-dress',
    description: '골프공, 티, 볼마커를 깔끔하게 수납하고 벨트에 간편하게 착용할 수 있는 프리미엄 멀티 파우치입니다.',
    longDescription: '필드 위에서 자주 쓰는 소품들을 스마트하게 수납할 수 있는 다용도 골프 파우치입니다. 마그네틱 자석 버튼으로 열고 닫기 편리하며 견고한 고리와 벨트 고정 고리가 모두 포함되어 있습니다.',
    sizeMeasurements: [
      { size: 'FREE', length: '가로 14cm | 세로 10cm | 폭 5cm' },
    ],
    specInfo: {
      material: '고밀도 방수 폴리 에스테르',
      elasticity: 1,
      thickness: 2,
      sheerness: 1,
      lining: '생활방수 안감',
      washingGuide: '물티슈 또는 젖은 타올로 가벼운 오염 제거',
    },
    originNote: '해외 직구 물류센터 직발송',
  },
];
