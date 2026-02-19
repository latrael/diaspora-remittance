/** Mock mobile money providers for North Africa corridors */

export interface MobileMoneyProvider {
  id: string;
  name: string;
  countries: string[]; // ISO country codes
  logo: string; // Emoji placeholder
}

export interface Country {
  code: string;
  name: string;
  flag: string;
  currency: string;
  currencySymbol: string;
  exchangeRate: number; // 1 USD = X local currency (mock)
}

// Source regions (display only — sender is in one of these)
export const SOURCE_REGIONS = [
  { code: "US", name: "United States", flag: "🇺🇸" },
  { code: "FR", name: "France",        flag: "🇫🇷" },
  { code: "DE", name: "Germany",       flag: "🇩🇪" },
  { code: "GB", name: "United Kingdom",flag: "🇬🇧" },
  { code: "CA", name: "Canada",        flag: "🇨🇦" },
];

// Algeria first — primary demo corridor
export const COUNTRIES: Country[] = [
  { code: "DZ", name: "Algeria", flag: "🇩🇿", currency: "DZD", currencySymbol: "DA", exchangeRate: 134.5 },
  { code: "MA", name: "Morocco", flag: "🇲🇦", currency: "MAD", currencySymbol: "MAD", exchangeRate: 10.05 },
  { code: "TN", name: "Tunisia", flag: "🇹🇳", currency: "TND", currencySymbol: "DT",  exchangeRate: 3.12 },
  { code: "EG", name: "Egypt",   flag: "🇪🇬", currency: "EGP", currencySymbol: "EGP", exchangeRate: 30.9 },
  { code: "SN", name: "Senegal", flag: "🇸🇳", currency: "XOF", currencySymbol: "CFA", exchangeRate: 605.0 },
];

export const MOBILE_MONEY_PROVIDERS: MobileMoneyProvider[] = [
  // Algeria
  { id: "baridimob", name: "BaridiMob",    countries: ["DZ"],       logo: "🟢" },
  { id: "ccp",      name: "CCP (Algérie Poste)", countries: ["DZ"], logo: "🏛️" },
  // Morocco
  { id: "orange",   name: "Orange Money", countries: ["MA", "TN", "SN"], logo: "🟠" },
  { id: "cih",      name: "CIH Mobile",   countries: ["MA"],        logo: "🏦" },
  { id: "wafacash", name: "Wafacash",     countries: ["MA"],        logo: "💸" },
  // Others
  { id: "moov",     name: "Moov Money",   countries: ["TN"],        logo: "🔵" },
  { id: "mtn",      name: "MTN Mobile Money", countries: ["EG"],    logo: "🟡" },
  { id: "wave",     name: "Wave",         countries: ["SN"],        logo: "🌊" },
];

export function getProvidersForCountry(countryCode: string): MobileMoneyProvider[] {
  return MOBILE_MONEY_PROVIDERS.filter((p) => p.countries.includes(countryCode));
}

export function getCountry(code: string): Country | undefined {
  return COUNTRIES.find((c) => c.code === code);
}

/** Default demo LP address — set your actual demo LP here or fetch from contract events */
export const DEMO_LP_ADDRESS = "0x0000000000000000000000000000000000000000" as `0x${string}`;
