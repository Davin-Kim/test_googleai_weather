import { useMemo, useState } from 'react';
import type { HourlyForecast } from '../types/weather';
import { WeatherGlyph } from './GarmentIllustration';
import { describeWeatherCode } from '../services/weatherApi';
import { Droplets, Wind } from 'lucide-react';

interface HourlyChartProps {
  hourly: HourlyForecast[];
}

export function HourlyChart({ hourly }: HourlyChartProps) {
  const slots = useMemo(() => {
    if (!hourly || hourly.length === 0) return [];
    // Sample every 3 hours (00, 03, 06, 09, 12, 15, 18, 21)
    return hourly.filter((_, idx) => idx % 3 === 0).slice(0, 8);
  }, [hourly]);

  const [selectedIdx, setSelectedIdx] = useState<number>(4); // default 12시

  const activeSlot = slots[Math.min(selectedIdx, Math.max(0, slots.length - 1))];

  const svgGeometry = useMemo(() => {
    if (slots.length === 0) return null;
    const width = 760;
    const height = 140;
    const padX = 44;
    const padTop = 28;
    const padBottom = 26;

    const temps = slots.map((s) => s.temperature);
    const minT = Math.min(...temps);
    const maxT = Math.max(...temps);
    const range = Math.max(4, maxT - minT);

    const points = slots.map((s, idx) => {
      const x = padX + (idx * (width - padX * 2)) / Math.max(1, slots.length - 1);
      const norm = (s.temperature - minT) / range;
      const y = height - padBottom - norm * (height - padTop - padBottom);
      return { x, y, slot: s };
    });

    const linePath = points
      .map((p, i) => {
        if (i === 0) return `M ${p.x} ${p.y}`;
        const prev = points[i - 1];
        const cx = (prev.x + p.x) / 2;
        return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
      })
      .join(' ');

    const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padBottom} L ${points[0].x} ${height - padBottom} Z`;

    return { width, height, points, linePath, areaPath };
  }, [slots]);

  if (slots.length === 0 || !svgGeometry || !activeSlot) {
    return (
      <div className="py-8 text-center text-sm text-[#64748B]">
        시간별 예보 데이터를 불러올 수 없습니다.
      </div>
    );
  }

  const activeCond = describeWeatherCode(activeSlot.weatherCode);

  return (
    <div className="space-y-6">
      {/* Interactive SVG Curve */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[640px]">
          <svg
            viewBox={`0 0 ${svgGeometry.width} ${svgGeometry.height}`}
            className="w-full h-36 overflow-visible"
            role="img"
            aria-label="시간대별 기온 변화 그래프"
          >
            <defs>
              <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            <path d={svgGeometry.areaPath} fill="url(#tempAreaGrad)" />
            <path
              d={svgGeometry.linePath}
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.25"
              strokeLinecap="round"
            />

            {svgGeometry.points.map((pt, idx) => {
              const isSelected = idx === Math.min(selectedIdx, slots.length - 1);
              return (
                <g
                  key={pt.slot.time}
                  onClick={() => setSelectedIdx(idx)}
                  className="cursor-pointer"
                >
                  <line
                    x1={pt.x}
                    y1={pt.y}
                    x2={pt.x}
                    y2={svgGeometry.height - 20}
                    stroke={isSelected ? '#2563EB' : '#E2E8F0'}
                    strokeWidth={isSelected ? '1.5' : '1'}
                    strokeDasharray={isSelected ? undefined : '2 3'}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 5.5 : 3.5}
                    fill={isSelected ? '#2563EB' : '#FFFFFF'}
                    stroke="#2563EB"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 11}
                    textAnchor="middle"
                    className="fill-[#0F172A] text-[12px] font-semibold"
                    style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {pt.slot.temperature}°
                  </text>
                </g>
              );
            })}
          </svg>

          {/* 8-column hourly clickable buttons */}
          <div className="grid grid-cols-8 gap-2 mt-1">
            {slots.map((slot, idx) => {
              const isSelected = idx === Math.min(selectedIdx, slots.length - 1);
              return (
                <button
                  key={slot.time}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex flex-col items-center py-2.5 px-2 rounded-lg border text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    isSelected
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#94A3B8]'
                  }`}
                >
                  <span className={`font-mono-tabular text-xs font-medium ${isSelected ? 'text-[#CBD5E1]' : 'text-[#64748B]'}`}>
                    {slot.hourLabel}
                  </span>
                  <div className="my-1.5">
                    <WeatherGlyph
                      code={slot.weatherCode}
                      className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-[#334155]'}`}
                    />
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold">
                    {slot.precipitationProbability}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Hour Detail Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E2E8F0] text-sm">
        <div className="flex items-center gap-3">
          <WeatherGlyph code={activeSlot.weatherCode} className="w-5 h-5 text-[#2563EB]" />
          <span className="font-semibold text-[#0F172A] font-mono-tabular">{activeSlot.hourLabel} 상세 기상</span>
          <span className="text-[#94A3B8]" aria-hidden="true">·</span>
          <span className="text-[#475569]">{activeCond.label}</span>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm text-[#475569]">
          <span>
            기온 <strong className="font-mono-tabular text-[#0F172A]">{activeSlot.temperature}°C</strong>
          </span>
          <span>
            체감 <strong className="font-mono-tabular text-[#0F172A]">{activeSlot.apparentTemperature}°C</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5 text-[#2563EB]" />
            강수확률 <strong className="font-mono-tabular text-[#0F172A]">{activeSlot.precipitationProbability}%</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Wind className="w-3.5 h-3.5 text-[#64748B]" />
            풍속 <strong className="font-mono-tabular text-[#0F172A]">{activeSlot.windSpeed} km/h</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
