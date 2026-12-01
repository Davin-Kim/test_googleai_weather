import type {
  CityLocation,
  CurrentWeather,
  DailyForecast,
  HourlyForecast,
  WeatherResponse,
} from '../types/weather';

export const PRESET_CITIES: CityLocation[] = [
  { id: 'seoul', name: '서울', admin1: '서울특별시', country: '대한민국', latitude: 37.5665, longitude: 126.978 },
  { id: 'busan', name: '부산', admin1: '부산광역시', country: '대한민국', latitude: 35.1796, longitude: 129.0756 },
  { id: 'jeju', name: '제주', admin1: '제주특별자치도', country: '대한민국', latitude: 33.4996, longitude: 126.5312 },
  { id: 'incheon', name: '인천', admin1: '인천광역시', country: '대한민국', latitude: 37.4563, longitude: 126.7052 },
  { id: 'daegu', name: '대구', admin1: '대구광역시', country: '대한민국', latitude: 35.8714, longitude: 128.6014 },
  { id: 'tokyo', name: '도쿄', admin1: '도쿄도', country: '일본', latitude: 35.6762, longitude: 139.6503 },
  { id: 'london', name: '런던', admin1: '잉글랜드', country: '영국', latitude: 51.5072, longitude: -0.1276 },
  { id: 'newyork', name: '뉴욕', admin1: '뉴욕주', country: '미국', latitude: 40.7128, longitude: -74.006 },
];

export interface WeatherConditionInfo {
  label: string;
  shortLabel: string;
  kind: 'clear' | 'partly-cloudy' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'thunder';
  isWet: boolean;
  isSnow: boolean;
}

export function describeWeatherCode(code: number): WeatherConditionInfo {
  if (code === 0) {
    return { label: '맑음', shortLabel: '맑음', kind: 'clear', isWet: false, isSnow: false };
  }
  if (code === 1 || code === 2) {
    return { label: '대체로 맑음', shortLabel: '구름 조금', kind: 'partly-cloudy', isWet: false, isSnow: false };
  }
  if (code === 3) {
    return { label: '흐림', shortLabel: '흐림', kind: 'cloudy', isWet: false, isSnow: false };
  }
  if (code === 45 || code === 48) {
    return { label: '안개', shortLabel: '안개', kind: 'fog', isWet: false, isSnow: false };
  }
  if (code >= 51 && code <= 57) {
    return { label: '이슬비', shortLabel: '이슬비', kind: 'drizzle', isWet: true, isSnow: false };
  }
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: code >= 65 || code === 82 ? '강한 비' : '비', shortLabel: '비', kind: 'rain', isWet: true, isSnow: false };
  }
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return { label: code >= 75 || code === 86 ? '강한 눈' : '눈', shortLabel: '눈', kind: 'snow', isWet: true, isSnow: true };
  }
  if (code >= 95) {
    return { label: '천둥번개 동반 비', shortLabel: '뇌우', kind: 'thunder', isWet: true, isSnow: false };
  }
  return { label: '구름 많음', shortLabel: '흐림', kind: 'cloudy', isWet: false, isSnow: false };
}

export async function searchCities(query: string): Promise<CityLocation[]> {
  const trimmed = query.trim();
  if (!trimmed) return PRESET_CITIES;

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '8');
  url.searchParams.set('language', 'ko');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error('도시 검색 요청에 실패했습니다.');
  }
  const data = await res.json();
  if (!data.results || !Array.isArray(data.results)) {
    return [];
  }

  return data.results.map((item: {
    id: number;
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
    timezone?: string;
  }) => ({
    id: String(item.id),
    name: item.name,
    admin1: item.admin1,
    country: item.country || '',
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone,
  }));
}

export async function reverseLookupCity(latitude: number, longitude: number): Promise<CityLocation> {
  try {
    const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
    url.searchParams.set('latitude', String(latitude));
    url.searchParams.set('longitude', String(longitude));
    url.searchParams.set('localityLanguage', 'ko');

    const res = await fetch(url.toString());
    if (res.ok) {
      const data = await res.json();
      const city = data.city || data.locality || data.principalSubdivision || '현재 위치';
      const admin1 = data.principalSubdivision && data.principalSubdivision !== city ? data.principalSubdivision : undefined;
      const country = data.countryName || '대한민국';
      return {
        id: `geo-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
        name: city,
        admin1,
        country,
        latitude,
        longitude,
      };
    }
  } catch {
    // Fallback to coordinates label if reverse geocoding is unreachable
  }

  return {
    id: `geo-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
    name: '현재 위치',
    country: `${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E`,
    latitude,
    longitude,
  };
}

export async function fetchWeatherForecast(location: CityLocation): Promise<WeatherResponse> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(location.latitude));
  url.searchParams.set('longitude', String(location.longitude));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m'
  );
  url.searchParams.set(
    'hourly',
    'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max'
  );
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '14');

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error('실시간 기상 정보를 불러오는 데 실패했습니다.');
  }

  const data = await res.json();

  const current: CurrentWeather = {
    time: data.current.time,
    temperature: Math.round(data.current.temperature_2m),
    apparentTemperature: Math.round(data.current.apparent_temperature),
    relativeHumidity: Math.round(data.current.relative_humidity_2m),
    isDay: Boolean(data.current.is_day),
    precipitation: Number(data.current.precipitation ?? 0),
    weatherCode: Number(data.current.weather_code),
    windSpeed: Math.round(data.current.wind_speed_10m),
  };

  const hourlyByDate = new Map<string, HourlyForecast[]>();
  const humidityByDate = new Map<string, number[]>();

  const hourlyTimes: string[] = data.hourly.time;
  for (let i = 0; i < hourlyTimes.length; i++) {
    const iso = hourlyTimes[i];
    const [datePart, timePart] = iso.split('T');
    const hourNum = parseInt(timePart.slice(0, 2), 10);

    const entry: HourlyForecast = {
      time: iso,
      hourLabel: `${String(hourNum).padStart(2, '0')}시`,
      temperature: Math.round(data.hourly.temperature_2m[i]),
      apparentTemperature: Math.round(data.hourly.apparent_temperature[i]),
      precipitationProbability: Number(data.hourly.precipitation_probability[i] ?? 0),
      precipitation: Number(data.hourly.precipitation[i] ?? 0),
      weatherCode: Number(data.hourly.weather_code[i]),
      windSpeed: Math.round(data.hourly.wind_speed_10m[i]),
      uvIndex: Number((data.hourly.uv_index[i] ?? 0).toFixed(1)),
    };

    const list = hourlyByDate.get(datePart) ?? [];
    list.push(entry);
    hourlyByDate.set(datePart, list);

    const humList = humidityByDate.get(datePart) ?? [];
    humList.push(Number(data.hourly.relative_humidity_2m[i] ?? 50));
    humidityByDate.set(datePart, humList);
  }

  const dailyDates: string[] = data.daily.time;
  const daily: DailyForecast[] = dailyDates.map((dateStr, idx) => {
    const humList = humidityByDate.get(dateStr) ?? [50];
    const avgHumidity = Math.round(humList.reduce((acc, v) => acc + v, 0) / humList.length);

    return {
      date: dateStr,
      weatherCode: Number(data.daily.weather_code[idx]),
      tempMax: Math.round(data.daily.temperature_2m_max[idx]),
      tempMin: Math.round(data.daily.temperature_2m_min[idx]),
      apparentTempMax: Math.round(data.daily.apparent_temperature_max[idx]),
      apparentTempMin: Math.round(data.daily.apparent_temperature_min[idx]),
      sunrise: data.daily.sunrise[idx],
      sunset: data.daily.sunset[idx],
      uvIndexMax: Number((data.daily.uv_index_max[idx] ?? 0).toFixed(1)),
      precipitationSum: Number((data.daily.precipitation_sum[idx] ?? 0).toFixed(1)),
      precipitationProbabilityMax: Number(data.daily.precipitation_probability_max[idx] ?? 0),
      windSpeedMax: Math.round(data.daily.wind_speed_10m_max[idx] ?? 0),
      avgHumidity,
      hourly: hourlyByDate.get(dateStr) ?? [],
    };
  });

  return {
    location,
    timezone: data.timezone || 'Asia/Seoul',
    current,
    daily,
    fetchedAt: new Date().toISOString(),
  };
}
