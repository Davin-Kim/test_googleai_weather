export interface CityLocation {
  id: string;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface HourlyForecast {
  time: string;
  hourLabel: string;
  temperature: number;
  apparentTemperature: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  windSpeed: number;
  uvIndex: number;
}

export interface DailyForecast {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  apparentTempMax: number;
  apparentTempMin: number;
  sunrise: string;
  sunset: string;
  uvIndexMax: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  avgHumidity: number;
  hourly: HourlyForecast[];
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  relativeHumidity: number;
  isDay: boolean;
  precipitation: number;
  weatherCode: number;
  windSpeed: number;
}

export interface WeatherResponse {
  location: CityLocation;
  timezone: string;
  current: CurrentWeather;
  daily: DailyForecast[];
  fetchedAt: string;
}

export type OccasionType = 'casual' | 'office' | 'date' | 'active';
export type ThermalSensitivity = 'cold' | 'normal' | 'warm';

export type GarmentVisualType =
  | 'puffer'
  | 'coat'
  | 'trench'
  | 'jacket'
  | 'vest'
  | 'cardigan'
  | 'knit'
  | 'hoodie'
  | 'shirt'
  | 'tee'
  | 'trousers'
  | 'denim'
  | 'shorts'
  | 'boots'
  | 'sneakers'
  | 'loafers'
  | 'sandals'
  | 'umbrella'
  | 'scarf'
  | 'sunglasses'
  | 'cap'
  | 'bag'
  | 'gloves';

export interface GarmentSlot {
  category: '아우터' | '상의' | '하의' | '신발' | '대비 아이템';
  title: string;
  detail: string;
  material: string;
  reason: string;
  visual: GarmentVisualType;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface TimeOfDayAdvice {
  period: string;
  tempRange: string;
  guidance: string;
}

export interface OutfitRecommendation {
  tierLabel: string;
  styleTheme: string;
  variantIndex: number;
  totalVariants: number;
  tempBand: string;
  headline: string;
  summary: string;
  editorialImage: string;
  editorialAlt: string;
  effectiveTemp: number;
  diurnalRange: number;
  hazards: {
    label: string;
    detail: string;
    severity: 'info' | 'caution' | 'alert';
  }[];
  garments: GarmentSlot[];
  palette: ColorSwatch[];
  timeAdvice: TimeOfDayAdvice[];
  activeTierIndex: number;
}

export interface TemperatureTierGuide {
  rangeLabel: string;
  minTemp: number;
  maxTemp: number;
  title: string;
  items: string;
  fabricTip: string;
}
