// Auto-generated from dr5hn/countries-states-cities-database
// Contains all 245 allowed global countries (Pakistan & OFAC sanctioned countries excluded).

export interface CountryOption {
  iso2: string;
  name: string;
  dialCode: string;
  flag: string;
  currency: string;
  symbol: string;
  minDigits: number;
  maxDigits: number;
}

export const BLOCKED_COUNTRY_ISO2 = new Set<string>(['PK', 'KP', 'IR', 'SY', 'CU']);
export const BLOCKED_DIAL_CODES = new Set<string>(['+92', '+850', '+98', '+963', '+53']);

export const ALLOWED_COUNTRIES: CountryOption[] = [
  {
    "iso2": "IN",
    "name": "India",
    "dialCode": "+91",
    "flag": "🇮🇳",
    "currency": "INR",
    "symbol": "₹",
    "minDigits": 10,
    "maxDigits": 10
  },
  {
    "iso2": "AE",
    "name": "United Arab Emirates",
    "dialCode": "+971",
    "flag": "🇦🇪",
    "currency": "AED",
    "symbol": "إ.د",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "SA",
    "name": "Saudi Arabia",
    "dialCode": "+966",
    "flag": "🇸🇦",
    "currency": "SAR",
    "symbol": "﷼",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "QA",
    "name": "Qatar",
    "dialCode": "+974",
    "flag": "🇶🇦",
    "currency": "QAR",
    "symbol": "ق.ر",
    "minDigits": 8,
    "maxDigits": 8
  },
  {
    "iso2": "KW",
    "name": "Kuwait",
    "dialCode": "+965",
    "flag": "🇰🇼",
    "currency": "KWD",
    "symbol": "ك.د",
    "minDigits": 8,
    "maxDigits": 8
  },
  {
    "iso2": "OM",
    "name": "Oman",
    "dialCode": "+968",
    "flag": "🇴🇲",
    "currency": "OMR",
    "symbol": ".ع.ر",
    "minDigits": 8,
    "maxDigits": 8
  },
  {
    "iso2": "BH",
    "name": "Bahrain",
    "dialCode": "+973",
    "flag": "🇧🇭",
    "currency": "BHD",
    "symbol": ".د.ب",
    "minDigits": 8,
    "maxDigits": 8
  },
  {
    "iso2": "GB",
    "name": "United Kingdom",
    "dialCode": "+44",
    "flag": "🇬🇧",
    "currency": "GBP",
    "symbol": "£",
    "minDigits": 10,
    "maxDigits": 10
  },
  {
    "iso2": "US",
    "name": "United States",
    "dialCode": "+1",
    "flag": "🇺🇸",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 10,
    "maxDigits": 10
  },
  {
    "iso2": "CA",
    "name": "Canada",
    "dialCode": "+1",
    "flag": "🇨🇦",
    "currency": "CAD",
    "symbol": "$",
    "minDigits": 10,
    "maxDigits": 10
  },
  {
    "iso2": "AU",
    "name": "Australia",
    "dialCode": "+61",
    "flag": "🇦🇺",
    "currency": "AUD",
    "symbol": "$",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "SG",
    "name": "Singapore",
    "dialCode": "+65",
    "flag": "🇸🇬",
    "currency": "SGD",
    "symbol": "$",
    "minDigits": 8,
    "maxDigits": 8
  },
  {
    "iso2": "MY",
    "name": "Malaysia",
    "dialCode": "+60",
    "flag": "🇲🇾",
    "currency": "MYR",
    "symbol": "RM",
    "minDigits": 9,
    "maxDigits": 10
  },
  {
    "iso2": "DE",
    "name": "Germany",
    "dialCode": "+49",
    "flag": "🇩🇪",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 10,
    "maxDigits": 11
  },
  {
    "iso2": "FR",
    "name": "France",
    "dialCode": "+33",
    "flag": "🇫🇷",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "NL",
    "name": "Netherlands",
    "dialCode": "+31",
    "flag": "🇳🇱",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "ZA",
    "name": "South Africa",
    "dialCode": "+27",
    "flag": "🇿🇦",
    "currency": "ZAR",
    "symbol": "R",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "NZ",
    "name": "New Zealand",
    "dialCode": "+64",
    "flag": "🇳🇿",
    "currency": "NZD",
    "symbol": "$",
    "minDigits": 8,
    "maxDigits": 10
  },
  {
    "iso2": "IE",
    "name": "Ireland",
    "dialCode": "+353",
    "flag": "🇮🇪",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "TR",
    "name": "Turkey",
    "dialCode": "+90",
    "flag": "🇹🇷",
    "currency": "TRY",
    "symbol": "₺",
    "minDigits": 10,
    "maxDigits": 10
  },
  {
    "iso2": "AF",
    "name": "Afghanistan",
    "dialCode": "+93",
    "flag": "🇦🇫",
    "currency": "AFN",
    "symbol": "؋",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AX",
    "name": "Aland Islands",
    "dialCode": "+358",
    "flag": "🇦🇽",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AL",
    "name": "Albania",
    "dialCode": "+355",
    "flag": "🇦🇱",
    "currency": "ALL",
    "symbol": "Lek",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "DZ",
    "name": "Algeria",
    "dialCode": "+213",
    "flag": "🇩🇿",
    "currency": "DZD",
    "symbol": "دج",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AS",
    "name": "American Samoa",
    "dialCode": "+1",
    "flag": "🇦🇸",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AD",
    "name": "Andorra",
    "dialCode": "+376",
    "flag": "🇦🇩",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AO",
    "name": "Angola",
    "dialCode": "+244",
    "flag": "🇦🇴",
    "currency": "AOA",
    "symbol": "Kz",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AI",
    "name": "Anguilla",
    "dialCode": "+1",
    "flag": "🇦🇮",
    "currency": "XCD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AQ",
    "name": "Antarctica",
    "dialCode": "+672",
    "flag": "🇦🇶",
    "currency": "AAD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AG",
    "name": "Antigua and Barbuda",
    "dialCode": "+1",
    "flag": "🇦🇬",
    "currency": "XCD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AR",
    "name": "Argentina",
    "dialCode": "+54",
    "flag": "🇦🇷",
    "currency": "ARS",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AM",
    "name": "Armenia",
    "dialCode": "+374",
    "flag": "🇦🇲",
    "currency": "AMD",
    "symbol": "֏",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AW",
    "name": "Aruba",
    "dialCode": "+297",
    "flag": "🇦🇼",
    "currency": "AWG",
    "symbol": "ƒ",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AT",
    "name": "Austria",
    "dialCode": "+43",
    "flag": "🇦🇹",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "AZ",
    "name": "Azerbaijan",
    "dialCode": "+994",
    "flag": "🇦🇿",
    "currency": "AZN",
    "symbol": "m",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BD",
    "name": "Bangladesh",
    "dialCode": "+880",
    "flag": "🇧🇩",
    "currency": "BDT",
    "symbol": "৳",
    "minDigits": 10,
    "maxDigits": 10
  },
  {
    "iso2": "BB",
    "name": "Barbados",
    "dialCode": "+1",
    "flag": "🇧🇧",
    "currency": "BBD",
    "symbol": "Bds$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BY",
    "name": "Belarus",
    "dialCode": "+375",
    "flag": "🇧🇾",
    "currency": "BYN",
    "symbol": "Br",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BE",
    "name": "Belgium",
    "dialCode": "+32",
    "flag": "🇧🇪",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BZ",
    "name": "Belize",
    "dialCode": "+501",
    "flag": "🇧🇿",
    "currency": "BZD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BJ",
    "name": "Benin",
    "dialCode": "+229",
    "flag": "🇧🇯",
    "currency": "XOF",
    "symbol": "CFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BM",
    "name": "Bermuda",
    "dialCode": "+1",
    "flag": "🇧🇲",
    "currency": "BMD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BT",
    "name": "Bhutan",
    "dialCode": "+975",
    "flag": "🇧🇹",
    "currency": "BTN",
    "symbol": "Nu.",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BO",
    "name": "Bolivia",
    "dialCode": "+591",
    "flag": "🇧🇴",
    "currency": "BOB",
    "symbol": "Bs.",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BQ",
    "name": "Bonaire, Sint Eustatius and Saba",
    "dialCode": "+599",
    "flag": "🇧🇶",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BA",
    "name": "Bosnia and Herzegovina",
    "dialCode": "+387",
    "flag": "🇧🇦",
    "currency": "BAM",
    "symbol": "KM",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BW",
    "name": "Botswana",
    "dialCode": "+267",
    "flag": "🇧🇼",
    "currency": "BWP",
    "symbol": "P",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BV",
    "name": "Bouvet Island",
    "dialCode": "+0055",
    "flag": "🇧🇻",
    "currency": "NOK",
    "symbol": "ko",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BR",
    "name": "Brazil",
    "dialCode": "+55",
    "flag": "🇧🇷",
    "currency": "BRL",
    "symbol": "R$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "IO",
    "name": "British Indian Ocean Territory",
    "dialCode": "+246",
    "flag": "🇮🇴",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BN",
    "name": "Brunei",
    "dialCode": "+673",
    "flag": "🇧🇳",
    "currency": "BND",
    "symbol": "B$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BG",
    "name": "Bulgaria",
    "dialCode": "+359",
    "flag": "🇧🇬",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BF",
    "name": "Burkina Faso",
    "dialCode": "+226",
    "flag": "🇧🇫",
    "currency": "XOF",
    "symbol": "CFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BI",
    "name": "Burundi",
    "dialCode": "+257",
    "flag": "🇧🇮",
    "currency": "BIF",
    "symbol": "FBu",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "KH",
    "name": "Cambodia",
    "dialCode": "+855",
    "flag": "🇰🇭",
    "currency": "KHR",
    "symbol": "KHR",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CM",
    "name": "Cameroon",
    "dialCode": "+237",
    "flag": "🇨🇲",
    "currency": "XAF",
    "symbol": "FCFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CV",
    "name": "Cape Verde",
    "dialCode": "+238",
    "flag": "🇨🇻",
    "currency": "CVE",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "KY",
    "name": "Cayman Islands",
    "dialCode": "+1",
    "flag": "🇰🇾",
    "currency": "KYD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CF",
    "name": "Central African Republic",
    "dialCode": "+236",
    "flag": "🇨🇫",
    "currency": "XAF",
    "symbol": "FCFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TD",
    "name": "Chad",
    "dialCode": "+235",
    "flag": "🇹🇩",
    "currency": "XAF",
    "symbol": "FCFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CL",
    "name": "Chile",
    "dialCode": "+56",
    "flag": "🇨🇱",
    "currency": "CLP",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CN",
    "name": "China",
    "dialCode": "+86",
    "flag": "🇨🇳",
    "currency": "CNY",
    "symbol": "¥",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CX",
    "name": "Christmas Island",
    "dialCode": "+61",
    "flag": "🇨🇽",
    "currency": "AUD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CC",
    "name": "Cocos (Keeling) Islands",
    "dialCode": "+61",
    "flag": "🇨🇨",
    "currency": "AUD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CO",
    "name": "Colombia",
    "dialCode": "+57",
    "flag": "🇨🇴",
    "currency": "COP",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "KM",
    "name": "Comoros",
    "dialCode": "+269",
    "flag": "🇰🇲",
    "currency": "KMF",
    "symbol": "CF",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CG",
    "name": "Congo",
    "dialCode": "+242",
    "flag": "🇨🇬",
    "currency": "XAF",
    "symbol": "FCFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CK",
    "name": "Cook Islands",
    "dialCode": "+682",
    "flag": "🇨🇰",
    "currency": "NZD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CR",
    "name": "Costa Rica",
    "dialCode": "+506",
    "flag": "🇨🇷",
    "currency": "CRC",
    "symbol": "₡",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "HR",
    "name": "Croatia",
    "dialCode": "+385",
    "flag": "🇭🇷",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CW",
    "name": "Curaçao",
    "dialCode": "+599",
    "flag": "🇨🇼",
    "currency": "XCG",
    "symbol": "Cg",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CY",
    "name": "Cyprus",
    "dialCode": "+357",
    "flag": "🇨🇾",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CZ",
    "name": "Czech Republic",
    "dialCode": "+420",
    "flag": "🇨🇿",
    "currency": "CZK",
    "symbol": "Kč",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CD",
    "name": "Democratic Republic of the Congo",
    "dialCode": "+243",
    "flag": "🇨🇩",
    "currency": "CDF",
    "symbol": "FC",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "DK",
    "name": "Denmark",
    "dialCode": "+45",
    "flag": "🇩🇰",
    "currency": "DKK",
    "symbol": "Kr.",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "DJ",
    "name": "Djibouti",
    "dialCode": "+253",
    "flag": "🇩🇯",
    "currency": "DJF",
    "symbol": "Fdj",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "DM",
    "name": "Dominica",
    "dialCode": "+1",
    "flag": "🇩🇲",
    "currency": "XCD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "DO",
    "name": "Dominican Republic",
    "dialCode": "+1",
    "flag": "🇩🇴",
    "currency": "DOP",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "EC",
    "name": "Ecuador",
    "dialCode": "+593",
    "flag": "🇪🇨",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "EG",
    "name": "Egypt",
    "dialCode": "+20",
    "flag": "🇪🇬",
    "currency": "EGP",
    "symbol": "ج.م",
    "minDigits": 10,
    "maxDigits": 10
  },
  {
    "iso2": "SV",
    "name": "El Salvador",
    "dialCode": "+503",
    "flag": "🇸🇻",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GQ",
    "name": "Equatorial Guinea",
    "dialCode": "+240",
    "flag": "🇬🇶",
    "currency": "XAF",
    "symbol": "FCFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "ER",
    "name": "Eritrea",
    "dialCode": "+291",
    "flag": "🇪🇷",
    "currency": "ERN",
    "symbol": "Nfk",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "EE",
    "name": "Estonia",
    "dialCode": "+372",
    "flag": "🇪🇪",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SZ",
    "name": "Eswatini",
    "dialCode": "+268",
    "flag": "🇸🇿",
    "currency": "SZL",
    "symbol": "E",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "ET",
    "name": "Ethiopia",
    "dialCode": "+251",
    "flag": "🇪🇹",
    "currency": "ETB",
    "symbol": "Nkf",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "FK",
    "name": "Falkland Islands",
    "dialCode": "+500",
    "flag": "🇫🇰",
    "currency": "FKP",
    "symbol": "£",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "FO",
    "name": "Faroe Islands",
    "dialCode": "+298",
    "flag": "🇫🇴",
    "currency": "DKK",
    "symbol": "Kr.",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "FJ",
    "name": "Fiji Islands",
    "dialCode": "+679",
    "flag": "🇫🇯",
    "currency": "FJD",
    "symbol": "FJ$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "FI",
    "name": "Finland",
    "dialCode": "+358",
    "flag": "🇫🇮",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GF",
    "name": "French Guiana",
    "dialCode": "+594",
    "flag": "🇬🇫",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PF",
    "name": "French Polynesia",
    "dialCode": "+689",
    "flag": "🇵🇫",
    "currency": "XPF",
    "symbol": "₣",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TF",
    "name": "French Southern Territories",
    "dialCode": "+262",
    "flag": "🇹🇫",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GA",
    "name": "Gabon",
    "dialCode": "+241",
    "flag": "🇬🇦",
    "currency": "XAF",
    "symbol": "FCFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GE",
    "name": "Georgia",
    "dialCode": "+995",
    "flag": "🇬🇪",
    "currency": "GEL",
    "symbol": "ლ",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GH",
    "name": "Ghana",
    "dialCode": "+233",
    "flag": "🇬🇭",
    "currency": "GHS",
    "symbol": "GH₵",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GI",
    "name": "Gibraltar",
    "dialCode": "+350",
    "flag": "🇬🇮",
    "currency": "GIP",
    "symbol": "£",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GR",
    "name": "Greece",
    "dialCode": "+30",
    "flag": "🇬🇷",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GL",
    "name": "Greenland",
    "dialCode": "+299",
    "flag": "🇬🇱",
    "currency": "DKK",
    "symbol": "Kr.",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GD",
    "name": "Grenada",
    "dialCode": "+1",
    "flag": "🇬🇩",
    "currency": "XCD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GP",
    "name": "Guadeloupe",
    "dialCode": "+590",
    "flag": "🇬🇵",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GU",
    "name": "Guam",
    "dialCode": "+1",
    "flag": "🇬🇺",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GT",
    "name": "Guatemala",
    "dialCode": "+502",
    "flag": "🇬🇹",
    "currency": "GTQ",
    "symbol": "Q",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GG",
    "name": "Guernsey",
    "dialCode": "+44",
    "flag": "🇬🇬",
    "currency": "GBP",
    "symbol": "£",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GN",
    "name": "Guinea",
    "dialCode": "+224",
    "flag": "🇬🇳",
    "currency": "GNF",
    "symbol": "FG",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GW",
    "name": "Guinea-Bissau",
    "dialCode": "+245",
    "flag": "🇬🇼",
    "currency": "XOF",
    "symbol": "CFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GY",
    "name": "Guyana",
    "dialCode": "+592",
    "flag": "🇬🇾",
    "currency": "GYD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "HT",
    "name": "Haiti",
    "dialCode": "+509",
    "flag": "🇭🇹",
    "currency": "HTG",
    "symbol": "G",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "HM",
    "name": "Heard Island and McDonald Islands",
    "dialCode": "+672",
    "flag": "🇭🇲",
    "currency": "AUD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "HN",
    "name": "Honduras",
    "dialCode": "+504",
    "flag": "🇭🇳",
    "currency": "HNL",
    "symbol": "L",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "HK",
    "name": "Hong Kong S.A.R.",
    "dialCode": "+852",
    "flag": "🇭🇰",
    "currency": "HKD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "HU",
    "name": "Hungary",
    "dialCode": "+36",
    "flag": "🇭🇺",
    "currency": "HUF",
    "symbol": "Ft",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "IS",
    "name": "Iceland",
    "dialCode": "+354",
    "flag": "🇮🇸",
    "currency": "ISK",
    "symbol": "ko",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "ID",
    "name": "Indonesia",
    "dialCode": "+62",
    "flag": "🇮🇩",
    "currency": "IDR",
    "symbol": "Rp",
    "minDigits": 9,
    "maxDigits": 12
  },
  {
    "iso2": "IQ",
    "name": "Iraq",
    "dialCode": "+964",
    "flag": "🇮🇶",
    "currency": "IQD",
    "symbol": "د.ع",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "IL",
    "name": "Israel",
    "dialCode": "+972",
    "flag": "🇮🇱",
    "currency": "ILS",
    "symbol": "₪",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "IT",
    "name": "Italy",
    "dialCode": "+39",
    "flag": "🇮🇹",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CI",
    "name": "Ivory Coast",
    "dialCode": "+225",
    "flag": "🇨🇮",
    "currency": "XOF",
    "symbol": "CFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "JM",
    "name": "Jamaica",
    "dialCode": "+1",
    "flag": "🇯🇲",
    "currency": "JMD",
    "symbol": "J$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "JP",
    "name": "Japan",
    "dialCode": "+81",
    "flag": "🇯🇵",
    "currency": "JPY",
    "symbol": "¥",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "JE",
    "name": "Jersey",
    "dialCode": "+44",
    "flag": "🇯🇪",
    "currency": "GBP",
    "symbol": "£",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "JO",
    "name": "Jordan",
    "dialCode": "+962",
    "flag": "🇯🇴",
    "currency": "JOD",
    "symbol": "ا.د",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "KZ",
    "name": "Kazakhstan",
    "dialCode": "+7",
    "flag": "🇰🇿",
    "currency": "KZT",
    "symbol": "лв",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "KE",
    "name": "Kenya",
    "dialCode": "+254",
    "flag": "🇰🇪",
    "currency": "KES",
    "symbol": "KSh",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "KI",
    "name": "Kiribati",
    "dialCode": "+686",
    "flag": "🇰🇮",
    "currency": "AUD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "XK",
    "name": "Kosovo",
    "dialCode": "+383",
    "flag": "🇽🇰",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "KG",
    "name": "Kyrgyzstan",
    "dialCode": "+996",
    "flag": "🇰🇬",
    "currency": "KGS",
    "symbol": "лв",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LA",
    "name": "Laos",
    "dialCode": "+856",
    "flag": "🇱🇦",
    "currency": "LAK",
    "symbol": "₭",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LV",
    "name": "Latvia",
    "dialCode": "+371",
    "flag": "🇱🇻",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LB",
    "name": "Lebanon",
    "dialCode": "+961",
    "flag": "🇱🇧",
    "currency": "LBP",
    "symbol": "£",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LS",
    "name": "Lesotho",
    "dialCode": "+266",
    "flag": "🇱🇸",
    "currency": "LSL",
    "symbol": "L",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LR",
    "name": "Liberia",
    "dialCode": "+231",
    "flag": "🇱🇷",
    "currency": "LRD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LY",
    "name": "Libya",
    "dialCode": "+218",
    "flag": "🇱🇾",
    "currency": "LYD",
    "symbol": "د.ل",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LI",
    "name": "Liechtenstein",
    "dialCode": "+423",
    "flag": "🇱🇮",
    "currency": "CHF",
    "symbol": "CHf",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LT",
    "name": "Lithuania",
    "dialCode": "+370",
    "flag": "🇱🇹",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LU",
    "name": "Luxembourg",
    "dialCode": "+352",
    "flag": "🇱🇺",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MO",
    "name": "Macau S.A.R.",
    "dialCode": "+853",
    "flag": "🇲🇴",
    "currency": "MOP",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MG",
    "name": "Madagascar",
    "dialCode": "+261",
    "flag": "🇲🇬",
    "currency": "MGA",
    "symbol": "Ar",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MW",
    "name": "Malawi",
    "dialCode": "+265",
    "flag": "🇲🇼",
    "currency": "MWK",
    "symbol": "MK",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MV",
    "name": "Maldives",
    "dialCode": "+960",
    "flag": "🇲🇻",
    "currency": "MVR",
    "symbol": "Rf",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "ML",
    "name": "Mali",
    "dialCode": "+223",
    "flag": "🇲🇱",
    "currency": "XOF",
    "symbol": "CFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MT",
    "name": "Malta",
    "dialCode": "+356",
    "flag": "🇲🇹",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "IM",
    "name": "Man (Isle of)",
    "dialCode": "+44",
    "flag": "🇮🇲",
    "currency": "GBP",
    "symbol": "£",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MH",
    "name": "Marshall Islands",
    "dialCode": "+692",
    "flag": "🇲🇭",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MQ",
    "name": "Martinique",
    "dialCode": "+596",
    "flag": "🇲🇶",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MR",
    "name": "Mauritania",
    "dialCode": "+222",
    "flag": "🇲🇷",
    "currency": "MRU",
    "symbol": "UM",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MU",
    "name": "Mauritius",
    "dialCode": "+230",
    "flag": "🇲🇺",
    "currency": "MUR",
    "symbol": "₨",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "YT",
    "name": "Mayotte",
    "dialCode": "+262",
    "flag": "🇾🇹",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MX",
    "name": "Mexico",
    "dialCode": "+52",
    "flag": "🇲🇽",
    "currency": "MXN",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "FM",
    "name": "Micronesia",
    "dialCode": "+691",
    "flag": "🇫🇲",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MD",
    "name": "Moldova",
    "dialCode": "+373",
    "flag": "🇲🇩",
    "currency": "MDL",
    "symbol": "L",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MC",
    "name": "Monaco",
    "dialCode": "+377",
    "flag": "🇲🇨",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MN",
    "name": "Mongolia",
    "dialCode": "+976",
    "flag": "🇲🇳",
    "currency": "MNT",
    "symbol": "₮",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "ME",
    "name": "Montenegro",
    "dialCode": "+382",
    "flag": "🇲🇪",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MS",
    "name": "Montserrat",
    "dialCode": "+1",
    "flag": "🇲🇸",
    "currency": "XCD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MA",
    "name": "Morocco",
    "dialCode": "+212",
    "flag": "🇲🇦",
    "currency": "MAD",
    "symbol": "DH",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "MZ",
    "name": "Mozambique",
    "dialCode": "+258",
    "flag": "🇲🇿",
    "currency": "MZN",
    "symbol": "MT",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MM",
    "name": "Myanmar",
    "dialCode": "+95",
    "flag": "🇲🇲",
    "currency": "MMK",
    "symbol": "K",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "NA",
    "name": "Namibia",
    "dialCode": "+264",
    "flag": "🇳🇦",
    "currency": "NAD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "NR",
    "name": "Nauru",
    "dialCode": "+674",
    "flag": "🇳🇷",
    "currency": "AUD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "NP",
    "name": "Nepal",
    "dialCode": "+977",
    "flag": "🇳🇵",
    "currency": "NPR",
    "symbol": "₨",
    "minDigits": 10,
    "maxDigits": 10
  },
  {
    "iso2": "NC",
    "name": "New Caledonia",
    "dialCode": "+687",
    "flag": "🇳🇨",
    "currency": "XPF",
    "symbol": "₣",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "NI",
    "name": "Nicaragua",
    "dialCode": "+505",
    "flag": "🇳🇮",
    "currency": "NIO",
    "symbol": "C$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "NE",
    "name": "Niger",
    "dialCode": "+227",
    "flag": "🇳🇪",
    "currency": "XOF",
    "symbol": "CFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "NG",
    "name": "Nigeria",
    "dialCode": "+234",
    "flag": "🇳🇬",
    "currency": "NGN",
    "symbol": "₦",
    "minDigits": 10,
    "maxDigits": 10
  },
  {
    "iso2": "NU",
    "name": "Niue",
    "dialCode": "+683",
    "flag": "🇳🇺",
    "currency": "NZD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "NF",
    "name": "Norfolk Island",
    "dialCode": "+672",
    "flag": "🇳🇫",
    "currency": "AUD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MK",
    "name": "North Macedonia",
    "dialCode": "+389",
    "flag": "🇲🇰",
    "currency": "MKD",
    "symbol": "ден",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MP",
    "name": "Northern Mariana Islands",
    "dialCode": "+1",
    "flag": "🇲🇵",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "NO",
    "name": "Norway",
    "dialCode": "+47",
    "flag": "🇳🇴",
    "currency": "NOK",
    "symbol": "ko",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PW",
    "name": "Palau",
    "dialCode": "+680",
    "flag": "🇵🇼",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PS",
    "name": "Palestine",
    "dialCode": "+970",
    "flag": "🇵🇸",
    "currency": "ILS",
    "symbol": "₪",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PA",
    "name": "Panama",
    "dialCode": "+507",
    "flag": "🇵🇦",
    "currency": "PAB",
    "symbol": "B/.",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PG",
    "name": "Papua New Guinea",
    "dialCode": "+675",
    "flag": "🇵🇬",
    "currency": "PGK",
    "symbol": "K",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PY",
    "name": "Paraguay",
    "dialCode": "+595",
    "flag": "🇵🇾",
    "currency": "PYG",
    "symbol": "₲",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PE",
    "name": "Peru",
    "dialCode": "+51",
    "flag": "🇵🇪",
    "currency": "PEN",
    "symbol": "S/.",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PH",
    "name": "Philippines",
    "dialCode": "+63",
    "flag": "🇵🇭",
    "currency": "PHP",
    "symbol": "₱",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PN",
    "name": "Pitcairn Island",
    "dialCode": "+870",
    "flag": "🇵🇳",
    "currency": "NZD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PL",
    "name": "Poland",
    "dialCode": "+48",
    "flag": "🇵🇱",
    "currency": "PLN",
    "symbol": "zł",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PT",
    "name": "Portugal",
    "dialCode": "+351",
    "flag": "🇵🇹",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PR",
    "name": "Puerto Rico",
    "dialCode": "+1",
    "flag": "🇵🇷",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "RE",
    "name": "Reunion",
    "dialCode": "+262",
    "flag": "🇷🇪",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "RO",
    "name": "Romania",
    "dialCode": "+40",
    "flag": "🇷🇴",
    "currency": "RON",
    "symbol": "lei",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "RU",
    "name": "Russia",
    "dialCode": "+7",
    "flag": "🇷🇺",
    "currency": "RUB",
    "symbol": "₽",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "RW",
    "name": "Rwanda",
    "dialCode": "+250",
    "flag": "🇷🇼",
    "currency": "RWF",
    "symbol": "FRw",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SH",
    "name": "Saint Helena",
    "dialCode": "+290",
    "flag": "🇸🇭",
    "currency": "SHP",
    "symbol": "£",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "KN",
    "name": "Saint Kitts and Nevis",
    "dialCode": "+1",
    "flag": "🇰🇳",
    "currency": "XCD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LC",
    "name": "Saint Lucia",
    "dialCode": "+1",
    "flag": "🇱🇨",
    "currency": "XCD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "PM",
    "name": "Saint Pierre and Miquelon",
    "dialCode": "+508",
    "flag": "🇵🇲",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "VC",
    "name": "Saint Vincent and the Grenadines",
    "dialCode": "+1",
    "flag": "🇻🇨",
    "currency": "XCD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BL",
    "name": "Saint-Barthelemy",
    "dialCode": "+590",
    "flag": "🇧🇱",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "MF",
    "name": "Saint-Martin (French part)",
    "dialCode": "+590",
    "flag": "🇲🇫",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "WS",
    "name": "Samoa",
    "dialCode": "+685",
    "flag": "🇼🇸",
    "currency": "WST",
    "symbol": "SAT",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SM",
    "name": "San Marino",
    "dialCode": "+378",
    "flag": "🇸🇲",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "ST",
    "name": "Sao Tome and Principe",
    "dialCode": "+239",
    "flag": "🇸🇹",
    "currency": "STN",
    "symbol": "Db",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SN",
    "name": "Senegal",
    "dialCode": "+221",
    "flag": "🇸🇳",
    "currency": "XOF",
    "symbol": "CFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "RS",
    "name": "Serbia",
    "dialCode": "+381",
    "flag": "🇷🇸",
    "currency": "RSD",
    "symbol": "din",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SC",
    "name": "Seychelles",
    "dialCode": "+248",
    "flag": "🇸🇨",
    "currency": "SCR",
    "symbol": "SRe",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SL",
    "name": "Sierra Leone",
    "dialCode": "+232",
    "flag": "🇸🇱",
    "currency": "SLE",
    "symbol": "Le",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SX",
    "name": "Sint Maarten (Dutch part)",
    "dialCode": "+1721",
    "flag": "🇸🇽",
    "currency": "XCG",
    "symbol": "Cg",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SK",
    "name": "Slovakia",
    "dialCode": "+421",
    "flag": "🇸🇰",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SI",
    "name": "Slovenia",
    "dialCode": "+386",
    "flag": "🇸🇮",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SB",
    "name": "Solomon Islands",
    "dialCode": "+677",
    "flag": "🇸🇧",
    "currency": "SBD",
    "symbol": "Si$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SO",
    "name": "Somalia",
    "dialCode": "+252",
    "flag": "🇸🇴",
    "currency": "SOS",
    "symbol": "Sh.so.",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GS",
    "name": "South Georgia",
    "dialCode": "+500",
    "flag": "🇬🇸",
    "currency": "GBP",
    "symbol": "£",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "KR",
    "name": "South Korea",
    "dialCode": "+82",
    "flag": "🇰🇷",
    "currency": "KRW",
    "symbol": "₩",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SS",
    "name": "South Sudan",
    "dialCode": "+211",
    "flag": "🇸🇸",
    "currency": "SSP",
    "symbol": "£",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "ES",
    "name": "Spain",
    "dialCode": "+34",
    "flag": "🇪🇸",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "LK",
    "name": "Sri Lanka",
    "dialCode": "+94",
    "flag": "🇱🇰",
    "currency": "LKR",
    "symbol": "Rs",
    "minDigits": 9,
    "maxDigits": 9
  },
  {
    "iso2": "SD",
    "name": "Sudan",
    "dialCode": "+249",
    "flag": "🇸🇩",
    "currency": "SDG",
    "symbol": ".س.ج",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SR",
    "name": "Suriname",
    "dialCode": "+597",
    "flag": "🇸🇷",
    "currency": "SRD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SJ",
    "name": "Svalbard and Jan Mayen Islands",
    "dialCode": "+47",
    "flag": "🇸🇯",
    "currency": "NOK",
    "symbol": "ko",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "SE",
    "name": "Sweden",
    "dialCode": "+46",
    "flag": "🇸🇪",
    "currency": "SEK",
    "symbol": "ko",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "CH",
    "name": "Switzerland",
    "dialCode": "+41",
    "flag": "🇨🇭",
    "currency": "CHF",
    "symbol": "CHf",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TW",
    "name": "Taiwan",
    "dialCode": "+886",
    "flag": "🇹🇼",
    "currency": "TWD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TJ",
    "name": "Tajikistan",
    "dialCode": "+992",
    "flag": "🇹🇯",
    "currency": "TJS",
    "symbol": "SM",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TZ",
    "name": "Tanzania",
    "dialCode": "+255",
    "flag": "🇹🇿",
    "currency": "TZS",
    "symbol": "TSh",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TH",
    "name": "Thailand",
    "dialCode": "+66",
    "flag": "🇹🇭",
    "currency": "THB",
    "symbol": "฿",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "BS",
    "name": "The Bahamas",
    "dialCode": "+1",
    "flag": "🇧🇸",
    "currency": "BSD",
    "symbol": "B$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "GM",
    "name": "The Gambia",
    "dialCode": "+220",
    "flag": "🇬🇲",
    "currency": "GMD",
    "symbol": "D",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TL",
    "name": "Timor-Leste",
    "dialCode": "+670",
    "flag": "🇹🇱",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TG",
    "name": "Togo",
    "dialCode": "+228",
    "flag": "🇹🇬",
    "currency": "XOF",
    "symbol": "CFA",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TK",
    "name": "Tokelau",
    "dialCode": "+690",
    "flag": "🇹🇰",
    "currency": "NZD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TO",
    "name": "Tonga",
    "dialCode": "+676",
    "flag": "🇹🇴",
    "currency": "TOP",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TT",
    "name": "Trinidad and Tobago",
    "dialCode": "+1",
    "flag": "🇹🇹",
    "currency": "TTD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TN",
    "name": "Tunisia",
    "dialCode": "+216",
    "flag": "🇹🇳",
    "currency": "TND",
    "symbol": "ت.د",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TM",
    "name": "Turkmenistan",
    "dialCode": "+993",
    "flag": "🇹🇲",
    "currency": "TMT",
    "symbol": "T",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TC",
    "name": "Turks and Caicos Islands",
    "dialCode": "+1",
    "flag": "🇹🇨",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "TV",
    "name": "Tuvalu",
    "dialCode": "+688",
    "flag": "🇹🇻",
    "currency": "AUD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "UG",
    "name": "Uganda",
    "dialCode": "+256",
    "flag": "🇺🇬",
    "currency": "UGX",
    "symbol": "USh",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "UA",
    "name": "Ukraine",
    "dialCode": "+380",
    "flag": "🇺🇦",
    "currency": "UAH",
    "symbol": "₴",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "UM",
    "name": "United States Minor Outlying Islands",
    "dialCode": "+1",
    "flag": "🇺🇲",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "UY",
    "name": "Uruguay",
    "dialCode": "+598",
    "flag": "🇺🇾",
    "currency": "UYU",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "UZ",
    "name": "Uzbekistan",
    "dialCode": "+998",
    "flag": "🇺🇿",
    "currency": "UZS",
    "symbol": "лв",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "VU",
    "name": "Vanuatu",
    "dialCode": "+678",
    "flag": "🇻🇺",
    "currency": "VUV",
    "symbol": "VT",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "VA",
    "name": "Vatican City State (Holy See)",
    "dialCode": "+379",
    "flag": "🇻🇦",
    "currency": "EUR",
    "symbol": "€",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "VE",
    "name": "Venezuela",
    "dialCode": "+58",
    "flag": "🇻🇪",
    "currency": "VES",
    "symbol": "Bs",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "VN",
    "name": "Vietnam",
    "dialCode": "+84",
    "flag": "🇻🇳",
    "currency": "VND",
    "symbol": "₫",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "VG",
    "name": "Virgin Islands (British)",
    "dialCode": "+1",
    "flag": "🇻🇬",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "VI",
    "name": "Virgin Islands (US)",
    "dialCode": "+1",
    "flag": "🇻🇮",
    "currency": "USD",
    "symbol": "$",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "WF",
    "name": "Wallis and Futuna Islands",
    "dialCode": "+681",
    "flag": "🇼🇫",
    "currency": "XPF",
    "symbol": "₣",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "EH",
    "name": "Western Sahara",
    "dialCode": "+212",
    "flag": "🇪🇭",
    "currency": "MAD",
    "symbol": "DH",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "YE",
    "name": "Yemen",
    "dialCode": "+967",
    "flag": "🇾🇪",
    "currency": "YER",
    "symbol": "﷼",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "ZM",
    "name": "Zambia",
    "dialCode": "+260",
    "flag": "🇿🇲",
    "currency": "ZMW",
    "symbol": "ZK",
    "minDigits": 7,
    "maxDigits": 15
  },
  {
    "iso2": "ZW",
    "name": "Zimbabwe",
    "dialCode": "+263",
    "flag": "🇿🇼",
    "currency": "ZWG",
    "symbol": "ZiG",
    "minDigits": 7,
    "maxDigits": 15
  }
];

export const DEFAULT_INDIA_COUNTRY: CountryOption = ALLOWED_COUNTRIES[0];

export function findCountryByIso2(iso2?: string | null): CountryOption {
  if (!iso2) return DEFAULT_INDIA_COUNTRY;
  const up = iso2.trim().toUpperCase();
  if (BLOCKED_COUNTRY_ISO2.has(up)) return DEFAULT_INDIA_COUNTRY;
  return ALLOWED_COUNTRIES.find((c) => c.iso2 === up) || DEFAULT_INDIA_COUNTRY;
}

export function findCountryByDialCode(dialCode?: string | null): CountryOption {
  if (!dialCode) return DEFAULT_INDIA_COUNTRY;
  const clean = dialCode.trim().startsWith('+') ? dialCode.trim() : '+' + dialCode.trim().replace(/\D/g, '');
  return ALLOWED_COUNTRIES.find((c) => c.dialCode === clean) || DEFAULT_INDIA_COUNTRY;
}

export function isCountryBlocked(iso2?: string | null, dialCode?: string | null): boolean {
  if (iso2 && BLOCKED_COUNTRY_ISO2.has(iso2.trim().toUpperCase())) return true;
  if (dialCode) {
    const clean = dialCode.trim().startsWith('+') ? dialCode.trim() : '+' + dialCode.trim().replace(/\D/g, '');
    if (BLOCKED_DIAL_CODES.has(clean)) return true;
  }
  return false;
}

/**
 * Formats a phone number for backend API submission:
 * - India (+91): sends exact 10-digit national number so all existing Indian accounts match 100%
 * - International: sends E.164 format (+{dialCode}{nationalDigits})
 */
export function buildApiPhoneNumber(country: CountryOption, rawLocalDigits: string): string {
  let digits = rawLocalDigits.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length > country.minDigits) {
    digits = digits.replace(/^0+/, '');
  }
  if (country.iso2 === 'IN' || country.dialCode === '+91') {
    return digits.length > 10 ? digits.slice(-10) : digits;
  }
  const dialDigits = country.dialCode.replace(/\D/g, '');
  return '+' + dialDigits + digits;
}

export function validatePhoneForCountry(country: CountryOption, rawLocalDigits: string): { valid: boolean; error?: string } {
  if (isCountryBlocked(country.iso2, country.dialCode)) {
    return { valid: false, error: 'Service is not available in this country/region.' };
  }
  let digits = rawLocalDigits.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length > country.minDigits) {
    digits = digits.replace(/^0+/, '');
  }
  if (digits.length < country.minDigits || digits.length > country.maxDigits) {
    const rangeStr = country.minDigits === country.maxDigits
      ? `${country.minDigits}-digit`
      : `${country.minDigits}-${country.maxDigits} digit`;
    return { valid: false, error: `Please enter a valid ${rangeStr} phone number for ${country.name}.` };
  }
  if (country.iso2 === 'IN' && !/^[6-9]\d{9}$/.test(digits)) {
    return { valid: false, error: 'Please enter a valid 10-digit Indian mobile number.' };
  }
  return { valid: true };
}
