import type {
  ColorSwatch,
  DailyForecast,
  GarmentSlot,
  OccasionType,
  OutfitRecommendation,
  TemperatureTierGuide,
  ThermalSensitivity,
  TimeOfDayAdvice,
} from '../types/weather';
import { describeWeatherCode } from '../services/weatherApi';

const EDITORIAL_IMAGES = {
  winter: '/src/assets/images/outfit_winter_heavy_1796109208821.jpg',
  autumn: '/src/assets/images/outfit_autumn_layering_1796109209219.jpg',
  spring: '/src/assets/images/outfit_spring_breeze_1796109209167.jpg',
  summer: '/src/assets/images/outfit_summer_linen_1796109209766.jpg',
};

export const TEMPERATURE_TIER_GUIDE: TemperatureTierGuide[] = [
  {
    rangeLabel: '28°C 이상',
    minTemp: 28,
    maxTemp: 99,
    title: '한여름 통풍 룩',
    items: '민소매, 반팔 티셔츠, 린넨 반팔 셔츠, 반바지, 린넨 팬츠',
    fabricTip: '린넨·시어서커·기능성 쿨링 소재로 땀 배출 극대화',
  },
  {
    rangeLabel: '23°C – 27°C',
    minTemp: 23,
    maxTemp: 27,
    title: '초여름 라이트 웨어',
    items: '반팔 티셔츠, 얇은 7부 셔츠, 면바지, 얇은 슬랙스',
    fabricTip: '실내 냉방 대비 가벼운 셔츠나 얇은 가디건 휴대 권장',
  },
  {
    rangeLabel: '20°C – 22°C',
    minTemp: 20,
    maxTemp: 22,
    title: '쾌적한 봄·초가을 룩',
    items: '긴팔 티셔츠, 옥스포드 셔츠, 얇은 가디건, 면바지·데님',
    fabricTip: '고밀도 코튼 단품 위주, 소매를 걷어 체온 조절 가능',
  },
  {
    rangeLabel: '17°C – 19°C',
    minTemp: 17,
    maxTemp: 19,
    title: '가벼운 아우터 룩',
    items: '얇은 니트, 맨투맨, 셔츠+가디건, 윈드브레이커, 청바지',
    fabricTip: '아침저녁 바람을 막아주는 경량 재킷이나 가디건 필수',
  },
  {
    rangeLabel: '12°C – 16°C',
    minTemp: 12,
    maxTemp: 16,
    title: '간절기 클래식 룩',
    items: '블레이저, 데님 재킷, 가디건, 얇은 트렌치, 니트, 슬랙스',
    fabricTip: '셔츠와 얇은 니트 레이어링 후 미드웨이트 재킷 매치',
  },
  {
    rangeLabel: '9°C – 11°C',
    minTemp: 9,
    maxTemp: 11,
    title: '늦가을·초봄 아우터 룩',
    items: '트렌치코트, 야상, 두꺼운 니트, 경량 패딩, 기모 없는 팬츠',
    fabricTip: '방풍 안감이 있는 코트나 미들 레이어 경량 베스트 활용',
  },
  {
    rangeLabel: '5°C – 8°C',
    minTemp: 5,
    maxTemp: 8,
    title: '초겨울 보온 코트 룩',
    items: '울 코트, 가죽·무스탕 재킷, 히트텍 이너, 두꺼운 니트, 울 팬츠',
    fabricTip: '발열 내의와 울 혼방 아우터로 체온 손실 차단',
  },
  {
    rangeLabel: '4°C 이하',
    minTemp: -50,
    maxTemp: 4,
    title: '한겨울 헤비 방한 룩',
    items: '롱·숏 다운 패딩, 헤비 울 코트, 캐시미어 니트, 기모 팬츠, 머플러',
    fabricTip: '목·손목·발목 보온(머플러, 장갑, 두꺼운 양말)이 체감온도 3°C 상승',
  },
];

interface OutfitBlueprint {
  styleTheme: string;
  outer: Omit<GarmentSlot, 'category' | 'reason'> & { reason?: string };
  top: Omit<GarmentSlot, 'category' | 'reason'> & { reason?: string };
  bottom: Omit<GarmentSlot, 'category' | 'reason'> & { reason?: string };
  shoes: Omit<GarmentSlot, 'category' | 'reason'> & { reason?: string };
  essential: Omit<GarmentSlot, 'category' | 'reason'> & { reason?: string };
  palette: ColorSwatch[];
}

function getSensitivityOffset(sensitivity: ThermalSensitivity): number {
  if (sensitivity === 'cold') return -2.5;
  if (sensitivity === 'warm') return 2.5;
  return 0;
}

function getTierIndex(temp: number): number {
  const idx = TEMPERATURE_TIER_GUIDE.findIndex((t) => temp >= t.minTemp && temp <= t.maxTemp);
  return idx === -1 ? (temp > 28 ? 0 : 7) : idx;
}

function getDateSeed(dateStr: string): number {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  // Consecutive days increment seed by 1 so adjacent days rotate cleanly
  const epochDays = Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
  return Math.abs(epochDays);
}

/**
 * Returns 4 distinct curated outfits for any temperature tier & occasion,
 * spanning diverse styles (모던 미니멀, 프레피·클래식, 아메카지·워크웨어, 어반 아웃도어/캐주얼).
 */
function getBlueprintsForBand(temp: number, occasion: OccasionType): OutfitBlueprint[] {
  // Band 1: <= 4°C (한겨울)
  if (temp <= 4) {
    if (occasion === 'office') {
      return [
        {
          styleTheme: '클래식 테일러드',
          outer: { title: '더블 브레스티드 맥시 울 코트 + 경량 다운 베스트', detail: '수트나 니트 위에 걸치기 좋은 넉넉한 암홀과 롱 기장', material: '이탈리안 버진 울 · 구스다운 이너', visual: 'coat' },
          top: { title: '하이게이지 메리노 터틀넥 니트', detail: '목선을 감싸 재킷·코트 안쪽 찬 바람 유입 차단', material: '엑스트라 파인 메리노 울 100%', visual: 'knit' },
          bottom: { title: '플란넬 투턱 와이드 울 슬랙스', detail: '기모감 있는 도톰한 조직으로 정전기 방지 이너와 매치', material: '울 플란넬 · 큐프로 안감', visual: 'trousers' },
          shoes: { title: '굿이어 웰트 첼시 부츠', detail: '발목을 탄탄히 잡아주며 포멀한 실루엣 유지', material: '박스 카프 레더 · 러버 아웃솔', visual: 'boots' },
          essential: { title: '헤링본 캐시미어 머플러 & 가죽 장갑', detail: '코트 라펠 안으로 단정히 넣어 보온성과 격식 확보', material: '캐시미어 100% · 양가죽', visual: 'scarf' },
          palette: [
            { name: '차콜 그레이', hex: '#334155' },
            { name: '크림 아이보리', hex: '#F1EFEA' },
            { name: '블랙 레더', hex: '#0F172A' },
            { name: '버건디 포인트', hex: '#6B2130' },
          ],
        },
        {
          styleTheme: '어반 다운 오피스',
          outer: { title: '심리스 롱 구스다운 코트', detail: '겉으로 퀼팅 스티치가 보이지 않아 출근복과 자연스럽게 조화', material: '매트 발수 폴리 · 구스다운 80:20', visual: 'puffer' },
          top: { title: '옥스포드 드레스 셔츠 + 캐시미어 V넥 조끼', detail: '실내 난방이 강할 때 외투를 벗고 단정히 업무 가능', material: '피마 코튼 · 캐시미어 블렌드', visual: 'vest' },
          bottom: { title: '테이퍼드 브러시드 트윌 팬츠', detail: '신축성과 보온을 겸비한 기모 가공 면 혼방 슬랙스', material: '브러시드 코튼 트윌', visual: 'trousers' },
          shoes: { title: '커맨드 솔 플레인토 더비 슈즈', detail: '두꺼운 밑창으로 차가운 바닥 냉기 차단', material: '오일드 카프 레더', visual: 'loafers' },
          essential: { title: '나일론 브리프케이스 & 스마트폰 터치 장갑', detail: '겨울철 출퇴근 이동 시 양손 보온과 수납 겸비', material: '코듀라 나일론 · 울 안감', visual: 'gloves' },
          palette: [
            { name: '미드나잇 네이비', hex: '#1E293B' },
            { name: '라이트 블루', hex: '#BFDBFE' },
            { name: '슬레이트 그레이', hex: '#64748B' },
            { name: '다크 브라운', hex: '#4A3728' },
          ],
        },
        {
          styleTheme: '모던 미니멀',
          outer: { title: '히든 버튼 발마칸 오버코트 + 패딩 라이너', detail: '래글런 숄더로 두꺼운 니트를 껴입어도 어깨가 편안함', material: '헤비 멜톤 울 90%', visual: 'coat' },
          top: { title: '하프집업 립 니트 풀오버', detail: '지퍼 개폐로 실내외 온도 변화에 즉각 대응', material: '램스울 · 나일론 혼방', visual: 'knit' },
          bottom: { title: '다크 그레이 캐시미어 블렌드 슬랙스', detail: '깔끔하게 떨어지는 스트레이트 핏', material: '울 캐시미어 트윌', visual: 'trousers' },
          shoes: { title: '스퀘어토 레더 부츠', detail: '모던한 실루엣의 미드 앵클 부츠', material: '풀그레인 송아지가죽', visual: 'boots' },
          essential: { title: '리브드 울 비니 또는 미니멀 넥워머', detail: '야외 도보 출퇴근 시 귀와 목 집중 보온', material: '메리노 울', visual: 'scarf' },
          palette: [
            { name: '딥 블랙', hex: '#18181B' },
            { name: '스톤 그레이', hex: '#94A3B8' },
            { name: '오트밀', hex: '#E5DFD3' },
            { name: '에스프레소', hex: '#3F2E26' },
          ],
        },
        {
          styleTheme: '컨템포러리 테크',
          outer: { title: '고어텍스 3L 다운 파카', detail: '눈·비와 칼바람을 완벽히 차단하는 미니멀 테크 아우터', material: '고어텍스 인피니엄 · RDS 다운', visual: 'puffer' },
          top: { title: '보아 플리스 하프넥 이너 + 히트텍', detail: '가볍지만 체온 유지력이 뛰어난 고보온 미들웨어', material: '써멀 플리스', visual: 'hoodie' },
          bottom: { title: '방풍 본딩 스트레치 슬랙스', detail: '겉은 단정한 슬랙스지만 안감은 방풍 기모 처리', material: '테크니컬 T/R 스판', visual: 'trousers' },
          shoes: { title: '모노크롬 방수 레더 스니커즈', detail: '오피스 캐주얼에 어울리는 올블랙 방수 슈즈', material: '코팅 레더 · 비브람 솔', visual: 'sneakers' },
          essential: { title: '단열 텀블러 수납 가능한 슬림 백팩', detail: '두꺼운 아우터 위에도 흘러내리지 않는 스트랩', material: '발리스틱 나일론', visual: 'bag' },
          palette: [
            { name: '그래파이트', hex: '#27272A' },
            { name: '스노우 화이트', hex: '#F8FAFC' },
            { name: '올리브 틴트', hex: '#4D5B47' },
            { name: '실버 그레이', hex: '#CBD5E1' },
          ],
        },
      ];
    }

    return [
      {
        styleTheme: '어반 숏패딩 룩',
        outer: { title: '볼륨 숏 구스다운 푸퍼', detail: '하이넥 칼라로 목까지 따뜻하게 감싸주는 활동적인 아우터', material: '립스톱 나일론 · 구스다운', visual: 'puffer' },
        top: { title: '헤비 기모 후드 스웨트셔츠', detail: '후드를 겹쳐 입어 보온성과 캐주얼한 볼륨감 동시 확보', material: '코튼 85% · 브러시드 플리스', visual: 'hoodie' },
        bottom: { title: '기모 안감 와이드 카고 팬츠', detail: '하체 바람 유입을 줄이는 밑단 스트링 조절형', material: '코튼 나일론 혼방', visual: 'trousers' },
        shoes: { title: '트레일 쿠셔닝 스니커즈', detail: '빙판길·젖은 노면에도 미끄러짐 적은 깊은 아웃솔', material: '스웨이드 · 러버 트레드', visual: 'sneakers' },
        essential: { title: '울 니트 비니 & 플리스 장갑', detail: '머리와 손끝 열 손실을 줄여주는 방한 액세서리', material: '램스울 · 폴라플리스', visual: 'gloves' },
        palette: [
          { name: '매트 블랙', hex: '#18181B' },
          { name: '헤더 그레이', hex: '#94A3B8' },
          { name: '카키 올리브', hex: '#4B553A' },
          { name: '크림', hex: '#F3F1EC' },
        ],
      },
      {
        styleTheme: '클래식 더플 & 니트',
        outer: { title: '헤비 멜톤 더플 코트 (떡볶이 코트)', detail: '후드 디테일과 토글 버튼으로 클래식한 겨울 분위기 연출', material: '이중직 멜톤 울', visual: 'coat' },
        top: { title: '피셔맨 케이블 크루넥 니트', detail: '도톰한 꽈배기 편직이 공기층을 머금어 높은 보온성 발휘', material: '울 100% 브리티시 얀', visual: 'knit' },
        bottom: { title: '8웨일 코듀로이 스트레이트 팬츠', detail: '골이 굵은 골덴 원단으로 시각적·체감적 따뜻함 극대화', material: '헤비 코튼 코듀로이', visual: 'denim' },
        shoes: { title: '스웨이드 왈라비 또는 데저트 부츠', detail: '두꺼운 울 양말과 조화로운 라운드 토 실루엣', material: '오일드 스웨이드 · 크레이프 솔', visual: 'boots' },
        essential: { title: '타탄체크 울 머플러', detail: '어두운 겨울 아우터에 경쾌한 포인트 컬러 부여', material: '브러시드 램스울', visual: 'scarf' },
        palette: [
          { name: '카멜 브라운', hex: '#9C734B' },
          { name: '오프 화이트', hex: '#F5F2EB' },
          { name: '포레스트 그린', hex: '#2D4A3E' },
          { name: '딥 네이비', hex: '#1E293B' },
        ],
      },
      {
        styleTheme: '시어링 · 무스탕 무드',
        outer: { title: '리버서블 시어링 무스탕 재킷', detail: '내부 전체가 퍼/플리스로 마감되어 영하권에도 거뜬함', material: '에코 시어링 · 스웨이드', visual: 'jacket' },
        top: { title: '와플 조직 헨리넥 + 발열 내의', detail: '답답하지 않으면서도 넥 라인에 포인트를 주는 레이어드', material: '헤비 와플 코튼', visual: 'shirt' },
        bottom: { title: '14oz 로우 인디고 셀비지 데님', detail: '바람을 잘 막아주는 묵직한 온스의 생지 데님', material: '헤비 코튼 데님', visual: 'denim' },
        shoes: { title: '러그솔 레더 워커 부츠', detail: '터프한 겨울 아우터와 밸런스가 맞는 묵직한 부츠', material: '풀그레인 레더', visual: 'boots' },
        essential: { title: '가죽 스트랩 크로스백 & 핸드워머', detail: '두툼한 재킷 위에도 메기 편한 조절식 스트랩', material: '베지터블 레더', visual: 'bag' },
        palette: [
          { name: '코코아 브라운', hex: '#5C4033' },
          { name: '로우 인디고', hex: '#1E3A5F' },
          { name: '아이보리 시어링', hex: '#EFECE6' },
          { name: '차콜', hex: '#334155' },
        ],
      },
      {
        styleTheme: '아메카지 아웃도어',
        outer: { title: 'N-3B 롱 다운 필드 파카', detail: '엉덩이 아래까지 덮는 기장과 퍼 트리밍 후드로 완벽 방풍', material: '나일론 헤비 트윌 · 덕다운', visual: 'puffer' },
        top: { title: '기모 플란넬 체크 셔츠 + 스웨트셔츠', detail: '실내 진입 시 셔츠나 맨투맨 단품으로도 스타일 유지', material: '브러시드 코튼 플란넬', visual: 'shirt' },
        bottom: { title: '올리브 퍼티그 울 팬츠', detail: '넉넉한 통으로 내복이나 타이즈 레이어링이 매우 수월', material: '울 혼방 백사틴', visual: 'trousers' },
        shoes: { title: '방수 덤퍼 부츠 또는 레더 트레킹화', detail: '눈·비·추위를 한 번에 방어하는 전천후 슈즈', material: '방수 러버 · 누벅', visual: 'boots' },
        essential: { title: '코듀로이 이어플랩 캡 또는 비니', detail: '찬 바람이 강할 때 이마와 귀를 보호', material: '코듀로이 · 셰르파 안감', visual: 'cap' },
        palette: [
          { name: '밀리터리 올리브', hex: '#4A553B' },
          { name: '머스타드 탄', hex: '#B48246' },
          { name: '헤더 오트밀', hex: '#DCD7CC' },
          { name: '다크 브라운', hex: '#3E2F28' },
        ],
      },
    ];
  }

  // Band 2: 5°C ~ 8°C (초겨울)
  if (temp <= 8) {
    return [
      {
        styleTheme: '모던 울 코트',
        outer: { title: '싱글 브레스티드 캐시미어 울 코트', detail: '무릎 위 미드 기장으로 슬랙스와 데님 모두에 어울림', material: '울 85% · 캐시미어 15%', visual: 'coat' },
        top: { title: '모크넥 파인 니트 + 얇은 흰 티셔츠 레이어드', detail: '넥과 밑단에 화이트 티셔츠가 살짝 보이게 연출', material: '메리노 울 · 코마사 코튼', visual: 'knit' },
        bottom: { title: '다크 그레이 원턱 테이퍼드 슬랙스', detail: '도톰한 겨울용 T/R 원단으로 흐트러짐 없는 라인', material: '헤비 T/R 울 혼방', visual: 'trousers' },
        shoes: { title: '블랙 카프스킨 첼시 부츠', detail: '발목을 감싸 초겨울 바람 차단', material: '천연 소가죽', visual: 'boots' },
        essential: { title: '솔리드 울 머플러', detail: '아침 출근길에만 가볍게 두르고 낮에는 가방에 수납', material: '버진 울 100%', visual: 'scarf' },
        palette: [
          { name: '딥 네이비', hex: '#1E293B' },
          { name: '슬레이트 그레이', hex: '#64748B' },
          { name: '퓨어 화이트', hex: '#F8FAFC' },
          { name: '블랙', hex: '#0F172A' },
        ],
      },
      {
        styleTheme: '바시티 · 프레피 캐주얼',
        outer: { title: '울 멜톤 바시티(스타디움) 재킷', detail: '충전재 누빔 안감으로 패딩 못지않은 초겨울 보온력', material: '멜톤 울 바디 · 레더/폴리 소매', visual: 'jacket' },
        top: { title: '루즈핏 로고·솔리드 크루넥 스웨트셔츠', detail: '이너 티셔츠와 함께 깔끔하게 떨어지는 넥라인', material: '헤비 480g 프렌치 테리', visual: 'hoodie' },
        bottom: { title: '에크루(아이보리) 와이드 데님 팬츠', detail: '어두운 상의와 대비되어 화사한 겨울 스타일 완성', material: '13oz 코튼 데님', visual: 'denim' },
        shoes: { title: '레트로 스웨이드 조거 스니커즈', detail: '가볍고 편안한 착화감의 데일리 슈즈', material: '스웨이드 · 나일론 메쉬', visual: 'sneakers' },
        essential: { title: '울 혼방 볼캡 & 캔버스 숄더백', detail: '캐주얼한 무드를 살리는 겨울 소재 모자와 가방', material: '울 트위드 · 16oz 캔버스', visual: 'cap' },
        palette: [
          { name: '헌터 그린', hex: '#284338' },
          { name: '에크루 아이보리', hex: '#EFECE3' },
          { name: '헤더 그레이', hex: '#CBD5E1' },
          { name: '탄 브라운', hex: '#9A6B42' },
        ],
      },
      {
        styleTheme: '퀼팅 · 브리티시 헤리티지',
        outer: { title: '다이아몬드 퀼팅 패딩 재킷 + 코듀로이 칼라', detail: '가볍고 방풍성이 뛰어나며 격식과 캐주얼의 중간 지점', material: '매트 립스톱 · 신슐레이트 충전재', visual: 'jacket' },
        top: { title: '옥스포드 버튼다운 셔츠 + 램스울 가디건', detail: '실내에서 아우터를 벗었을 때 가장 단정한 레이어드', material: '코튼 옥스포드 · 램스울', visual: 'cardigan' },
        bottom: { title: '네이비·올리브 치노 팬츠', detail: '적당히 탄탄한 면 트윌로 다리 라인이 깔끔함', material: '헤비 코튼 치노', visual: 'trousers' },
        shoes: { title: '다크 브라운 페니 로퍼 + 두꺼운 골지 양말', detail: '발등이 시리지 않게 울 양말로 보온 보완', material: '오일드 레더', visual: 'loafers' },
        essential: { title: '가죽 트리밍 브리프·토트백', detail: '노트북과 얇은 목도리까지 여유 있게 수납', material: '왁스 캔버스 · 레더', visual: 'bag' },
        palette: [
          { name: '바버 올리브', hex: '#3F4A38' },
          { name: '네이비', hex: '#1E3A5F' },
          { name: '카키 베이지', hex: '#C2B299' },
          { name: '체스트넛', hex: '#6E4730' },
        ],
      },
      {
        styleTheme: '가죽 블루종 · 데이트 룩',
        outer: { title: '패딩 안감 레더 블루종 재킷', detail: '방풍력이 완벽한 가죽 겉감에 보온 퀼팅이 더해진 실루엣', material: '소프트 램스킨 / 비건 레더', visual: 'jacket' },
        top: { title: '소프트 모헤어·울 라운드 니트', detail: '부드러운 헤어리 질감으로 가죽의 차가운 인상 중화', material: '알파카 · 울 혼방', visual: 'knit' },
        bottom: { title: '블랙·차콜 스트레이트 슬랙스', detail: '심플하지만 비율이 길어 보이는 미니멀 하의', material: '울 블렌드 트윌', visual: 'trousers' },
        shoes: { title: '유광 더비 슈즈 또는 미니멀 앵클 부츠', detail: '데이트나 모임 장소에서 깔끔한 포인트', material: '페이턴트/박스 레더', visual: 'loafers' },
        essential: { title: '슬림 울 스카프', detail: '목 주변 보온과 세련된 드레이프 연출', material: '메리노 울', visual: 'scarf' },
        palette: [
          { name: '다크 브라운', hex: '#3D2B24' },
          { name: '오트밀 베이지', hex: '#DDD6C7' },
          { name: '차콜 블랙', hex: '#1F2937' },
          { name: '실버', hex: '#CBD5E1' },
        ],
      },
    ];
  }

  // Band 3: 9°C ~ 11°C (늦가을·초봄)
  if (temp <= 11) {
    return [
      {
        styleTheme: '클래식 트렌치 레이어드',
        outer: { title: '더블 개버딘 트렌치코트', detail: '허리 벨트와 래글런 소매로 바람을 막아주는 간절기 대표 코트', material: '고밀도 코튼 개버딘', visual: 'trench' },
        top: { title: '스트라이프 니트 풀오버 또는 셔츠+베스트', detail: '코트를 열었을 때 경쾌한 패턴 포인트', material: '코마사 코튼 · 울 블렌드', visual: 'knit' },
        bottom: { title: '로우 인디고 스트레이트 데님', detail: '베이지 트렌치와 가장 안정적인 보색 대비', material: '12.5oz 논워시 데님', visual: 'denim' },
        shoes: { title: '브라운 스웨이드 로퍼', detail: '가을·초봄의 따뜻한 질감을 완성하는 슈즈', material: '카프 스웨이드', visual: 'loafers' },
        essential: { title: '레더 숄더백 또는 얇은 니트 스카프', detail: '일교차가 클 때 목에 살짝 두르기 좋은 크기', material: '스무스 레더', visual: 'bag' },
        palette: [
          { name: '트렌치 베이지', hex: '#C8B9A0' },
          { name: '인디고 블루', hex: '#1E3A5F' },
          { name: '화이트', hex: '#F8FAFC' },
          { name: '스웨이드 브라운', hex: '#6D4C3D' },
        ],
      },
      {
        styleTheme: '경량 패딩 + 셔츠 믹스',
        outer: { title: '미니멀 경량 다운 재킷 (패커블)', detail: '낮에 더우면 작게 접어 가방에 넣을 수 있는 가벼운 아우터', material: '마이크로 립스톱 · 다운', visual: 'puffer' },
        top: { title: '플란넬 체크 셔츠 또는 데님 셔츠', detail: '단품으로도 존재감이 있어 아우터 탈착 시 밋밋하지 않음', material: '브러시드 코튼', visual: 'shirt' },
        bottom: { title: '베이지 와이드 치노 팬츠', detail: '편안한 활동성과 깔끔한 실루엣 동시 만족', material: '코튼 트윌', visual: 'trousers' },
        shoes: { title: '저먼 트레이너 (독일군 스니커즈)', detail: '슬림한 앞코로 어떤 바지에도 정돈된 느낌', material: '화이트 레더 · 그레이 스웨이드', visual: 'sneakers' },
        essential: { title: '나일론 메신저백', detail: '패커블 아우터와 텀블러 수납에 실용적', material: '생활 방수 나일론', visual: 'bag' },
        palette: [
          { name: '스톤 그레이', hex: '#64748B' },
          { name: '네이비 체크', hex: '#2B3A55' },
          { name: '샌드 베이지', hex: '#D6C7B2' },
          { name: '화이트', hex: '#FFFFFF' },
        ],
      },
      {
        styleTheme: '필드 야상 · 워크웨어',
        outer: { title: 'M-65 피쉬테일 파카 / 필드 야상', detail: '넉넉한 포켓과 방풍 스탠드 칼라로 실용적인 간절기 아우터', material: '코튼 나일론 아웃쉘', visual: 'jacket' },
        top: { title: '헤비웨이트 후드 집업 + 긴팔 티셔츠', detail: '레이어링 깊이감을 주는 캐주얼 조합', material: '헤비 코튼 테리', visual: 'hoodie' },
        bottom: { title: '워시드 블랙 스트레이트 데님', detail: '카키 아우터를 눌러주는 차분한 무채색 하의', material: '12oz 워시드 데님', visual: 'denim' },
        shoes: { title: '캔버스 하이탑 스니커즈', detail: '빈티지한 워크웨어 무드와 잘 어울리는 스니커즈', material: '헤비 캔버스 · 벌커나이즈 솔', visual: 'sneakers' },
        essential: { title: '트윌 볼캡 & 에코 토트백', detail: '가벼운 외출과 장시간 도보 이동에 적합', material: '워시드 코튼', visual: 'cap' },
        palette: [
          { name: '올리브 카키', hex: '#55604A' },
          { name: '멜란지 그레이', hex: '#94A3B8' },
          { name: '차콜 블랙', hex: '#27272A' },
          { name: '크림', hex: '#F4F1EA' },
        ],
      },
      {
        styleTheme: '니트 가디건 · 트위드 룩',
        outer: { title: '두툼한 숄칼라 니트 가디건 또는 하프 맥코트', detail: '목선이 따뜻하게 올라와 머플러 없이도 포근함', material: '람스울 · 코튼 트윌', visual: 'cardigan' },
        top: { title: '화이트 옥스포드 셔츠', detail: '칼라와 밑단이 단정히 정돈되는 클래식 이너', material: '코튼 옥스포드', visual: 'shirt' },
        bottom: { title: '브라운·차콜 울 혼방 슬랙스', detail: '가벼운 구김 방지와 부드러운 드레이프', material: '사계절 T/W 울 혼방', visual: 'trousers' },
        shoes: { title: '블랙 윙팁 더비 또는 메리제인/로퍼', detail: '클래식한 무드를 완성하는 가죽 단화', material: '복스 레더', visual: 'loafers' },
        essential: { title: '경량 아세테이트 안경 / 데일리 미니백', detail: '지적인 프레피 인상을 강조하는 소품', material: '아세테이트 · 레더', visual: 'sunglasses' },
        palette: [
          { name: '네이비', hex: '#1E293B' },
          { name: '화이트', hex: '#F8FAFC' },
          { name: '타프 브라운', hex: '#78685A' },
          { name: '버터 옐로우', hex: '#E6D3A3' },
        ],
      },
    ];
  }

  // Band 4: 12°C ~ 16°C (간절기)
  if (temp <= 16) {
    return [
      {
        styleTheme: '테일러드 블레이저 룩',
        outer: { title: '릴랙스 싱글 울 블레이저', detail: '오피스부터 주말 모임까지 두루 활용되는 스마트 재킷', material: '소모사 울 · 린넨 혼방', visual: 'coat' },
        top: { title: '크루넥 파인 니트 또는 얇은 티셔츠', detail: '셔츠보다 부드럽고 현대적인 이너 매치', material: '수피마 코튼 · 실크울', visual: 'tee' },
        bottom: { title: '중청 스트레이트 데님 또는 슬랙스', detail: '블레이저의 포멀함을 적당히 풀어주는 데님 믹스', material: '워시드 데님', visual: 'denim' },
        shoes: { title: '화이트 미니멀 레더 스니커즈', detail: '발걸음이 가벼운 깔끔한 비즈니스 캐주얼 슈즈', material: '나파 레더', visual: 'sneakers' },
        essential: { title: '미니멀 레더 크로스백', detail: '자켓 핏을 망가뜨리지 않는 얇은 스트랩', material: '사피아노/플레인 레더', visual: 'bag' },
        palette: [
          { name: '네이비 블레이저', hex: '#1E3A5F' },
          { name: '크리스프 화이트', hex: '#FFFFFF' },
          { name: '미디엄 블루', hex: '#5B7C99' },
          { name: '라이트 그레이', hex: '#CBD5E1' },
        ],
      },
      {
        styleTheme: '데님 트러커 · 아메카지',
        outer: { title: '12oz 인디고 트러커 데님 재킷', detail: '간절기 낮 바람을 적당히 막아주는 클래식 워크 아우터', material: '코튼 데님 100%', visual: 'jacket' },
        top: { title: '화이트 헨리넥 또는 브레톤 스트라이프 티', detail: '소매를 살짝 걷어 입기 좋은 간절기 긴팔 상의', material: '헤비 슬럽 코튼', visual: 'shirt' },
        bottom: { title: '카키 베이지 원턱 치노 팬츠', detail: '청재킷과 대비되는 대표적인 청-베이지 조합', material: '코튼 트윌', visual: 'trousers' },
        shoes: { title: '탄 스웨이드 처카 부츠 또는 로퍼', detail: '캐주얼하면서도 성숙한 마무리', material: '스웨이드', visual: 'loafers' },
        essential: { title: '헤비 캔버스 툴 토트백', detail: '겉옷을 벗었을 때 가방에 넣기 편한 넉넉한 사이즈', material: '18oz 캔버스', visual: 'bag' },
        palette: [
          { name: '데님 블루', hex: '#2B4C7E' },
          { name: '카키', hex: '#B8A88A' },
          { name: '오프 화이트', hex: '#F5F4EF' },
          { name: '러셋 브라운', hex: '#7C4D30' },
        ],
      },
      {
        styleTheme: '스웨이드 · 해링턴 블루종',
        outer: { title: '스웨이드 해링턴 블루종 재킷', detail: '허리선까지 오는 크롭한 기장으로 다리가 길어 보이는 비율', material: '페이크 스웨이드 · 코튼 개버딘', visual: 'jacket' },
        top: { title: '스카이 블루 옥스포드 셔츠', detail: '재킷 지퍼를 반만 열었을 때 산뜻한 칼라 포인트', material: '코튼 옥스포드', visual: 'shirt' },
        bottom: { title: '다크 네이비 와이드 슬랙스', detail: '브라운·베이지 블루종과 고급스럽게 어울리는 하의', material: 'T/R 트윌', visual: 'trousers' },
        shoes: { title: '페니 로퍼 또는 덱 슈즈', detail: '발목이 살짝 드러나는 깔끔한 기장과 매치', material: '풀그레인 레더', visual: 'loafers' },
        essential: { title: '톨토이즈(호피) 뿔테 선글라스', detail: '따사로운 봄·가을 햇살 대비', material: '아세테이트', visual: 'sunglasses' },
        palette: [
          { name: '모카 브라운', hex: '#7A6251' },
          { name: '스카이 블루', hex: '#93C5FD' },
          { name: '네이비', hex: '#1E293B' },
          { name: '크림', hex: '#F3F1EA' },
        ],
      },
      {
        styleTheme: '고프코어 바람막이 룩',
        outer: { title: '투웨이 지퍼 윈드브레이커 아노락', detail: '변덕스러운 봄·가을 바람과 가벼운 이슬비까지 대비', material: '고밀도 나일론 타슬란', visual: 'jacket' },
        top: { title: '에어리 코튼 롱슬리브 티셔츠', detail: '땀이 나도 빠르게 마르는 가벼운 긴팔 이너', material: '코튼 폴리 블렌드', visual: 'tee' },
        bottom: { title: '나일론 파라슈트 / 조거 팬츠', detail: '무릎 턱 디테일로 활동성을 극대화한 와이드 팬츠', material: '경량 나일론 스판', visual: 'trousers' },
        shoes: { title: '고어텍스 트레일 러닝화', detail: '장시간 산책이나 야외 페스티벌에도 발이 편안함', material: '메쉬 · 고무 아웃솔', visual: 'sneakers' },
        essential: { title: '경량 나일론 볼캡 & 슬링백', detail: '손을 자유롭게 비워주는 활동적인 소품 구성', material: '발수 나일론', visual: 'cap' },
        palette: [
          { name: '슬레이트 블루', hex: '#475569' },
          { name: '실버 그레이', hex: '#CBD5E1' },
          { name: '블랙', hex: '#0F172A' },
          { name: '코발트 포인트', hex: '#2563EB' },
        ],
      },
    ];
  }

  // Band 5: 17°C ~ 19°C (가벼운 아우터)
  if (temp <= 19) {
    return [
      {
        styleTheme: '가디건 프렌치 캐주얼',
        outer: { title: '파인 메리노 V넥 가디건', detail: '낮에는 어깨에 걸치고 아침저녁에는 걸쳐 입는 만능 아이템', material: '메리노 울 100%', visual: 'cardigan' },
        top: { title: '마린 스트라이프 보트넥 티셔츠', detail: '화이트 바탕에 네이비·블루 스트라이프로 산뜻한 인상', material: '프렌치 헤비 코튼', visual: 'tee' },
        bottom: { title: '릴랙스 베이지 치노 팬츠', detail: '통기성과 실루엣을 동시에 잡은 면바지', material: '코튼 100% 트윌', visual: 'trousers' },
        shoes: { title: '화이트 캔버스 로우탑 스니커즈', detail: '가벼운 발걸음을 완성하는 기본 스니커즈', material: '오가닉 캔버스', visual: 'sneakers' },
        essential: { title: '에크루 캔버스 토트백', detail: '가디건을 벗어 넣기 좋은 데일리 백', material: '헤비 코튼 캔버스', visual: 'bag' },
        palette: [
          { name: '올리브·네이비', hex: '#3B4D3B' },
          { name: '스트라이프 블루', hex: '#2563EB' },
          { name: '치노 베이지', hex: '#C7B89E' },
          { name: '화이트', hex: '#FFFFFF' },
        ],
      },
      {
        styleTheme: '오버셔츠 · 워크 레이어링',
        outer: { title: '올리브 코튼 유틸리티 오버셔츠', detail: '셔츠처럼 가볍지만 아우터 역할을 톡톡히 하는 아웃포켓 재킷', material: '코튼 립스톱 · 트윌', visual: 'shirt' },
        top: { title: '헤비 코튼 크루넥 반팔 또는 7부 티셔츠', detail: '낮 기온이 20°C를 넘길 때 단품으로 입어도 안정적', material: '수피마 코튼', visual: 'tee' },
        bottom: { title: '라이트 블루 워시드 스트레이트 데님', detail: '가벼운 계절감에 어울리는 연청·중청 데님', material: '11oz 코튼 데님', visual: 'denim' },
        shoes: { title: '미니멀 화이트 레더 스니커즈', detail: '전체 룩을 깨끗하게 정돈해 주는 신발', material: '소가죽', visual: 'sneakers' },
        essential: { title: '편광 선글라스', detail: '맑은 날 야외 활동 시 자외선 눈부심 차단', material: '아세테이트', visual: 'sunglasses' },
        palette: [
          { name: '세이지 올리브', hex: '#5D6B52' },
          { name: '화이트', hex: '#F8FAFC' },
          { name: '라이트 인디고', hex: '#7DA2C8' },
          { name: '샌드', hex: '#D4C8B4' },
        ],
      },
      {
        styleTheme: '니트 · 맨투맨 단품 룩',
        outer: { title: '휴대용 초경량 나일론 윈드 쉘', detail: '일교차가 크거나 비 예보가 있을 때만 꺼내 입는 초경량 겉옷', material: '초경량 나일론', visual: 'jacket' },
        top: { title: '와플·코튼 크루넥 니트 또는 맨투맨', detail: '단품 하나만으로도 충분한 존재감과 적당한 통기성', material: '코튼 100% 7게이지 니트', visual: 'knit' },
        bottom: { title: '라이트 그레이 와이드 슬랙스', detail: '상의 컬러를 돋보이게 하는 시원한 톤의 슬랙스', material: 'T/R 사계절 슬랙스', visual: 'trousers' },
        shoes: { title: '스웨이드 페니 로퍼 또는 클로그', detail: '편안함과 스타일을 동시에 챙기는 데일리 단화', material: '스웨이드 레더', visual: 'loafers' },
        essential: { title: '미니멀 레더 크로스백', detail: '아우터를 생략한 만큼 가벼운 외출 소지품만 수납', material: '카프 레더', visual: 'bag' },
        palette: [
          { name: '소프트 블루', hex: '#60A5FA' },
          { name: '라이트 그레이', hex: '#CBD5E1' },
          { name: '차콜', hex: '#334155' },
          { name: '브라운', hex: '#7C5841' },
        ],
      },
      {
        styleTheme: '셋업 · 오피스 스마트',
        outer: { title: '언컨스트럭티드 린넨·코튼 재킷', detail: '안감과 어깨 패드를 최소화해 가디건처럼 가벼운 재킷', material: '코튼 시어서커 / 트윌', visual: 'coat' },
        top: { title: '반팔 니트 폴로 또는 포플린 셔츠', detail: '깔끔한 칼라 라인으로 출근·미팅에 최적화', material: '하이게이지 코튼 니트', visual: 'shirt' },
        bottom: { title: '재킷과 톤을 맞춘 테이퍼드 슬랙스', detail: '구김이 적고 통풍이 원활한 핏', material: '울 실크 블렌드', visual: 'trousers' },
        shoes: { title: '블랙·브라운 테슬 로퍼', detail: '페이크 삭스와 매치해 경쾌한 발목 연출', material: '카프 레더', visual: 'loafers' },
        essential: { title: '슬림 레더 토트백', detail: '서류 및 태블릿 수납에 적합', material: '페블 레더', visual: 'bag' },
        palette: [
          { name: '토프 그레이', hex: '#8B857C' },
          { name: '화이트', hex: '#FFFFFF' },
          { name: '네이비', hex: '#1E293B' },
          { name: '블랙', hex: '#0F172A' },
        ],
      },
    ];
  }

  // Band 6: 20°C ~ 22°C (쾌적한 봄·초가을)
  if (temp <= 22) {
    return [
      {
        styleTheme: '크리스프 셔츠 단품 룩',
        outer: { title: '가방에 넣기 좋은 얇은 가디건 (선택)', detail: '밤 늦은 귀가나 실내 냉방 시에만 살짝 걸치기', material: '코튼 니트', visual: 'cardigan' },
        top: { title: '스트라이프 포플린 릴랙스 셔츠', detail: '소매를 팔꿈치 아래로 자연스럽게 롤업해 연출', material: '면 100% 고밀도 포플린', visual: 'shirt' },
        bottom: { title: '크림·아이보리 스트레이트 코튼 팬츠', detail: '셔츠의 청량함을 살려주는 밝은 하의', material: '트윌 코튼', visual: 'trousers' },
        shoes: { title: '브라운 레더 로퍼 또는 덱 슈즈', detail: '셔츠 스타일과 조화로운 단정한 슈즈', material: '오일드 레더', visual: 'loafers' },
        essential: { title: 'UV 차단 선글라스', detail: '야외 카페나 산책 시 눈부심 방지', material: '아세테이트', visual: 'sunglasses' },
        palette: [
          { name: '스카이 스트라이프', hex: '#60A5FA' },
          { name: '크림 아이보리', hex: '#F5F3EE' },
          { name: '탄 브라운', hex: '#9A6B42' },
          { name: '네이비', hex: '#1E3A5F' },
        ],
      },
      {
        styleTheme: '롱슬리브 미니멀 룩',
        outer: { title: '아우터 생략 (또는 얇은 셔츠 아우터 휴대)', detail: '쾌적한 기온으로 긴팔 상의 하나면 충분함', material: '코튼 포플린', visual: 'shirt' },
        top: { title: '모크넥 또는 라운드 헤비 롱슬리브 티셔츠', detail: '비침 없고 실루엣이 잡히는 탄탄한 긴팔 티', material: '20수 코마사 코튼', visual: 'tee' },
        bottom: { title: '중청 루즈핏 데님 팬츠', detail: '자연스러운 워싱으로 경쾌한 일상 룩 완성', material: '11oz 코튼 데님', visual: 'denim' },
        shoes: { title: '레트로 러닝 스니커즈', detail: '통기성 좋은 메쉬·스웨이드 조합', material: '메쉬 · 스웨이드', visual: 'sneakers' },
        essential: { title: '나일론 데일리 백팩 또는 볼캡', detail: '활동적인 이동에 맞춘 가벼운 소품', material: '나일론 · 코튼', visual: 'cap' },
        palette: [
          { name: '화이트', hex: '#FFFFFF' },
          { name: '데님 블루', hex: '#5A7FA8' },
          { name: '실버 그레이', hex: '#94A3B8' },
          { name: '올리브', hex: '#5D6B52' },
        ],
      },
      {
        styleTheme: '니트 폴로 · 스마트 캐주얼',
        outer: { title: '얇은 린넨 셔츠 재킷 (저녁 대비)', detail: '일몰 후 바람이 불 때 얇게 걸치기 좋음', material: '린넨 코튼 혼방', visual: 'shirt' },
        top: { title: '오픈 칼라 긴팔/반팔 니트 폴로', detail: '티셔츠보다 격식 있고 셔츠보다 편안한 니트 카라티', material: '코튼 레이온 쿨니트', visual: 'knit' },
        bottom: { title: '차콜·네이비 원턱 와이드 슬랙스', detail: '흐르는 듯한 드레이프가 시원한 느낌 제공', material: 'T/R 트로피컬 원단', visual: 'trousers' },
        shoes: { title: '블랙 미니멀 레더 스니커즈', detail: '슬랙스 기장과 깔끔히 떨어지는 슈즈', material: '스무스 레더', visual: 'sneakers' },
        essential: { title: '미니멀 크로스백', detail: '가벼운 외출용 소지품 정리', material: '레더 / 나일론', visual: 'bag' },
        palette: [
          { name: '오트밀', hex: '#E6E1D6' },
          { name: '차콜', hex: '#334155' },
          { name: '블랙', hex: '#0F172A' },
          { name: '세이지', hex: '#889B87' },
        ],
      },
      {
        styleTheme: '액티브 트랙 & 스웨트',
        outer: { title: '패커블 초경량 바람막이', detail: '운동이나 자전거 이동 시 맞바람 방지용', material: '경량 나일론', visual: 'jacket' },
        top: { title: '흡습속건 긴팔 기능성 티셔츠', detail: '움직임이 많아도 땀이 식으며 한기가 들지 않도록 보호', material: '기능성 폴리 · 메쉬', visual: 'tee' },
        bottom: { title: '우븐 스트레치 테이퍼드 팬츠', detail: '구김이 적고 신축성이 뛰어난 아웃도어·데일리 팬츠', material: '4방향 스트레치 나일론', visual: 'trousers' },
        shoes: { title: '경량 쿠셔닝 러닝화', detail: '장거리 워킹·야외 액티비티에 최적화', material: '엔지니어드 메쉬', visual: 'sneakers' },
        essential: { title: '통풍 메쉬 볼캡', detail: '야외 활동 시 직사광선 차단', material: '기능성 폴리에스터', visual: 'cap' },
        palette: [
          { name: '미스트 블루', hex: '#64748B' },
          { name: '화이트', hex: '#F8FAFC' },
          { name: '블랙', hex: '#18181B' },
          { name: '코발트', hex: '#2563EB' },
        ],
      },
    ];
  }

  // Band 7: 23°C ~ 27°C (초여름)
  if (temp <= 27) {
    return [
      {
        styleTheme: '린넨 오픈 칼라 룩',
        outer: { title: '실내 냉방 대비 얇은 가디건 (휴대용)', detail: '야외에서는 벗고, 지하철·사무실 냉방 시 착용', material: '초경량 시스루 코튼 니트', visual: 'cardigan' },
        top: { title: '오픈 칼라(캠프) 린넨 반팔 셔츠', detail: '목 주변이 열려 있어 체감온도를 낮춰주는 시원한 셔츠', material: '프렌치 린넨 · 코튼', visual: 'shirt' },
        bottom: { title: '얇은 베이지 썸머 치노 팬츠', detail: '발목을 살짝 드러낸 9부 기장으로 시원함 확보', material: '라이트웨이트 코튼', visual: 'trousers' },
        shoes: { title: '화이트 레더 슬립온 또는 로퍼', detail: '양말이 보이지 않는 페이크삭스 매치', material: '소프트 카프 레더', visual: 'loafers' },
        essential: { title: '선글라스 & 캔버스 백', detail: '초여름 강한 햇살을 막아주는 필수 소품', material: '아세테이트 · 캔버스', visual: 'sunglasses' },
        palette: [
          { name: '올리브·카키', hex: '#6C7A60' },
          { name: '크림 베이지', hex: '#EBE5D9' },
          { name: '화이트', hex: '#FFFFFF' },
          { name: '브라운', hex: '#7C5841' },
        ],
      },
      {
        styleTheme: '피케 폴로 · 썸머 프레피',
        outer: { title: '야외 아우터 불필요', detail: '실내 냉방이 걱정될 경우 얇은 긴팔 셔츠 1장 휴대', material: '고밀도 코튼', visual: 'shirt' },
        top: { title: '코튼 피케(카라) 반팔 티셔츠', detail: '올록볼록한 벌집 조직으로 피부에 달라붙지 않고 통풍 우수', material: '면 100% 피케', visual: 'tee' },
        bottom: { title: '네이비·그레이 썸머 울 슬랙스', detail: '통기성이 좋은 얇은 트로피컬 울 원단', material: '트로피컬 울 혼방', visual: 'trousers' },
        shoes: { title: '브라운 페니 로퍼 또는 덱 슈즈', detail: '단정하면서도 계절감이 느껴지는 신발', material: '언라인드 레더', visual: 'loafers' },
        essential: { title: '가벼운 위빙 벨트 & 토트백', detail: '허리선이 드러나는 여름 착장에 포인트', material: '엘라스틱 위빙 · 코튼', visual: 'bag' },
        palette: [
          { name: '네이비', hex: '#1E3A5F' },
          { name: '라이트 그레이', hex: '#CBD5E1' },
          { name: '화이트', hex: '#F8FAFC' },
          { name: '탄', hex: '#B47B48' },
        ],
      },
      {
        styleTheme: '헤비 코튼 티 · 데님 룩',
        outer: { title: '아우터 생략', detail: '단품 티셔츠의 핏이 살아나는 쾌적한 초여름 날씨', material: '단품 착용', visual: 'tee' },
        top: { title: '드롭숄더 수피마 코튼 반팔 티셔츠', detail: '땀 흡수력이 좋고 목 늘어짐이 적은 탄탄한 반팔 티', material: '16수 싱글 저지 코튼', visual: 'tee' },
        bottom: { title: '아이스 워싱 라이트 데님', detail: '시각적으로 시원해 보이는 연청 컬러의 여유 있는 핏', material: '라이트 10oz 데님', visual: 'denim' },
        shoes: { title: '메쉬 소재 믹스 스니커즈', detail: '발등에 바람이 잘 통하는 경량 스니커즈', material: '통풍 메쉬 · 스웨이드', visual: 'sneakers' },
        essential: { title: '코튼 볼캡', detail: '한낮 자외선으로부터 두피와 얼굴 보호', material: '워시드 코튼', visual: 'cap' },
        palette: [
          { name: '차콜·화이트', hex: '#334155' },
          { name: '아이스 블루', hex: '#93C5FD' },
          { name: '화이트', hex: '#FFFFFF' },
          { name: '실버', hex: '#CBD5E1' },
        ],
      },
      {
        styleTheme: '시어서커 · 여름 셔츠 룩',
        outer: { title: '초경량 시어서커 반팔/7부 셔츠 아우터', detail: '반팔 티 위에 오픈해 입으면 통풍과 체형 보완 동시 해결', material: '코튼 시어서커', visual: 'shirt' },
        top: { title: '라이트웨이트 화이트 크루넥 이너', detail: '시어서커 셔츠 안에 레이어드하는 얇은 반팔', material: '쿨링 코튼 모달', visual: 'tee' },
        bottom: { title: '와이드 린넨 드로우스트링 팬츠', detail: '허리 밴딩과 넉넉한 통으로 바람이 자유롭게 통과', material: '린넨 60% · 코튼 40%', visual: 'trousers' },
        shoes: { title: '레더 뮬 또는 피셔맨 샌들', detail: '맨발이나 얇은 양말과 매치하는 시원한 슈즈', material: '베지터블 레더', visual: 'sandals' },
        essential: { title: '라피아/나일론 버킷햇 또는 선글라스', detail: '휴양지 및 도심 나들이에 어울리는 햇빛 대비 소품', material: '경량 나일론', visual: 'sunglasses' },
        palette: [
          { name: '스카이 블루', hex: '#7DB4E0' },
          { name: '오트밀 린넨', hex: '#E5DEC9' },
          { name: '화이트', hex: '#F8FAFC' },
          { name: '코냑 브라운', hex: '#9C623E' },
        ],
      },
    ];
  }

  // Band 8: >= 28°C (한여름)
  return [
    {
      styleTheme: '프렌치 린넨 리조트',
      outer: { title: '아우터 착용 불필요 (실내용 얇은 셔츠만 휴대)', detail: '야외에서는 통기성 확보가 최우선입니다', material: '프렌치 린넨 100%', visual: 'shirt' },
      top: { title: '스카이 블루 린넨 반팔 셔츠', detail: '열을 반사하는 밝은 컬러와 성긴 린넨 직조로 빠른 건조', material: '유러피안 린넨 100%', visual: 'shirt' },
      bottom: { title: '아이보리 플리츠 코튼 반바지', detail: '무릎 위 적당한 기장과 턱 디테일로 여유로운 핏', material: '고밀도 코튼 트윌', visual: 'shorts' },
      shoes: { title: '탄 레더 미니멀 스트랩 샌들', detail: '발 전체에 바람이 통해 열감이 쌓이지 않음', material: '베지터블 레더', visual: 'sandals' },
      essential: { title: 'UV400 편광 선글라스 & 코튼 볼캡', detail: '강한 여름 자외선으로부터 눈과 피부 보호', material: '아세테이트 · 코튼', visual: 'sunglasses' },
      palette: [
        { name: '스카이 린넨', hex: '#7DB4E0' },
        { name: '트래버틴 아이보리', hex: '#EFECE4' },
        { name: '탄 레더', hex: '#B47B48' },
        { name: '화이트', hex: '#FFFFFF' },
      ],
    },
    {
      styleTheme: '에어리 쿨링 캐주얼',
      outer: { title: '아우터 생략', detail: '강한 냉방 실내 장시간 체류 시에만 얇은 린넨 셔츠 준비', material: '단품 착용', visual: 'tee' },
      top: { title: '접촉 냉감 에어리 반팔 티셔츠', detail: '안감은 쿨링 기능성 원사, 겉감은 코튼 터치의 쾌적한 티', material: '코튼 65% · 쿨링 나일론 35%', visual: 'tee' },
      bottom: { title: '나일론 경량 5부 쇼츠', detail: '비가 오거나 땀이 나도 몇 분 만에 마르는 속건성 반바지', material: '발수 나일론 타슬란', visual: 'shorts' },
      shoes: { title: '통기성 리커버리 클로그 또는 스포츠 샌들', detail: '장시간 걸어도 땀이 차지 않는 오픈형 풋웨어', material: 'EVA · 메쉬 스트랩', visual: 'sandals' },
      essential: { title: '경량 나일론 볼캡 & 휴대용 양우산', detail: '한여름 직사광선과 소나기를 동시에 대비', material: 'UV 차단 폰지 원단', visual: 'cap' },
      palette: [
        { name: '화이트', hex: '#F8FAFC' },
        { name: '올리브 틴트', hex: '#64705B' },
        { name: '슬레이트', hex: '#475569' },
        { name: '블랙', hex: '#18181B' },
      ],
    },
    {
      styleTheme: '썸머 오피스 · 시어서커',
      outer: { title: '실내용 초경량 린넨 블레이저 (선택)', detail: '출퇴근 이동 중에는 들고 다니다가 회의·냉방 시 착용', material: '언라인드 린넨 코튼', visual: 'shirt' },
      top: { title: '통풍 니트 반팔 폴로 또는 린넨 차이나 셔츠', detail: '반바지가 어려운 오피스 환경에서도 시원한 칼라 스타일', material: '아이스 코튼 니트', visual: 'shirt' },
      bottom: { title: '린넨·트로피컬 울 와이드 썸머 슬랙스', detail: '다리에 붙지 않는 넓은 통이 걷는 내내 공기 순환 유도', material: '린넨 55% · 비스코스/울 45%', visual: 'trousers' },
      shoes: { title: '펀칭 레더 로퍼 또는 통풍 메쉬 로우탑', detail: '단정하면서도 여름철 발의 열기를 빼주는 신발', material: '언라인드 스웨이드/메쉬', visual: 'loafers' },
      essential: { title: 'UV 차단 3단 양우산 & 선글라스', detail: '뜨거운 햇빛과 갑작스러운 스콜 대비', material: '초발수 코팅 원단', visual: 'umbrella' },
      palette: [
        { name: '네이비', hex: '#1E293B' },
        { name: '화이트', hex: '#FFFFFF' },
        { name: '라이트 카키', hex: '#C7BDA8' },
        { name: '다크 브라운', hex: '#5C4033' },
      ],
    },
    {
      styleTheme: '리조트 헨리넥 · 피셔맨',
      outer: { title: '아우터 생략', detail: '가장 가볍고 바람이 잘 통하는 단일 레이어 구성', material: '단품 착용', visual: 'tee' },
      top: { title: '슬럽 린넨 헨리넥 반팔 셔츠', detail: '단추를 1~2개 풀어 목선을 시원하게 연출 가능', material: '린넨 · 코튼 슬럽', visual: 'shirt' },
      bottom: { title: '스트라이프 시어서커 또는 린넨 쇼츠', detail: '요철감 있는 원단 덕분에 땀이 나도 피부에 들러붙지 않음', material: '코튼 시어서커', visual: 'shorts' },
      shoes: { title: '브레이드 피셔맨 샌들', detail: '발가락 노출은 줄이면서 통기성은 확보하는 클래식 여름 슈즈', material: '소프트 레더', visual: 'sandals' },
      essential: { title: '메쉬 네트 백 또는 린넨 크로스백', detail: '가볍고 시원한 시각적 질감', material: '코튼 린넨', visual: 'bag' },
      palette: [
        { name: '내추럴 린넨', hex: '#DDD5C5' },
        { name: '딥 네이비', hex: '#1E3A5F' },
        { name: '세이지 그린', hex: '#7A8E7B' },
        { name: '에스프레소', hex: '#4A3728' },
      ],
    },
  ];
}

export function buildOutfitRecommendation(
  day: DailyForecast,
  occasion: OccasionType,
  sensitivity: ThermalSensitivity,
  isToday: boolean,
  currentApparentTemp?: number,
  variantOffset = 0
): OutfitRecommendation {
  const cond = describeWeatherCode(day.weatherCode);
  const diurnalRange = day.tempMax - day.tempMin;

  const daytimeApparent = Math.round(day.apparentTempMax * 0.6 + day.apparentTempMin * 0.4);
  const baseTemp = isToday && currentApparentTemp !== undefined
    ? Math.round(currentApparentTemp * 0.35 + daytimeApparent * 0.65)
    : daytimeApparent;

  const effectiveTemp = Math.round(baseTemp + getSensitivityOffset(sensitivity));
  const activeTierIndex = getTierIndex(effectiveTemp);
  const tier = TEMPERATURE_TIER_GUIDE[activeTierIndex];

  const isRainy = cond.isWet || day.precipitationProbabilityMax >= 45 || day.precipitationSum >= 1.0;
  const isWindy = day.windSpeedMax >= 25;
  const isHighUv = day.uvIndexMax >= 6;
  const isBigSwing = diurnalRange >= 9;

  // Hazards list (clear text labels, never color-only)
  const hazards: OutfitRecommendation['hazards'] = [];
  if (cond.isSnow) {
    hazards.push({
      label: '눈 예보',
      detail: `강수확률 ${day.precipitationProbabilityMax}% · 미끄럼 방지 밑창과 방수 아우터를 권장합니다.`,
      severity: 'alert',
    });
  } else if (isRainy) {
    hazards.push({
      label: '강수 대비',
      detail: `최대 강수확률 ${day.precipitationProbabilityMax}% (${day.precipitationSum}mm) · 젖어도 얼룩이 남지 않는 소재와 우산이 필요합니다.`,
      severity: day.precipitationProbabilityMax >= 70 ? 'alert' : 'caution',
    });
  }
  if (isBigSwing) {
    hazards.push({
      label: `큰 일교차 (${diurnalRange}°C)`,
      detail: `최저 ${day.tempMin}°C에서 최고 ${day.tempMax}°C까지 기온 차가 큽니다. 벗고 입기 쉬운 레이어링이 유리합니다.`,
      severity: 'caution',
    });
  }
  if (isWindy) {
    hazards.push({
      label: `강풍 (${day.windSpeedMax}km/h)`,
      detail: '바람이 강해 실제 기온보다 체감온도가 낮습니다. 방풍 기능이 있는 겉옷을 선택하세요.',
      severity: 'caution',
    });
  }
  if (isHighUv && !isRainy) {
    hazards.push({
      label: `높은 자외선 (UV ${day.uvIndexMax})`,
      detail: '한낮 자외선 지수가 높습니다. 자외선 차단제와 선글라스, 모자를 챙기세요.',
      severity: 'info',
    });
  }

  let editorialImage = EDITORIAL_IMAGES.spring;
  let editorialAlt = '봄·초가을 간절기 아우터와 셔츠 레이어링 플랫레이';
  if (effectiveTemp <= 8) {
    editorialImage = EDITORIAL_IMAGES.winter;
    editorialAlt = '겨울 울 코트와 케이블 니트, 머플러 플랫레이';
  } else if (effectiveTemp <= 15) {
    editorialImage = EDITORIAL_IMAGES.autumn;
    editorialAlt = '트렌치코트와 카디건, 옥스포드 셔츠 레이어링 플랫레이';
  } else if (effectiveTemp >= 24) {
    editorialImage = EDITORIAL_IMAGES.summer;
    editorialAlt = '린넨 반팔 셔츠와 코튼 반바지, 선글라스 플랫레이';
  }

  // Pick blueprint deterministically by date + user's manual variantOffset
  const pool = getBlueprintsForBand(effectiveTemp, occasion);
  const dateSeed = getDateSeed(day.date);
  const selectedVariantIdx = ((dateSeed + variantOffset) % pool.length + pool.length) % pool.length;
  const blueprint = pool[selectedVariantIdx];

  // Apply weather-aware overrides (rain/snow/wind) without losing variety
  const garments = applyWeatherOverrides(blueprint, day, isRainy, cond.isSnow, isWindy, isBigSwing, effectiveTemp);
  const timeAdvice = buildTimeAdvice(day, effectiveTemp);

  const occasionLabel =
    occasion === 'office' ? '오피스·출근' :
    occasion === 'date' ? '데이트·모임' :
    occasion === 'active' ? '야외 활동' : '데일리 캐주얼';

  const headline = `${blueprint.styleTheme} — ${occasionLabel}`;

  const summaryParts = [
    `체감 기준 ${effectiveTemp}°C(${day.tempMin}°~${day.tempMax}°)`,
    isRainy ? (cond.isSnow ? '눈·습기 방어' : '생활 방수 및 우산 필수') : null,
    isBigSwing ? '탈착이 쉬운 겹쳐 입기' : null,
    isWindy ? '방풍 아우터 우선' : null,
  ].filter(Boolean);

  return {
    tierLabel: tier.title,
    styleTheme: blueprint.styleTheme,
    variantIndex: selectedVariantIdx,
    totalVariants: pool.length,
    tempBand: tier.rangeLabel,
    headline,
    summary: `${summaryParts.join(' · ')} 조합으로 하루 종일 쾌적한 체온 균형을 유지합니다.`,
    editorialImage,
    editorialAlt,
    effectiveTemp,
    diurnalRange,
    hazards,
    garments,
    palette: blueprint.palette,
    timeAdvice,
    activeTierIndex,
  };
}

function applyWeatherOverrides(
  blueprint: OutfitBlueprint,
  day: DailyForecast,
  isRainy: boolean,
  isSnow: boolean,
  isWindy: boolean,
  isBigSwing: boolean,
  effectiveTemp: number
): GarmentSlot[] {
  const outer: GarmentSlot = {
    category: '아우터',
    title: blueprint.outer.title,
    detail: isWindy && effectiveTemp <= 20
      ? `${blueprint.outer.detail} · 강풍 대비 여밈 가능한 스타일 권장`
      : blueprint.outer.detail,
    material: blueprint.outer.material,
    reason:
      blueprint.outer.reason ??
      (isBigSwing
        ? `일교차 ${day.tempMax - day.tempMin}°C(최저 ${day.tempMin}°~최고 ${day.tempMax}°C)에 맞춘 체온 조절층`
        : `체감 ${effectiveTemp}°C 환경에 적합한 아우터 밸런스`),
    visual: blueprint.outer.visual,
  };

  const top: GarmentSlot = {
    category: '상의',
    title: blueprint.top.title,
    detail: blueprint.top.detail,
    material: blueprint.top.material,
    reason: blueprint.top.reason ?? '실내외 온도 변화에도 스타일이 무너지지 않는 중심 이너',
    visual: blueprint.top.visual,
  };

  const bottom: GarmentSlot = {
    category: '하의',
    title: blueprint.bottom.title,
    detail: isRainy
      ? `${blueprint.bottom.detail} · 빗물 얼룩이 덜 보이는 톤 권장`
      : blueprint.bottom.detail,
    material: blueprint.bottom.material,
    reason: blueprint.bottom.reason ?? `최저 ${day.tempMin}°C와 바람을 고려한 하의 두께감`,
    visual: blueprint.bottom.visual,
  };

  // Override shoes if snow or high rain probability
  let shoes: GarmentSlot = {
    category: '신발',
    title: blueprint.shoes.title,
    detail: blueprint.shoes.detail,
    material: blueprint.shoes.material,
    reason: blueprint.shoes.reason ?? '당일 노면과 스타일 무드에 맞춘 슈즈 선택',
    visual: blueprint.shoes.visual,
  };

  if (isSnow) {
    shoes = {
      category: '신발',
      title: '러버솔 방수 첼시 부츠 / 스노우 부츠',
      detail: '눈길에서도 미끄러지지 않는 깊은 트레드 아웃솔과 방수 가죽',
      material: '방수 레더 · 비브람 러버솔',
      reason: '눈 예보에 따른 젖음 및 빙판길 미끄럼 방지',
      visual: 'boots',
    };
  } else if (isRainy && blueprint.shoes.visual === 'loafers') {
    shoes = {
      category: '신발',
      title: '고무 밑창 방수 레더 로퍼 (또는 첼시 부츠)',
      detail: '스웨이드 소재는 비에 약하므로 코팅 가죽과 고무창 선택',
      material: '발수 가공 레더 · 러버솔',
      reason: `강수확률 ${day.precipitationProbabilityMax}% 대비 빗물 침투 방지`,
      visual: 'boots',
    };
  } else if (isRainy && (blueprint.shoes.visual === 'sandals' || blueprint.shoes.visual === 'sneakers')) {
    shoes = {
      category: '신발',
      title: effectiveTemp >= 25 ? '방수 스트랩 레인 샌들 / 아쿠아 슈즈' : '고어텍스 방수 스니커즈',
      detail: '천/메쉬 소재보다 빗물 침투를 막고 건조가 빠른 슈즈',
      material: '고어텍스 멤브레인 / EVA 러버',
      reason: `강수확률 ${day.precipitationProbabilityMax}%에 맞춘 젖음 방지`,
      visual: effectiveTemp >= 25 ? 'sandals' : 'sneakers',
    };
  }

  // Override essential with umbrella if rain/snow is expected
  let essential: GarmentSlot = {
    category: '대비 아이템',
    title: blueprint.essential.title,
    detail: blueprint.essential.detail,
    material: blueprint.essential.material,
    reason: blueprint.essential.reason ?? '오늘의 코디 완성도를 높이는 실용 아이템',
    visual: blueprint.essential.visual,
  };

  if (isRainy || isSnow) {
    essential = {
      category: '대비 아이템',
      title: isWindy ? '방풍 프레임 튼튼한 장우산' : '경량 3단 자동 접이식 우산',
      detail: `강수확률 ${day.precipitationProbabilityMax}% (${day.precipitationSum}mm) · 가방용 방수 파우치 권장`,
      material: '초발수 폰지 원단 · 카본 살대',
      reason: isWindy
        ? `최대 풍속 ${day.windSpeedMax}km/h에도 뒤집히지 않는 내풍 우산 필수`
        : '외출 중 강수에 대비한 휴대 우산',
      visual: 'umbrella',
    };
  }

  return [outer, top, bottom, shoes, essential];
}

function buildTimeAdvice(day: DailyForecast, effectiveTemp: number): TimeOfDayAdvice[] {
  const hourly = day.hourly;
  if (!hourly || hourly.length === 0) {
    return [
      { period: '아침 (07–10시)', tempRange: `${day.tempMin}°C`, guidance: '하루 중 가장 서늘하므로 아우터를 꼭 챙겨 입으세요.' },
      { period: '낮 (12–16시)', tempRange: `${day.tempMax}°C`, guidance: effectiveTemp >= 18 ? '활동 시 겉옷을 벗고 가볍게 입기 좋습니다.' : '햇볕이 있어도 바람이 불면 쌀쌀할 수 있습니다.' },
      { period: '밤 (19–23시)', tempRange: `${Math.round((day.tempMin + day.tempMax) / 2)}°C`, guidance: '해가 지며 기온이 빠르게 내려가니 여민 옷차림을 유지하세요.' },
    ];
  }

  const pickAvg = (startH: number, endH: number) => {
    const slice = hourly.filter((h) => {
      const hr = parseInt(h.hourLabel, 10);
      return hr >= startH && hr <= endH;
    });
    if (slice.length === 0) return { min: day.tempMin, max: day.tempMax, rain: day.precipitationProbabilityMax };
    const temps = slice.map((s) => s.temperature);
    const rains = slice.map((s) => s.precipitationProbability);
    return {
      min: Math.min(...temps),
      max: Math.max(...temps),
      rain: Math.max(...rains),
    };
  };

  const morning = pickAvg(6, 10);
  const afternoon = pickAvg(12, 16);
  const evening = pickAvg(18, 22);

  return [
    {
      period: '아침 출근·등교 (06–10시)',
      tempRange: morning.min === morning.max ? `${morning.min}°C` : `${morning.min}°–${morning.max}°C`,
      guidance:
        morning.min <= 8
          ? '초겨울·겨울 수준의 냉기가 느껴집니다. 아우터 단추를 채우고 보온 레이어를 유지하세요.'
          : morning.min <= 15
            ? '서늘한 공기입니다. 가벼운 아우터나 카디건을 걸치고 출발하는 것이 좋습니다.'
            : '아침부터 포근하거나 다소 덥습니다. 통풍이 잘되는 가벼운 셔츠·반팔로 충분합니다.',
    },
    {
      period: '한낮 활동 시간 (12–16시)',
      tempRange: afternoon.min === afternoon.max ? `${afternoon.min}°C` : `${afternoon.min}°–${afternoon.max}°C`,
      guidance:
        afternoon.rain >= 50
          ? `강수확률 ${afternoon.rain}%로 비 예보가 있습니다. 우산과 방수 신발을 우선 챙기세요.`
          : afternoon.max - morning.min >= 8
            ? '아침보다 기온이 크게 오릅니다. 겉옷을 벗어 이너 단품으로 체온을 조절하세요.'
            : afternoon.max >= 25
              ? '한낮 더위가 예상됩니다. 그늘을 이용하고 얇은 린넨·면 소재로 쾌적함을 유지하세요.'
              : '하루 중 가장 온화한 시간대입니다. 야외 이동에 쾌적한 옷차림입니다.',
    },
    {
      period: '저녁 귀가 시간 (18–22시)',
      tempRange: evening.min === evening.max ? `${evening.min}°C` : `${evening.min}°–${evening.max}°C`,
      guidance:
        evening.min <= 10
          ? '일몰 후 체감온도가 빠르게 떨어집니다. 귀가 길에는 아우터와 머플러 등으로 보온하세요.'
          : evening.rain >= 50
            ? `저녁 시간 강수확률 ${evening.rain}%입니다. 늦은 귀가 시 비에 젖지 않도록 주의하세요.`
            : '저녁 바람이 부드럽습니다. 얇은 겉옷 한 겹이면 무리 없이 활동 가능합니다.',
    },
  ];
}
