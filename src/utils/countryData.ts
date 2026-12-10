import { CountryOption } from '../types';

export const COUNTRIES: CountryOption[] = [
  {
    code: 'us',
    name: 'United States',
    flag: '🇺🇸',
    currency: 'USD',
    currencySymbol: '$',
    googleDomain: 'google.com',
    marketShare: '88.4%',
    volumeMultiplier: 1.0,
    cpcMultiplier: 1.0,
  },
  {
    code: 'gb',
    name: 'United Kingdom',
    flag: '🇬🇧',
    currency: 'GBP',
    currencySymbol: '£',
    googleDomain: 'google.co.uk',
    marketShare: '91.2%',
    volumeMultiplier: 0.32,
    cpcMultiplier: 0.95,
  },
  {
    code: 'ca',
    name: 'Canada',
    flag: '🇨🇦',
    currency: 'CAD',
    currencySymbol: 'CA$',
    googleDomain: 'google.ca',
    marketShare: '92.0%',
    volumeMultiplier: 0.18,
    cpcMultiplier: 0.85,
  },
  {
    code: 'au',
    name: 'Australia',
    flag: '🇦🇺',
    currency: 'AUD',
    currencySymbol: 'A$',
    googleDomain: 'google.com.au',
    marketShare: '93.5%',
    volumeMultiplier: 0.14,
    cpcMultiplier: 0.98,
  },
  {
    code: 'de',
    name: 'Germany',
    flag: '🇩🇪',
    currency: 'EUR',
    currencySymbol: '€',
    googleDomain: 'google.de',
    marketShare: '89.6%',
    volumeMultiplier: 0.28,
    cpcMultiplier: 0.82,
  },
  {
    code: 'fr',
    name: 'France',
    flag: '🇫🇷',
    currency: 'EUR',
    currencySymbol: '€',
    googleDomain: 'google.fr',
    marketShare: '90.8%',
    volumeMultiplier: 0.22,
    cpcMultiplier: 0.74,
  },
  {
    code: 'in',
    name: 'India',
    flag: '🇮🇳',
    currency: 'INR',
    currencySymbol: '₹',
    googleDomain: 'google.co.in',
    marketShare: '98.5%',
    volumeMultiplier: 0.85,
    cpcMultiplier: 0.18,
  },
  {
    code: 'br',
    name: 'Brazil',
    flag: '🇧🇷',
    currency: 'BRL',
    currencySymbol: 'R$',
    googleDomain: 'google.com.br',
    marketShare: '96.4%',
    volumeMultiplier: 0.26,
    cpcMultiplier: 0.35,
  },
  {
    code: 'es',
    name: 'Spain',
    flag: '🇪🇸',
    currency: 'EUR',
    currencySymbol: '€',
    googleDomain: 'google.es',
    marketShare: '94.2%',
    volumeMultiplier: 0.15,
    cpcMultiplier: 0.65,
  },
  {
    code: 'it',
    name: 'Italy',
    flag: '🇮🇹',
    currency: 'EUR',
    currencySymbol: '€',
    googleDomain: 'google.it',
    marketShare: '93.8%',
    volumeMultiplier: 0.17,
    cpcMultiplier: 0.68,
  },
  {
    code: 'nl',
    name: 'Netherlands',
    flag: '🇳🇱',
    currency: 'EUR',
    currencySymbol: '€',
    googleDomain: 'google.nl',
    marketShare: '92.1%',
    volumeMultiplier: 0.09,
    cpcMultiplier: 0.88,
  },
  {
    code: 'sg',
    name: 'Singapore',
    flag: '🇸🇬',
    currency: 'SGD',
    currencySymbol: 'S$',
    googleDomain: 'google.com.sg',
    marketShare: '95.1%',
    volumeMultiplier: 0.06,
    cpcMultiplier: 1.15,
  },
  {
    code: 'ae',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    currency: 'AED',
    currencySymbol: 'AED',
    googleDomain: 'google.ae',
    marketShare: '94.8%',
    volumeMultiplier: 0.07,
    cpcMultiplier: 1.30,
  },
  {
    code: 'pk',
    name: 'Pakistan',
    flag: '🇵🇰',
    currency: 'PKR',
    currencySymbol: 'Rs',
    googleDomain: 'google.com.pk',
    marketShare: '98.9%',
    volumeMultiplier: 0.24,
    cpcMultiplier: 0.14,
  },
];

export const DEFAULT_COUNTRY = COUNTRIES[0]; // US

export function getCountryByCode(code: string): CountryOption {
  const match = COUNTRIES.find((c) => c.code.toLowerCase() === (code || '').toLowerCase());
  return match || DEFAULT_COUNTRY;
}

export function formatSearchVolume(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  return num.toLocaleString();
}

export function getKdColorBadge(kd: number): {
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  barColor: string;
  rating: 'Very Easy' | 'Easy' | 'Possible' | 'Hard' | 'Very Hard';
  description: string;
} {
  if (kd <= 14) {
    return {
      badgeBg: 'bg-emerald-500/10',
      badgeText: 'text-emerald-700 dark:text-emerald-400',
      badgeBorder: 'border-emerald-500/30',
      barColor: 'bg-emerald-500',
      rating: 'Very Easy',
      description: 'Lower estimated backlink competition; well-structured content can compete effectively.',
    };
  }
  if (kd <= 29) {
    return {
      badgeBg: 'bg-teal-500/10',
      badgeText: 'text-teal-700 dark:text-teal-400',
      badgeBorder: 'border-teal-500/30',
      barColor: 'bg-teal-500',
      rating: 'Easy',
      description: 'You will need well-structured content and some internal/backlinks.',
    };
  }
  if (kd <= 49) {
    return {
      badgeBg: 'bg-amber-500/10',
      badgeText: 'text-amber-700 dark:text-amber-400',
      badgeBorder: 'border-amber-500/30',
      barColor: 'bg-amber-500',
      rating: 'Possible',
      description: 'You will need high DR/authority and several quality backlinks to rank.',
    };
  }
  if (kd <= 69) {
    return {
      badgeBg: 'bg-orange-500/10',
      badgeText: 'text-orange-700 dark:text-orange-400',
      badgeBorder: 'border-orange-500/30',
      barColor: 'bg-orange-500',
      rating: 'Hard',
      description: 'Competitive search landscape. Strong domain rating and 40+ backlinks needed.',
    };
  }
  return {
    badgeBg: 'bg-rose-500/10',
    badgeText: 'text-rose-700 dark:text-rose-400',
    badgeBorder: 'border-rose-500/30',
    barColor: 'bg-rose-500',
    rating: 'Very Hard',
    description: 'Extremely competitive. Dominated by household brands and DR 85+ portals.',
  };
}

export function getIntentBadge(intent: 'Informational' | 'Commercial' | 'Transactional' | 'Navigational') {
  switch (intent) {
    case 'Informational':
      return {
        code: 'I',
        label: 'Informational',
        bg: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        dot: 'bg-sky-500',
      };
    case 'Commercial':
      return {
        code: 'C',
        label: 'Commercial',
        bg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        dot: 'bg-amber-500',
      };
    case 'Transactional':
      return {
        code: 'T',
        label: 'Transactional',
        bg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        dot: 'bg-emerald-500',
      };
    case 'Navigational':
      return {
        code: 'N',
        label: 'Navigational',
        bg: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
        dot: 'bg-purple-500',
      };
    default:
      return {
        code: 'I',
        label: 'Informational',
        bg: 'bg-surface-2 text-text-muted border-border',
        dot: 'bg-text-muted',
      };
  }
}
