import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Compass,
  Droplets,
  Info,
  MapPin,
  RefreshCw,
  Search,
  Shuffle,
  Sun,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import type {
  CityLocation,
  DailyForecast,
  OccasionType,
  ThermalSensitivity,
  WeatherResponse,
} from './types/weather';
import {
  describeWeatherCode,
  fetchWeatherForecast,
  PRESET_CITIES,
  reverseLookupCity,
  searchCities,
} from './services/weatherApi';
import {
  buildOutfitRecommendation,
  TEMPERATURE_TIER_GUIDE,
} from './utils/outfitEngine';
import { GarmentIllustration, WeatherGlyph } from './components/GarmentIllustration';
import { HourlyChart } from './components/HourlyChart';

const STORAGE_KEY_CITY = 'kisang_selected_city_v1';
const STORAGE_KEY_OCCASION = 'kisang_occasion_v1';
const STORAGE_KEY_SENSITIVITY = 'kisang_sensitivity_v1';

const OCCASION_OPTIONS: { id: OccasionType; label: string }[] = [
  { id: 'casual', label: '데일리 캐주얼' },
  { id: 'office', label: '출근 · 오피스' },
  { id: 'date', label: '데이트 · 모임' },
  { id: 'active', label: '야외 활동' },
];

const SENSITIVITY_OPTIONS: { id: ThermalSensitivity; label: string }[] = [
  { id: 'cold', label: '추위 많이 탐 (-2°)' },
  { id: 'normal', label: '보통 체질' },
  { id: 'warm', label: '더위 많이 탐 (+2°)' },
];

function formatKoreanDate(dateStr: string, idx: number): { main: string; sub: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const wd = weekdays[dt.getDay()];
  if (idx === 0) return { main: '오늘', sub: `${m}.${d} (${wd})` };
  if (idx === 1) return { main: '내일', sub: `${m}.${d} (${wd})` };
  if (idx === 2) return { main: '모레', sub: `${m}.${d} (${wd})` };
  return { main: `${m}월 ${d}일`, sub: `${wd}요일` };
}

function formatFullKoreanDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekdays = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  return `${y}년 ${m}월 ${d}일 ${weekdays[dt.getDay()]}`;
}

export default function App() {
  const [selectedCity, setSelectedCity] = useState<CityLocation>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CITY);
      if (saved) return JSON.parse(saved) as CityLocation;
    } catch {
      // Ignore storage error
    }
    return PRESET_CITIES[0];
  });

  const [occasion, setOccasion] = useState<OccasionType>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_OCCASION) as OccasionType | null;
      if (saved && ['casual', 'office', 'date', 'active'].includes(saved)) return saved;
    } catch {
      // Ignore
    }
    return 'casual';
  });

  const [sensitivity, setSensitivity] = useState<ThermalSensitivity>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SENSITIVITY) as ThermalSensitivity | null;
      if (saved && ['cold', 'normal', 'warm'].includes(saved)) return saved;
    } catch {
      // Ignore
    }
    return 'normal';
  });

  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [variantOffset, setVariantOffset] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [geoLoading, setGeoLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  // City search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<CityLocation[]>([]);
  const [searching, setSearching] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CITY, JSON.stringify(selectedCity));
    } catch {
      // Ignore
    }
  }, [selectedCity]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_OCCASION, occasion);
    } catch {
      // Ignore
    }
  }, [occasion]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SENSITIVITY, sensitivity);
    } catch {
      // Ignore
    }
  }, [sensitivity]);

  // Load forecast whenever selectedCity changes
  const loadWeather = useCallback(async (city: CityLocation) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchWeatherForecast(city);
      setWeather(data);
      setSelectedDate((prev) => {
        if (prev && data.daily.some((d) => d.date === prev)) return prev;
        return data.daily[0]?.date ?? '';
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '날씨 정보를 가져오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(selectedCity);
  }, [selectedCity, loadWeather]);

  // Debounced city search
  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(PRESET_CITIES);
      setSearchError(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await searchCities(trimmed);
        setSearchResults(res);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : '검색 중 오류가 발생했습니다.');
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('이 브라우저에서는 위치 정보 기능을 지원하지 않습니다.');
      return;
    }
    setGeoLoading(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const city = await reverseLookupCity(pos.coords.latitude, pos.coords.longitude);
          setSelectedCity(city);
          setSearchOpen(false);
        } catch {
          setErrorMsg('현재 위치의 지역명을 확인하지 못했습니다.');
        } finally {
          setGeoLoading(false);
        }
      },
      () => {
        setGeoLoading(false);
        setErrorMsg('위치 권한이 거부되었거나 위치를 확인할 수 없습니다. 도시 검색을 이용해주세요.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const selectedDayIndex = useMemo(() => {
    if (!weather) return 0;
    const idx = weather.daily.findIndex((d) => d.date === selectedDate);
    return idx >= 0 ? idx : 0;
  }, [weather, selectedDate]);

  const selectedDay: DailyForecast | null = useMemo(() => {
    if (!weather || weather.daily.length === 0) return null;
    return weather.daily[selectedDayIndex] ?? weather.daily[0];
  }, [weather, selectedDayIndex]);

  // Reset manual style offset when changing date or occasion so each day picks its own default look
  useEffect(() => {
    setVariantOffset(0);
  }, [selectedDate, occasion]);

  const recommendation = useMemo(() => {
    if (!selectedDay || !weather) return null;
    return buildOutfitRecommendation(
      selectedDay,
      occasion,
      sensitivity,
      selectedDayIndex === 0,
      weather.current.apparentTemperature,
      variantOffset
    );
  }, [selectedDay, weather, occasion, sensitivity, selectedDayIndex, variantOffset]);

  // Reset image fallback state when editorial image changes
  useEffect(() => {
    setImgFailed(false);
  }, [recommendation?.editorialImage]);

  const firstWeekDays = useMemo(() => weather?.daily.slice(0, 7) ?? [], [weather]);
  const minForecastDate = weather?.daily[0]?.date ?? '';
  const maxForecastDate = weather?.daily[weather.daily.length - 1]?.date ?? '';

  const selectedDayCondition = selectedDay ? describeWeatherCode(selectedDay.weatherCode) : null;
  const currentCondition = weather ? describeWeatherCode(weather.current.weatherCode) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#0F172A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
          >
            오늘의 착장
          </a>

          <nav
            aria-label="주요 섹션 이동"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]"
          >
            <a
              href="#forecast"
              className="hover:text-[#0F172A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              날짜별 예보
            </a>
            <a
              href="#outfit"
              className="hover:text-[#0F172A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              의상 추천
            </a>
            <a
              href="#hourly"
              className="hover:text-[#0F172A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              시간별 변화
            </a>
            <a
              href="#guide"
              className="hover:text-[#0F172A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              기온별 가이드
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={geoLoading}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-[#1E293B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <Compass className={`w-3.5 h-3.5 ${geoLoading ? 'animate-spin' : ''}`} />
              <span>{geoLoading ? '위치 확인 중' : '내 위치 날씨'}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-8 space-y-10">
        {/* Controls Toolbar: City Search + Occasion + Thermal Sensitivity */}
        <section aria-label="지역 및 스타일 조건 설정" className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Search input with live Open-Meteo Geocoding */}
            <div ref={searchBoxRef} className="relative w-full lg:max-w-md">
              <label htmlFor="city-search" className="sr-only">
                도시 또는 지역 검색
              </label>
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 pointer-events-none" />
                <input
                  id="city-search"
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="도시 검색 (예: 서울, 부산, 제주, 도쿄, Paris)"
                  className="w-full min-h-[44px] pl-10 pr-10 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:border-[#2563EB] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="검색어 지우기"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults(PRESET_CITIES);
                    }}
                    className="absolute right-3 p-1 text-[#64748B] hover:text-[#0F172A]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {searchOpen && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#CBD5E1] rounded-xl shadow-lg z-40 max-h-72 overflow-y-auto divide-y divide-[#F1F5F9]">
                  {searching ? (
                    <div className="px-4 py-3 text-xs text-[#64748B]">도시 정보를 검색하고 있습니다...</div>
                  ) : searchError ? (
                    <div className="px-4 py-3 text-xs text-[#DC2626]">{searchError}</div>
                  ) : searchResults.length === 0 ? (
                    <div className="px-4 py-4 text-xs text-[#64748B]">
                      일치하는 도시를 찾지 못했습니다. 영문 또는 한국어 시/군 이름으로 다시 검색해보세요.
                    </div>
                  ) : (
                    searchResults.map((city) => {
                      const isActive = city.name === selectedCity.name && Math.abs(city.latitude - selectedCity.latitude) < 0.05;
                      return (
                        <button
                          key={city.id}
                          type="button"
                          onClick={() => {
                            setSelectedCity(city);
                            setSearchQuery('');
                            setSearchOpen(false);
                          }}
                          className="w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#0F172A] truncate">
                              {city.name}
                            </div>
                            <div className="text-xs text-[#64748B] truncate">
                              {[city.admin1, city.country].filter(Boolean).join(' · ')}
                            </div>
                          </div>
                          {isActive && <Check className="w-4 h-4 text-[#2563EB] shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Quick city buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              {PRESET_CITIES.slice(0, 6).map((city) => {
                const active = city.id === selectedCity.id || city.name === selectedCity.name;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => setSelectedCity(city)}
                    className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#94A3B8] hover:text-[#0F172A]'
                    }`}
                  >
                    {city.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Occasion segmented control */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-[#475569] whitespace-nowrap">외출 목적</span>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                {OCCASION_OPTIONS.map((opt) => {
                  const active = occasion === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOccasion(opt.id)}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Thermal sensitivity segmented control */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-[#475569] whitespace-nowrap">체감 성향</span>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                {SENSITIVITY_OPTIONS.map((opt) => {
                  const active = sensitivity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSensitivity(opt.id)}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Error banner */}
        {errorMsg && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-xl px-5 py-4 text-sm"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => loadWeather(selectedCity)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-[#FCA5A5] text-[#991B1B] rounded-lg hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              다시 시도
            </button>
          </div>
        )}

        {/* 7-Day + Custom Date Selector */}
        <section id="forecast" aria-label="날짜별 날씨 선택" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-sm text-[#475569]">
              <MapPin className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span className="font-semibold text-[#0F172A]">{selectedCity.name}</span>
              {selectedCity.country && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{[selectedCity.admin1, selectedCity.country].filter(Boolean).join(', ')}</span>
                </>
              )}
              {weather && currentCondition && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    현재 <strong className="font-mono-tabular text-[#0F172A]">{weather.current.temperature}°C</strong> ({currentCondition.label})
                  </span>
                </>
              )}
            </div>

            {weather && (
              <div className="flex items-center gap-2">
                <label htmlFor="target-date-picker" className="text-xs font-medium text-[#475569] inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                  날짜 직접 선택
                </label>
                <input
                  id="target-date-picker"
                  type="date"
                  value={selectedDay?.date ?? ''}
                  min={minForecastDate}
                  max={maxForecastDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="font-mono-tabular min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[112px] bg-white border border-[#E2E8F0] rounded-xl p-4 animate-pulse space-y-2.5"
                >
                  <div className="h-3 w-12 bg-[#E2E8F0] rounded" />
                  <div className="h-5 w-5 bg-[#E2E8F0] rounded" />
                  <div className="h-4 w-16 bg-[#E2E8F0] rounded" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {firstWeekDays.map((day, idx) => {
                const isSelected = selectedDay?.date === day.date;
                const { main, sub } = formatKoreanDate(day.date, idx);
                const cond = describeWeatherCode(day.weatherCode);

                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setSelectedDate(day.date)}
                    className={`flex flex-col justify-between text-left p-4 rounded-xl border transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                      isSelected
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <div>
                        <div className="text-sm font-semibold whitespace-nowrap">{main}</div>
                        <div className={`text-xs font-mono-tabular ${isSelected ? 'text-[#CBD5E1]' : 'text-[#64748B]'}`}>
                          {sub}
                        </div>
                      </div>
                      <WeatherGlyph
                        code={day.weatherCode}
                        className={`w-5 h-5 shrink-0 ${isSelected ? 'text-white' : 'text-[#334155]'}`}
                      />
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-current/10 flex items-baseline justify-between gap-2 w-full">
                      <span className="font-mono-tabular text-sm font-semibold">
                        {day.tempMax}° <span className={`font-normal ${isSelected ? 'text-[#94A3B8]' : 'text-[#64748B]'}`}>/ {day.tempMin}°</span>
                      </span>
                      <span className={`text-xs font-mono-tabular ${isSelected ? 'text-[#93C5FD]' : 'text-[#2563EB]'}`}>
                        {day.precipitationProbabilityMax > 0 ? `${day.precipitationProbabilityMax}%` : cond.shortLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Main Outfit & Weather Hero Split */}
        {loading || !selectedDay || !recommendation || !selectedDayCondition ? (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 h-[420px] bg-white border border-[#E2E8F0] rounded-xl p-8 animate-pulse" />
            <div className="lg:col-span-5 h-[420px] bg-white border border-[#E2E8F0] rounded-xl animate-pulse" />
          </section>
        ) : (
          <>
            <section id="outfit" aria-label="선택한 날짜의 날씨 및 의상 요약" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left Column: Weather + Outfit Prescription Summary */}
              <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-7 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  {/* Unboxed metadata line + style rotation controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#475569]">
                      <span>{formatFullKoreanDate(selectedDay.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedCity.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedDayCondition.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular text-[#2563EB] font-semibold">
                        체감 기준 {recommendation.effectiveTemp}°C
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setVariantOffset((v) => v + 1)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg hover:bg-[#F1F5F9] hover:border-[#94A3B8] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>다른 코디 보기</span>
                    </button>
                  </div>

                  {/* Dominant Temperature & Headline */}
                  <div className="flex flex-wrap items-end justify-between gap-6">
                    <div className="space-y-2 max-w-xl">
                      <h1
                        className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] leading-tight"
                        style={{ textWrap: 'balance' }}
                      >
                        {recommendation.headline}
                      </h1>
                      <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
                        {recommendation.summary}
                      </p>
                    </div>

                    <div className="flex items-baseline gap-2 shrink-0">
                      <span className="font-mono-tabular text-5xl sm:text-6xl font-semibold tracking-tight text-[#0F172A]">
                        {selectedDayIndex === 0 && weather ? weather.current.temperature : selectedDay.tempMax}°
                      </span>
                      <div className="text-xs text-[#64748B] font-mono-tabular leading-snug">
                        <div>최고 {selectedDay.tempMax}°C</div>
                        <div>최저 {selectedDay.tempMin}°C</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Weather Hazards & Layering Notices */}
                <div className="space-y-2.5 pt-5 border-t border-[#E2E8F0]">
                  {recommendation.hazards.length > 0 ? (
                    <div className="space-y-2">
                      {recommendation.hazards.map((hazard) => (
                        <div
                          key={hazard.label}
                          className={`flex items-start gap-3 px-4 py-3 rounded-lg border text-xs sm:text-sm ${
                            hazard.severity === 'alert'
                              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                              : hazard.severity === 'caution'
                                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                                : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]'
                          }`}
                        >
                          {hazard.severity === 'info' ? (
                            <Info className="w-4 h-4 shrink-0 mt-0.5" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <strong className="font-semibold">{hazard.label}</strong>
                            <span className="mx-1.5 text-current/50" aria-hidden="true">·</span>
                            <span>{hazard.detail}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs sm:text-sm text-[#334155]">
                      <Sun className="w-4 h-4 text-[#2563EB] shrink-0" />
                      <span>특이 기상 변수(강수·강풍·큰 일교차)가 적어 기본 온도대에 맞춘 단정한 스타일링을 추천합니다.</span>
                    </div>
                  )}

                  {/* Color Palette Strip */}
                  <div className="pt-3 flex flex-wrap items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-[#475569]">추천 컬러 조합</span>
                    <div className="flex flex-wrap items-center gap-4">
                      {recommendation.palette.map((swatch) => (
                        <div key={swatch.name} className="inline-flex items-center gap-2 text-xs text-[#334155]">
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-[#CBD5E1] shrink-0"
                            style={{ backgroundColor: swatch.hex }}
                            aria-hidden="true"
                          />
                          <span>{swatch.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Curated Editorial Flatlay Lookbook */}
              <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#E2E8F0] min-h-[320px]">
                {!imgFailed ? (
                  <img
                    src={recommendation.editorialImage}
                    alt={recommendation.editorialAlt}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover lg:h-full"
                  />
                ) : (
                  <div className="w-full h-full min-h-[320px] bg-gradient-to-br from-[#E2E8F0] via-[#F1F5F9] to-[#CBD5E1] flex flex-col items-center justify-center p-8 text-center text-[#334155] gap-3">
                    <GarmentIllustration type={recommendation.garments[0]?.visual ?? 'coat'} className="w-16 h-16" />
                    <div className="font-display font-semibold text-base">{recommendation.tierLabel}</div>
                    <div className="text-xs text-[#64748B]">{recommendation.tempBand}</div>
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-6 text-white">
                  <div className="text-xs text-[#E2E8F0] font-mono-tabular">
                    {recommendation.tempBand} · {selectedDayCondition.label}
                  </div>
                  <div className="font-display text-lg font-semibold mt-1">
                    {recommendation.tierLabel}
                  </div>
                </div>
              </div>
            </section>

            {/* Full-Width 4-Column Meteorological KPI Strip below Hero Split */}
            <section
              aria-label="상세 기상 지표"
              className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E8F0] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]"
            >
              <div className="p-5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Thermometer className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>체감온도 범위</span>
                </div>
                <div className="font-mono-tabular text-xl font-semibold text-[#0F172A]">
                  {selectedDay.apparentTempMin}° – {selectedDay.apparentTempMax}°C
                </div>
                <div className="text-xs text-[#64748B] font-mono-tabular">
                  일교차 {recommendation.diurnalRange}°C
                </div>
              </div>

              <div className="p-5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Droplets className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>강수확률 · 예상 강수량</span>
                </div>
                <div className="font-mono-tabular text-xl font-semibold text-[#0F172A]">
                  {selectedDay.precipitationProbabilityMax}%
                  <span className="text-sm font-normal text-[#475569] ml-2">
                    ({selectedDay.precipitationSum} mm)
                  </span>
                </div>
                <div className="text-xs text-[#64748B] font-mono-tabular">
                  평균 습도 {selectedDay.avgHumidity}%
                </div>
              </div>

              <div className="p-5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Wind className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>최대 풍속</span>
                </div>
                <div className="font-mono-tabular text-xl font-semibold text-[#0F172A]">
                  {selectedDay.windSpeedMax} km/h
                </div>
                <div className="text-xs text-[#64748B]">
                  {selectedDay.windSpeedMax >= 25 ? '체감온도 하강 주의' : '보통 수준의 바람'}
                </div>
              </div>

              <div className="p-5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Sun className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>자외선 지수 · 일출/일몰</span>
                </div>
                <div className="font-mono-tabular text-xl font-semibold text-[#0F172A]">
                  UV {selectedDay.uvIndexMax}
                </div>
                <div className="text-xs text-[#64748B] font-mono-tabular">
                  {selectedDay.sunrise.slice(11, 16)} – {selectedDay.sunset.slice(11, 16)}
                </div>
              </div>
            </section>

            {/* 5-Part Garment Prescription Grid */}
            <section aria-label="부위별 추천 의상 구성" className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0F172A]">
                    카테고리별 의상 추천
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    날짜마다 자동으로 다른 스타일이 제안되며, 아래 버튼으로 같은 날의 다른 코디 조합도 볼 수 있습니다.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                    {Array.from({ length: recommendation.totalVariants }).map((_, idx) => {
                      const active = recommendation.variantIndex === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            const delta = idx - recommendation.variantIndex;
                            setVariantOffset((prev) => prev + delta);
                          }}
                          className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 font-mono-tabular ${
                            active
                              ? 'bg-white text-[#0F172A] shadow-xs'
                              : 'text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          코디 {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {recommendation.garments.map((item) => (
                  <article
                    key={item.category}
                    className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#94A3B8] transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#2563EB]">
                          {item.category}
                        </span>
                        <GarmentIllustration
                          type={item.visual}
                          className="w-10 h-10 text-[#334155]"
                        />
                      </div>

                      <h3 className="font-display text-[15px] font-semibold text-[#0F172A] leading-snug">
                        {item.title}
                      </h3>

                      <p className="text-xs text-[#475569] leading-relaxed">
                        {item.detail}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#F1F5F9] space-y-1.5 text-xs">
                      <div className="text-[#0F172A] font-medium">
                        소재 · {item.material}
                      </div>
                      <div className="text-[#64748B] leading-relaxed">
                        {item.reason}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Hourly Weather Curve + Morning / Midday / Evening Strategy */}
            <section id="hourly" aria-label="시간대별 기온 변화 및 레이어링 전략" className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-8">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0F172A]">
                    시간대별 기온 및 옷차림 변화
                  </h2>
                  <p className="text-sm text-[#475569] mt-1">
                    시간 블록을 클릭하면 해당 시각의 기온, 체감온도, 강수확률 및 풍속을 확인할 수 있습니다.
                  </p>
                </div>
                <span className="font-mono-tabular text-xs text-[#64748B]">
                  {selectedDay.date}
                </span>
              </div>

              <HourlyChart hourly={selectedDay.hourly} />

              {/* Morning / Afternoon / Evening 3-column guidance */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-[#E2E8F0]">
                {recommendation.timeAdvice.map((advice) => (
                  <div key={advice.period} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F172A]">{advice.period}</span>
                      <span className="font-mono-tabular text-xs font-semibold text-[#2563EB]">
                        {advice.tempRange}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {advice.guidance}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* 8-Tier Temperature Wardrobe Reference Table */}
        <section id="guide" aria-label="기온별 옷차림 기준표" className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E2E8F0] flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                기온별 표준 옷차림 가이드
              </h2>
              <p className="text-sm text-[#475569] mt-0.5">
                선택한 날짜의 체감온도에 해당하는 구간이 강조 표시됩니다.
              </p>
            </div>
            {recommendation && (
              <span className="text-xs font-mono-tabular font-semibold text-[#2563EB]">
                현재 기준 구간: {recommendation.tempBand}
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="py-3 px-6 whitespace-nowrap">기온 구간</th>
                  <th className="py-3 px-4 whitespace-nowrap">스타일 구분</th>
                  <th className="py-3 px-4">대표 추천 의상</th>
                  <th className="py-3 px-6">소재 및 레이어링 팁</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {TEMPERATURE_TIER_GUIDE.map((tier, idx) => {
                  const isCurrent = recommendation?.activeTierIndex === idx;
                  return (
                    <tr
                      key={tier.rangeLabel}
                      className={isCurrent ? 'bg-[#EFF6FF]/75' : 'hover:bg-[#F8FAFC] transition-colors'}
                    >
                      <td className="py-3.5 px-6 font-mono-tabular font-semibold whitespace-nowrap text-[#0F172A]">
                        <span>{tier.rangeLabel}</span>
                        {isCurrent && (
                          <span className="ml-2 text-xs font-sans font-semibold text-[#2563EB]">
                            · 해당 구간
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                        {tier.title}
                      </td>
                      <td className="py-3.5 px-4 text-[#334155]">
                        {tier.items}
                      </td>
                      <td className="py-3.5 px-6 text-xs sm:text-sm text-[#475569]">
                        {tier.fabricTip}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white mt-12">
        <div className="max-w-[1200px] mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <div>
            오늘의 착장 · Open-Meteo 실시간 기상 API 기반 일일 의상 추천
          </div>
          {weather && (
            <div className="font-mono-tabular">
              표준시 {weather.timezone} · 기준일 {selectedDay?.date}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
