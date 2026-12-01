import type { GarmentVisualType } from '../types/weather';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
} from 'lucide-react';
import { describeWeatherCode } from '../services/weatherApi';

export function WeatherGlyph({
  code,
  className = 'w-5 h-5',
}: {
  code: number;
  className?: string;
}) {
  const { kind } = describeWeatherCode(code);
  switch (kind) {
    case 'clear':
      return <Sun className={className} strokeWidth={1.75} />;
    case 'partly-cloudy':
      return <CloudSun className={className} strokeWidth={1.75} />;
    case 'cloudy':
      return <Cloud className={className} strokeWidth={1.75} />;
    case 'fog':
      return <CloudFog className={className} strokeWidth={1.75} />;
    case 'drizzle':
      return <CloudDrizzle className={className} strokeWidth={1.75} />;
    case 'rain':
      return <CloudRain className={className} strokeWidth={1.75} />;
    case 'snow':
      return <CloudSnow className={className} strokeWidth={1.75} />;
    case 'thunder':
      return <CloudLightning className={className} strokeWidth={1.75} />;
  }
}

export function GarmentIllustration({
  type,
  className = 'w-12 h-12',
}: {
  type: GarmentVisualType;
  className?: string;
}) {
  const stroke = 'currentColor';
  const common = {
    viewBox: '0 0 64 64',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className,
    'aria-hidden': true as const,
  };

  switch (type) {
    case 'puffer':
      return (
        <svg {...common}>
          <path
            d="M22 10L12 18L8 40L16 42L19 25V54H45V25L48 42L56 40L52 18L42 10C40 13 36 15 32 15C28 15 24 13 22 10Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M32 15V54" stroke={stroke} strokeWidth="1.5" />
          <path d="M19 26H45M19 36H45M19 45H45" stroke={stroke} strokeWidth="1.25" strokeDasharray="2 2" />
        </svg>
      );
    case 'coat':
      return (
        <svg {...common}>
          <path
            d="M23 9L13 17L9 43L16 44L19 24V55H45V24L48 44L55 43L51 17L41 9L32 19L23 9Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M23 9L27 22L32 19L37 22L41 9" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M32 19V55" stroke={stroke} strokeWidth="1.5" />
          <circle cx="35.5" cy="30" r="1.2" fill={stroke} />
          <circle cx="35.5" cy="38" r="1.2" fill={stroke} />
        </svg>
      );
    case 'trench':
      return (
        <svg {...common}>
          <path
            d="M23 9L13 17L9 44L16 45L19 25V55H45V25L48 45L55 44L51 17L41 9L32 18L23 9Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M19 33H45" stroke={stroke} strokeWidth="1.75" />
          <rect x="29" y="30.5" width="6" height="5" rx="1" stroke={stroke} strokeWidth="1.4" />
          <path d="M32 18V55" stroke={stroke} strokeWidth="1.25" />
        </svg>
      );
    case 'jacket':
      return (
        <svg {...common}>
          <path
            d="M22 12L12 18L9 40L16 42L19 25V50H45V25L48 42L55 40L52 18L42 12L37 16H27L22 12Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M32 16V50" stroke={stroke} strokeWidth="1.5" />
          <rect x="22" y="27" width="6" height="6" stroke={stroke} strokeWidth="1.3" />
          <rect x="36" y="27" width="6" height="6" stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'cardigan':
      return (
        <svg {...common}>
          <path
            d="M24 12L13 19L10 42L17 43L20 26V52H44V26L47 43L54 42L51 19L40 12L32 28L24 12Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M32 28V52" stroke={stroke} strokeWidth="1.5" />
          <circle cx="32" cy="34" r="1.2" fill={stroke} />
          <circle cx="32" cy="41" r="1.2" fill={stroke} />
          <circle cx="32" cy="48" r="1.2" fill={stroke} />
        </svg>
      );
    case 'knit':
      return (
        <svg {...common}>
          <path
            d="M23 13C25 16 28 17 32 17C36 17 39 16 41 13L52 19L55 43L48 44L45 26V51H19V26L16 44L9 43L12 19L23 13Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M19 47H45" stroke={stroke} strokeWidth="1.4" />
          <path d="M23 13C26 11 38 11 41 13" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    case 'shirt':
      return (
        <svg {...common}>
          <path
            d="M24 11L13 18L10 42L17 43L20 26V52H44V26L47 43L54 42L51 18L40 11L32 17L24 11Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M24 11L28 19L32 17L36 19L40 11" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M32 17V52" stroke={stroke} strokeWidth="1.35" />
        </svg>
      );
    case 'tee':
      return (
        <svg {...common}>
          <path
            d="M23 14C25 17 28 19 32 19C36 19 39 17 41 14L53 20L49 30L44 28V51H20V28L15 30L11 20L23 14Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'trousers':
      return (
        <svg {...common}>
          <path
            d="M19 10H45L48 54H36L32 28L28 54H16L19 10Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M19 15H45" stroke={stroke} strokeWidth="1.4" />
          <path d="M32 15V24" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'denim':
      return (
        <svg {...common}>
          <path
            d="M19 10H45L47 54H35.5L32 29L28.5 54H17L19 10Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M19 15H45" stroke={stroke} strokeWidth="1.4" />
          <path d="M20 21C23 21 25 19 26 15M44 21C41 21 39 19 38 15" stroke={stroke} strokeWidth="1.3" />
          <path d="M32 15V25" stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'shorts':
      return (
        <svg {...common}>
          <path
            d="M18 14H46L50 42H35L32 30L29 42H14L18 14Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M18 19H46" stroke={stroke} strokeWidth="1.4" />
          <path d="M32 19V27" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'boots':
      return (
        <svg {...common}>
          <path
            d="M20 14H36V36L48 41C51 42 52 45 52 48H18V14H20Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M18 44H52" stroke={stroke} strokeWidth="1.5" />
          <rect x="25" y="20" width="5" height="12" rx="2.5" stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'sneakers':
      return (
        <svg {...common}>
          <path
            d="M12 36L16 24L24 27L32 22L44 33C49 34 52 37 52 41V44H12V36Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M12 40H52" stroke={stroke} strokeWidth="1.5" />
          <path d="M30 27L34 25M34 30L38 28" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'loafers':
      return (
        <svg {...common}>
          <path
            d="M12 37C12 30 18 25 26 25L35 32L48 34C51 35 53 38 53 42H12V37Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M12 42H53V45H12V42Z" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M27 32H37" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'sandals':
      return (
        <svg {...common}>
          <path d="M12 41H52V45H12V41Z" stroke={stroke} strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M20 41C21 31 28 28 34 32L39 41" stroke={stroke} strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M32 41C34 33 41 33 44 41" stroke={stroke} strokeWidth="1.75" strokeLinejoin="round" />
        </svg>
      );
    case 'umbrella':
      return (
        <svg {...common}>
          <path
            d="M12 31C12 19.954 20.954 11 32 11C43.046 11 52 19.954 52 31H12Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M32 11V48C32 51.314 29.314 54 26 54C23.5 54 21.5 52.2 21 50" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" />
          <path d="M32 8V11" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'scarf':
      return (
        <svg {...common}>
          <rect x="18" y="13" width="28" height="12" rx="6" stroke={stroke} strokeWidth="1.75" />
          <path d="M22 25V50L28 47L32 50V25" stroke={stroke} strokeWidth="1.75" strokeLinejoin="round" />
          <path d="M36 25V44L41 42L44 44V25" stroke={stroke} strokeWidth="1.75" strokeLinejoin="round" />
        </svg>
      );
    case 'sunglasses':
      return (
        <svg {...common}>
          <rect x="10" y="25" width="18" height="14" rx="4" stroke={stroke} strokeWidth="1.75" />
          <rect x="36" y="25" width="18" height="14" rx="4" stroke={stroke} strokeWidth="1.75" />
          <path d="M28 29C30 27 34 27 36 29" stroke={stroke} strokeWidth="1.75" />
          <path d="M10 27L16 17M54 27L48 17" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case 'vest':
      return (
        <svg {...common}>
          <path
            d="M23 11L17 15V30L19 52H45L47 30V15L41 11L32 21L23 11Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M32 21V52" stroke={stroke} strokeWidth="1.5" />
          <path d="M18 33H46M18 42H46" stroke={stroke} strokeWidth="1.25" strokeDasharray="2 2" />
        </svg>
      );
    case 'hoodie':
      return (
        <svg {...common}>
          <path
            d="M22 14C22 9 27 8 32 8C37 8 42 9 42 14L52 20L55 43L48 44L45 27V52H19V27L16 44L9 43L12 20L22 14Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M24 14C26 18 38 18 40 14" stroke={stroke} strokeWidth="1.4" />
          <path d="M24 38H40L42 47H22L24 38Z" stroke={stroke} strokeWidth="1.35" strokeLinejoin="round" />
        </svg>
      );
    case 'cap':
      return (
        <svg {...common}>
          <path
            d="M14 36C14 23 22 16 32 16C42 16 50 23 50 36H14Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M14 36H56C54 41 47 43 38 42L14 36Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M32 16V36" stroke={stroke} strokeWidth="1.25" strokeDasharray="2 2" />
        </svg>
      );
    case 'bag':
      return (
        <svg {...common}>
          <rect x="16" y="23" width="32" height="29" rx="3" stroke={stroke} strokeWidth="1.75" />
          <path d="M24 23V18C24 13.5 27.5 11 32 11C36.5 11 40 13.5 40 18V23" stroke={stroke} strokeWidth="1.75" />
          <path d="M16 32H48" stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'gloves':
      return (
        <svg {...common}>
          <path
            d="M22 48V28C22 25 25 25 25 28V16C25 14 28 14 28 16V26V13C28 11 31 11 31 13V26V14C31 12 34 12 34 14V26V18C34 16 37 16 37 18V33L42 29C44 27 46 29 44 32L37 44V48H22Z"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M22 44H37" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
  }
}
