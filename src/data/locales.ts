import { AppLanguage } from '../lib/i18n';

export interface LocaleEntry {
  locale: string;
  country: string;
  language: string;
  nativeName: string;
  flag: string;
  baseLang: AppLanguage;
  translated: boolean;
  aliases?: string[];
}

export const WORLD_LOCALES: LocaleEntry[] = [
  // Featured & Major Regions
  { locale: 'en-GB', country: 'United Kingdom', language: 'English (UK)', nativeName: 'English (UK)', flag: '🇬🇧', baseLang: 'en-GB', translated: true, aliases: ['UK', 'Britain', 'Great Britain', 'England', 'Scotland', 'Wales', 'Northern Ireland', 'GB'] },
  { locale: 'en-US', country: 'United States', language: 'English (US)', nativeName: 'English (US)', flag: '🇺🇸', baseLang: 'en-US', translated: true, aliases: ['USA', 'US', 'America', 'United States of America'] },
  { locale: 'cy-GB', country: 'Wales (UK)', language: 'Welsh', nativeName: 'Cymraeg', flag: '🏴󠁧󠁢󠁷󠁬󠁳󠁿', baseLang: 'en-GB', translated: false, aliases: ['Cymru', 'UK'] },
  { locale: 'gd-GB', country: 'Scotland (UK)', language: 'Scottish Gaelic', nativeName: 'Gàidhlig', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', baseLang: 'en-GB', translated: false, aliases: ['Alba', 'UK'] },
  { locale: 'ga-IE', country: 'Ireland', language: 'Irish', nativeName: 'Gaeilge', flag: '🇮🇪', baseLang: 'en-GB', translated: false, aliases: ['Eire', 'Éire'] },
  { locale: 'en-IE', country: 'Ireland', language: 'English', nativeName: 'English (Ireland)', flag: '🇮🇪', baseLang: 'en-GB', translated: true, aliases: ['Eire', 'Éire'] },
  { locale: 'en-CA', country: 'Canada', language: 'English', nativeName: 'English (Canada)', flag: '🇨🇦', baseLang: 'en-US', translated: true, aliases: ['CA'] },
  { locale: 'fr-CA', country: 'Canada', language: 'French', nativeName: 'Français (Canada)', flag: '🇨🇦', baseLang: 'fr', translated: true, aliases: ['Quebec', 'Québec'] },
  { locale: 'en-AU', country: 'Australia', language: 'English', nativeName: 'English (Australia)', flag: '🇦🇺', baseLang: 'en-GB', translated: true, aliases: ['Aussie', 'AU'] },
  { locale: 'en-NZ', country: 'New Zealand', language: 'English', nativeName: 'English (NZ)', flag: '🇳🇿', baseLang: 'en-GB', translated: true, aliases: ['Aotearoa', 'NZ'] },
  { locale: 'mi-NZ', country: 'New Zealand', language: 'Māori', nativeName: 'Te Reo Māori', flag: '🇳🇿', baseLang: 'en-GB', translated: false, aliases: ['Aotearoa', 'Maori'] },

  // Europe
  { locale: 'sq-AL', country: 'Albania', language: 'Albanian', nativeName: 'Shqip', flag: '🇦🇱', baseLang: 'en-GB', translated: false, aliases: ['Shqipëri'] },
  { locale: 'ca-AD', country: 'Andorra', language: 'Catalan', nativeName: 'Català', flag: '🇦🇩', baseLang: 'ca', translated: true },
  { locale: 'de-AT', country: 'Austria', language: 'German', nativeName: 'Deutsch (Österreich)', flag: '🇦🇹', baseLang: 'de', translated: true, aliases: ['Österreich', 'Osterreich'] },
  { locale: 'be-BY', country: 'Belarus', language: 'Belarusian', nativeName: 'Беларуская', flag: '🇧🇾', baseLang: 'ru', translated: false },
  { locale: 'nl-BE', country: 'Belgium', language: 'Dutch', nativeName: 'Nederlands (België)', flag: '🇧🇪', baseLang: 'nl', translated: true, aliases: ['Flemish', 'Belgie', 'België'] },
  { locale: 'fr-BE', country: 'Belgium', language: 'French', nativeName: 'Français (Belgique)', flag: '🇧🇪', baseLang: 'fr', translated: true, aliases: ['Belgique'] },
  { locale: 'bs-BA', country: 'Bosnia & Herzegovina', language: 'Bosnian', nativeName: 'Bosanski', flag: '🇧🇦', baseLang: 'hr', translated: false, aliases: ['Bosnia'] },
  { locale: 'bg-BG', country: 'Bulgaria', language: 'Bulgarian', nativeName: 'Български', flag: '🇧🇬', baseLang: 'bg', translated: true, aliases: ['България'] },
  { locale: 'hr-HR', country: 'Croatia', language: 'Croatian', nativeName: 'Hrvatski', flag: '🇭🇷', baseLang: 'hr', translated: true, aliases: ['Hrvatska'] },
  { locale: 'el-CY', country: 'Cyprus', language: 'Greek', nativeName: 'Ελληνικά (Κύπρος)', flag: '🇨🇾', baseLang: 'el', translated: true },
  { locale: 'cs-CZ', country: 'Czechia', language: 'Czech', nativeName: 'Čeština', flag: '🇨🇿', baseLang: 'cs', translated: true, aliases: ['Czech Republic', 'Česko'] },
  { locale: 'da-DK', country: 'Denmark', language: 'Danish', nativeName: 'Dansk', flag: '🇩🇰', baseLang: 'da', translated: true, aliases: ['Danmark'] },
  { locale: 'et-EE', country: 'Estonia', language: 'Estonian', nativeName: 'Eesti', flag: '🇪🇪', baseLang: 'en-GB', translated: false },
  { locale: 'fi-FI', country: 'Finland', language: 'Finnish', nativeName: 'Suomi', flag: '🇫🇮', baseLang: 'fi', translated: true },
  { locale: 'fr-FR', country: 'France', language: 'French', nativeName: 'Français', flag: '🇫🇷', baseLang: 'fr', translated: true },
  { locale: 'de-DE', country: 'Germany', language: 'German', nativeName: 'Deutsch', flag: '🇩🇪', baseLang: 'de', translated: true, aliases: ['Deutschland'] },
  { locale: 'el-GR', country: 'Greece', language: 'Greek', nativeName: 'Ελληνικά', flag: '🇬🇷', baseLang: 'el', translated: true, aliases: ['Hellas', 'Ελλάδα'] },
  { locale: 'hu-HU', country: 'Hungary', language: 'Hungarian', nativeName: 'Magyar', flag: '🇭🇺', baseLang: 'hu', translated: true, aliases: ['Magyarország'] },
  { locale: 'is-IS', country: 'Iceland', language: 'Icelandic', nativeName: 'Íslenska', flag: '🇮🇸', baseLang: 'en-GB', translated: false, aliases: ['Ísland'] },
  { locale: 'it-IT', country: 'Italy', language: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', baseLang: 'it', translated: true, aliases: ['Italia'] },
  { locale: 'lv-LV', country: 'Latvia', language: 'Latvian', nativeName: 'Latviešu', flag: '🇱🇻', baseLang: 'en-GB', translated: false, aliases: ['Latvija'] },
  { locale: 'de-LI', country: 'Liechtenstein', language: 'German', nativeName: 'Deutsch (Liechtenstein)', flag: '🇱🇮', baseLang: 'de', translated: true },
  { locale: 'lt-LT', country: 'Lithuania', language: 'Lithuanian', nativeName: 'Lietuvių', flag: '🇱🇹', baseLang: 'en-GB', translated: false, aliases: ['Lietuva'] },
  { locale: 'lb-LU', country: 'Luxembourg', language: 'Luxembourgish', nativeName: 'Lëtzebuergesch', flag: '🇱🇺', baseLang: 'fr', translated: false },
  { locale: 'mt-MT', country: 'Malta', language: 'Maltese', nativeName: 'Malti', flag: '🇲🇹', baseLang: 'en-GB', translated: false },
  { locale: 'ro-MD', country: 'Moldova', language: 'Romanian', nativeName: 'Română (Moldova)', flag: '🇲🇩', baseLang: 'ro', translated: true },
  { locale: 'fr-MC', country: 'Monaco', language: 'French', nativeName: 'Français (Monaco)', flag: '🇲🇨', baseLang: 'fr', translated: true },
  { locale: 'sr-ME', country: 'Montenegro', language: 'Montenegrin', nativeName: 'Crnogorski', flag: '🇲🇪', baseLang: 'hr', translated: false },
  { locale: 'nl-NL', country: 'Netherlands', language: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱', baseLang: 'nl', translated: true, aliases: ['Holland', 'Nederland', 'The Netherlands'] },
  { locale: 'mk-MK', country: 'North Macedonia', language: 'Macedonian', nativeName: 'Македонски', flag: '🇲🇰', baseLang: 'bg', translated: false, aliases: ['Macedonia'] },
  { locale: 'nb-NO', country: 'Norway', language: 'Norwegian', nativeName: 'Norsk', flag: '🇳🇴', baseLang: 'no', translated: true, aliases: ['Norge'] },
  { locale: 'pl-PL', country: 'Poland', language: 'Polish', nativeName: 'Polski', flag: '🇵🇱', baseLang: 'pl', translated: true, aliases: ['Polska'] },
  { locale: 'pt-PT', country: 'Portugal', language: 'Portuguese', nativeName: 'Português (Portugal)', flag: '🇵🇹', baseLang: 'pt', translated: true },
  { locale: 'ro-RO', country: 'Romania', language: 'Romanian', nativeName: 'Română', flag: '🇷🇴', baseLang: 'ro', translated: true, aliases: ['România'] },
  { locale: 'ru-RU', country: 'Russia', language: 'Russian', nativeName: 'Русский', flag: '🇷🇺', baseLang: 'ru', translated: true, aliases: ['Россия'] },
  { locale: 'it-SM', country: 'San Marino', language: 'Italian', nativeName: 'Italiano (San Marino)', flag: '🇸🇲', baseLang: 'it', translated: true },
  { locale: 'sr-RS', country: 'Serbia', language: 'Serbian', nativeName: 'Српски', flag: '🇷🇸', baseLang: 'hr', translated: false, aliases: ['Srbija'] },
  { locale: 'sk-SK', country: 'Slovakia', language: 'Slovak', nativeName: 'Slovenčina', flag: '🇸🇰', baseLang: 'sk', translated: true, aliases: ['Slovensko'] },
  { locale: 'sl-SI', country: 'Slovenia', language: 'Slovenian', nativeName: 'Slovenščina', flag: '🇸🇮', baseLang: 'hr', translated: false, aliases: ['Slovenija'] },
  { locale: 'es-ES', country: 'Spain', language: 'Spanish', nativeName: 'Español (España)', flag: '🇪🇸', baseLang: 'es', translated: true, aliases: ['España', 'Espana'] },
  { locale: 'ca-ES', country: 'Spain (Catalonia)', language: 'Catalan', nativeName: 'Català', flag: '🇪🇸', baseLang: 'ca', translated: true, aliases: ['Catalunya', 'Barcelona'] },
  { locale: 'eu-ES', country: 'Spain (Basque)', language: 'Basque', nativeName: 'Euskara', flag: '🇪🇸', baseLang: 'es', translated: false },
  { locale: 'gl-ES', country: 'Spain (Galicia)', language: 'Galician', nativeName: 'Galego', flag: '🇪🇸', baseLang: 'es', translated: false },
  { locale: 'sv-SE', country: 'Sweden', language: 'Swedish', nativeName: 'Svenska', flag: '🇸🇪', baseLang: 'sv', translated: true, aliases: ['Sverige'] },
  { locale: 'de-CH', country: 'Switzerland', language: 'German', nativeName: 'Deutsch (Schweiz)', flag: '🇨🇭', baseLang: 'de', translated: true, aliases: ['Schweiz', 'Suisse', 'Svizzera'] },
  { locale: 'fr-CH', country: 'Switzerland', language: 'French', nativeName: 'Français (Suisse)', flag: '🇨🇭', baseLang: 'fr', translated: true },
  { locale: 'it-CH', country: 'Switzerland', language: 'Italian', nativeName: 'Italiano (Svizzera)', flag: '🇨🇭', baseLang: 'it', translated: true },
  { locale: 'uk-UA', country: 'Ukraine', language: 'Ukrainian', nativeName: 'Українська', flag: '🇺🇦', baseLang: 'uk', translated: true, aliases: ['Україна'] },

  // Americas
  { locale: 'es-AR', country: 'Argentina', language: 'Spanish', nativeName: 'Español (Argentina)', flag: '🇦🇷', baseLang: 'es', translated: true },
  { locale: 'en-BS', country: 'Bahamas', language: 'English', nativeName: 'English (Bahamas)', flag: '🇧🇸', baseLang: 'en-US', translated: true },
  { locale: 'en-BB', country: 'Barbados', language: 'English', nativeName: 'English (Barbados)', flag: '🇧🇧', baseLang: 'en-GB', translated: true },
  { locale: 'en-BZ', country: 'Belize', language: 'English', nativeName: 'English (Belize)', flag: '🇧🇿', baseLang: 'en-GB', translated: true },
  { locale: 'es-BO', country: 'Bolivia', language: 'Spanish', nativeName: 'Español (Bolivia)', flag: '🇧🇴', baseLang: 'es', translated: true },
  { locale: 'pt-BR', country: 'Brazil', language: 'Portuguese', nativeName: 'Português (Brasil)', flag: '🇧🇷', baseLang: 'pt', translated: true, aliases: ['Brasil'] },
  { locale: 'es-CL', country: 'Chile', language: 'Spanish', nativeName: 'Español (Chile)', flag: '🇨🇱', baseLang: 'es', translated: true },
  { locale: 'es-CO', country: 'Colombia', language: 'Spanish', nativeName: 'Español (Colombia)', flag: '🇨🇴', baseLang: 'es', translated: true },
  { locale: 'es-CR', country: 'Costa Rica', language: 'Spanish', nativeName: 'Español (Costa Rica)', flag: '🇨🇷', baseLang: 'es', translated: true },
  { locale: 'es-CU', country: 'Cuba', language: 'Spanish', nativeName: 'Español (Cuba)', flag: '🇨🇺', baseLang: 'es', translated: true },
  { locale: 'es-DO', country: 'Dominican Republic', language: 'Spanish', nativeName: 'Español (Rep. Dom.)', flag: '🇩🇴', baseLang: 'es', translated: true },
  { locale: 'es-EC', country: 'Ecuador', language: 'Spanish', nativeName: 'Español (Ecuador)', flag: '🇪🇨', baseLang: 'es', translated: true },
  { locale: 'es-SV', country: 'El Salvador', language: 'Spanish', nativeName: 'Español (El Salvador)', flag: '🇸🇻', baseLang: 'es', translated: true },
  { locale: 'es-GT', country: 'Guatemala', language: 'Spanish', nativeName: 'Español (Guatemala)', flag: '🇬🇹', baseLang: 'es', translated: true },
  { locale: 'en-GY', country: 'Guyana', language: 'English', nativeName: 'English (Guyana)', flag: '🇬🇾', baseLang: 'en-GB', translated: true },
  { locale: 'fr-HT', country: 'Haiti', language: 'French / Haitian Creole', nativeName: 'Kreyòl / Français', flag: '🇭🇹', baseLang: 'fr', translated: false },
  { locale: 'es-HN', country: 'Honduras', language: 'Spanish', nativeName: 'Español (Honduras)', flag: '🇭🇳', baseLang: 'es', translated: true },
  { locale: 'en-JM', country: 'Jamaica', language: 'English', nativeName: 'English (Jamaica)', flag: '🇯🇲', baseLang: 'en-GB', translated: true },
  { locale: 'es-MX', country: 'Mexico', language: 'Spanish', nativeName: 'Español (México)', flag: '🇲🇽', baseLang: 'es', translated: true, aliases: ['México'] },
  { locale: 'es-NI', country: 'Nicaragua', language: 'Spanish', nativeName: 'Español (Nicaragua)', flag: '🇳🇮', baseLang: 'es', translated: true },
  { locale: 'es-PA', country: 'Panama', language: 'Spanish', nativeName: 'Español (Panamá)', flag: '🇵🇦', baseLang: 'es', translated: true },
  { locale: 'es-PY', country: 'Paraguay', language: 'Spanish', nativeName: 'Español (Paraguay)', flag: '🇵🇾', baseLang: 'es', translated: true },
  { locale: 'es-PE', country: 'Peru', language: 'Spanish', nativeName: 'Español (Perú)', flag: '🇵🇪', baseLang: 'es', translated: true },
  { locale: 'es-PR', country: 'Puerto Rico', language: 'Spanish', nativeName: 'Español (Puerto Rico)', flag: '🇵🇷', baseLang: 'es', translated: true },
  { locale: 'nl-SR', country: 'Suriname', language: 'Dutch', nativeName: 'Nederlands (Suriname)', flag: '🇸🇷', baseLang: 'nl', translated: true },
  { locale: 'en-TT', country: 'Trinidad & Tobago', language: 'English', nativeName: 'English (Trinidad)', flag: '🇹🇹', baseLang: 'en-GB', translated: true },
  { locale: 'es-UY', country: 'Uruguay', language: 'Spanish', nativeName: 'Español (Uruguay)', flag: '🇺🇾', baseLang: 'es', translated: true },
  { locale: 'es-VE', country: 'Venezuela', language: 'Spanish', nativeName: 'Español (Venezuela)', flag: '🇻🇪', baseLang: 'es', translated: true },

  // Asia & Middle East
  { locale: 'fa-AF', country: 'Afghanistan', language: 'Dari / Pashto', nativeName: 'دری / پښتو', flag: '🇦🇫', baseLang: 'en-GB', translated: false },
  { locale: 'hy-AM', country: 'Armenia', language: 'Armenian', nativeName: 'Հայերեն', flag: '🇦🇲', baseLang: 'en-GB', translated: false },
  { locale: 'az-AZ', country: 'Azerbaijan', language: 'Azerbaijani', nativeName: 'Azərbaycan', flag: '🇦🇿', baseLang: 'tr', translated: false, aliases: ['Baku'] },
  { locale: 'ar-BH', country: 'Bahrain', language: 'Arabic', nativeName: 'العربية (البحرين)', flag: '🇧🇭', baseLang: 'ar', translated: true },
  { locale: 'bn-BD', country: 'Bangladesh', language: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩', baseLang: 'en-GB', translated: false, aliases: ['Bangla'] },
  { locale: 'dz-BT', country: 'Bhutan', language: 'Dzongkha', nativeName: 'རྫོང་ཁ', flag: '🇧🇹', baseLang: 'en-GB', translated: false },
  { locale: 'ms-BN', country: 'Brunei', language: 'Malay', nativeName: 'Bahasa Melayu (Brunei)', flag: '🇧🇳', baseLang: 'ms', translated: true },
  { locale: 'km-KH', country: 'Cambodia', language: 'Khmer', nativeName: 'ភាសាខ្មែរ', flag: '🇰🇭', baseLang: 'en-GB', translated: false },
  { locale: 'zh-CN', country: 'China', language: 'Chinese (Simplified)', nativeName: '简体中文', flag: '🇨🇳', baseLang: 'zh', translated: true, aliases: ['Mandarin', 'PRC', '中国'] },
  { locale: 'ka-GE', country: 'Georgia', language: 'Georgian', nativeName: 'ქართული', flag: '🇬🇪', baseLang: 'en-GB', translated: false },
  { locale: 'zh-HK', country: 'Hong Kong', language: 'Chinese (Traditional)', nativeName: '繁體中文 (香港)', flag: '🇭🇰', baseLang: 'zh', translated: true, aliases: ['Cantonese', 'HK'] },
  { locale: 'hi-IN', country: 'India', language: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', baseLang: 'hi', translated: true, aliases: ['Bharat'] },
  { locale: 'en-IN', country: 'India', language: 'English', nativeName: 'English (India)', flag: '🇮🇳', baseLang: 'en-GB', translated: true },
  { locale: 'ta-IN', country: 'India', language: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳', baseLang: 'en-GB', translated: false },
  { locale: 'te-IN', country: 'India', language: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳', baseLang: 'en-GB', translated: false },
  { locale: 'bn-IN', country: 'India', language: 'Bengali', nativeName: 'বাংলা (ভারত)', flag: '🇮🇳', baseLang: 'en-GB', translated: false },
  { locale: 'id-ID', country: 'Indonesia', language: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩', baseLang: 'id', translated: true },
  { locale: 'fa-IR', country: 'Iran', language: 'Persian (Farsi)', nativeName: 'فارسی', flag: '🇮🇷', baseLang: 'en-GB', translated: false, aliases: ['Farsi'] },
  { locale: 'ar-IQ', country: 'Iraq', language: 'Arabic', nativeName: 'العربية (العراق)', flag: '🇮🇶', baseLang: 'ar', translated: true },
  { locale: 'he-IL', country: 'Israel', language: 'Hebrew', nativeName: 'עברית', flag: '🇮🇱', baseLang: 'he', translated: true },
  { locale: 'ja-JP', country: 'Japan', language: 'Japanese', nativeName: '日本語', flag: '🇯🇵', baseLang: 'ja', translated: true, aliases: ['Nippon', 'Nihon', 'Suzuka', 'Fuji'] },
  { locale: 'ar-JO', country: 'Jordan', language: 'Arabic', nativeName: 'العربية (الأردن)', flag: '🇯🇴', baseLang: 'ar', translated: true },
  { locale: 'kk-KZ', country: 'Kazakhstan', language: 'Kazakh', nativeName: 'Қазақша', flag: '🇰🇿', baseLang: 'ru', translated: false },
  { locale: 'ar-KW', country: 'Kuwait', language: 'Arabic', nativeName: 'العربية (الكويت)', flag: '🇰🇼', baseLang: 'ar', translated: true },
  { locale: 'ky-KG', country: 'Kyrgyzstan', language: 'Kyrgyz', nativeName: 'Кыргызча', flag: '🇰🇬', baseLang: 'ru', translated: false },
  { locale: 'lo-LA', country: 'Laos', language: 'Lao', nativeName: 'ລາວ', flag: '🇱🇦', baseLang: 'en-GB', translated: false },
  { locale: 'ar-LB', country: 'Lebanon', language: 'Arabic', nativeName: 'العربية (لبنان)', flag: '🇱🇧', baseLang: 'ar', translated: true },
  { locale: 'ms-MY', country: 'Malaysia', language: 'Malay', nativeName: 'Bahasa Melayu', flag: '🇲🇾', baseLang: 'ms', translated: true },
  { locale: 'dv-MV', country: 'Maldives', language: 'Dhivehi', nativeName: 'ދިވެހި', flag: '🇲🇻', baseLang: 'en-GB', translated: false },
  { locale: 'mn-MN', country: 'Mongolia', language: 'Mongolian', nativeName: 'Монгол', flag: '🇲🇳', baseLang: 'en-GB', translated: false },
  { locale: 'my-MM', country: 'Myanmar', language: 'Burmese', nativeName: 'မြန်မာ', flag: '🇲🇲', baseLang: 'en-GB', translated: false, aliases: ['Burma'] },
  { locale: 'ne-NP', country: 'Nepal', language: 'Nepali', nativeName: 'नेपाली', flag: '🇳🇵', baseLang: 'en-GB', translated: false },
  { locale: 'ar-OM', country: 'Oman', language: 'Arabic', nativeName: 'العربية (عُمان)', flag: '🇴🇲', baseLang: 'ar', translated: true },
  { locale: 'ur-PK', country: 'Pakistan', language: 'Urdu', nativeName: 'اردو', flag: '🇵🇰', baseLang: 'en-GB', translated: false },
  { locale: 'ar-PS', country: 'Palestine', language: 'Arabic', nativeName: 'العربية (فلسطين)', flag: '🇵🇸', baseLang: 'ar', translated: true },
  { locale: 'tl-PH', country: 'Philippines', language: 'Filipino / Tagalog', nativeName: 'Filipino / Tagalog', flag: '🇵🇭', baseLang: 'en-US', translated: false, aliases: ['Tagalog', 'Pinoy'] },
  { locale: 'ar-QA', country: 'Qatar', language: 'Arabic', nativeName: 'العربية (قطر)', flag: '🇶🇦', baseLang: 'ar', translated: true },
  { locale: 'ar-SA', country: 'Saudi Arabia', language: 'Arabic', nativeName: 'العربية (السعودية)', flag: '🇸🇦', baseLang: 'ar', translated: true, aliases: ['KSA'] },
  { locale: 'en-SG', country: 'Singapore', language: 'English', nativeName: 'English (Singapore)', flag: '🇸🇬', baseLang: 'en-GB', translated: true, aliases: ['SG'] },
  { locale: 'ko-KR', country: 'South Korea', language: 'Korean', nativeName: '한국어', flag: '🇰🇷', baseLang: 'ko', translated: true, aliases: ['Korea', 'Republic of Korea', 'KR'] },
  { locale: 'si-LK', country: 'Sri Lanka', language: 'Sinhala', nativeName: 'සිංහල', flag: '🇱🇰', baseLang: 'en-GB', translated: false },
  { locale: 'ar-SY', country: 'Syria', language: 'Arabic', nativeName: 'العربية (سوريا)', flag: '🇸🇾', baseLang: 'ar', translated: true },
  { locale: 'zh-TW', country: 'Taiwan', language: 'Chinese (Traditional)', nativeName: '繁體中文 (台灣)', flag: '🇹🇼', baseLang: 'zh', translated: true, aliases: ['TW'] },
  { locale: 'tg-TJ', country: 'Tajikistan', language: 'Tajik', nativeName: 'Тоҷикӣ', flag: '🇹🇯', baseLang: 'ru', translated: false },
  { locale: 'th-TH', country: 'Thailand', language: 'Thai', nativeName: 'ไทย', flag: '🇹🇭', baseLang: 'th', translated: true },
  { locale: 'tr-TR', country: 'Türkiye', language: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷', baseLang: 'tr', translated: true, aliases: ['Turkey'] },
  { locale: 'tk-TM', country: 'Turkmenistan', language: 'Turkmen', nativeName: 'Türkmençe', flag: '🇹🇲', baseLang: 'tr', translated: false },
  { locale: 'ar-AE', country: 'United Arab Emirates', language: 'Arabic', nativeName: 'العربية (الإمارات)', flag: '🇦🇪', baseLang: 'ar', translated: true, aliases: ['UAE', 'Dubai', 'Abu Dhabi'] },
  { locale: 'uz-UZ', country: 'Uzbekistan', language: 'Uzbek', nativeName: "O'zbekcha", flag: '🇺🇿', baseLang: 'ru', translated: false },
  { locale: 'vi-VN', country: 'Vietnam', language: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳', baseLang: 'vi', translated: true, aliases: ['Viet Nam'] },
  { locale: 'ar-YE', country: 'Yemen', language: 'Arabic', nativeName: 'العربية (اليمن)', flag: '🇾🇪', baseLang: 'ar', translated: true },

  // Africa
  { locale: 'ar-DZ', country: 'Algeria', language: 'Arabic', nativeName: 'العربية (الجزائر)', flag: '🇩🇿', baseLang: 'ar', translated: true },
  { locale: 'pt-AO', country: 'Angola', language: 'Portuguese', nativeName: 'Português (Angola)', flag: '🇦🇴', baseLang: 'pt', translated: true },
  { locale: 'fr-BJ', country: 'Benin', language: 'French', nativeName: 'Français (Bénin)', flag: '🇧🇯', baseLang: 'fr', translated: true },
  { locale: 'en-BW', country: 'Botswana', language: 'English / Setswana', nativeName: 'English (Botswana)', flag: '🇧🇼', baseLang: 'en-GB', translated: true },
  { locale: 'fr-BF', country: 'Burkina Faso', language: 'French', nativeName: 'Français (Burkina Faso)', flag: '🇧🇫', baseLang: 'fr', translated: true },
  { locale: 'fr-CM', country: 'Cameroon', language: 'French / English', nativeName: 'Français (Cameroun)', flag: '🇨🇲', baseLang: 'fr', translated: true },
  { locale: 'pt-CV', country: 'Cabo Verde', language: 'Portuguese', nativeName: 'Português (Cabo Verde)', flag: '🇨🇻', baseLang: 'pt', translated: true, aliases: ['Cape Verde'] },
  { locale: 'fr-CI', country: "Côte d'Ivoire", language: 'French', nativeName: 'Français (CI)', flag: '🇨🇮', baseLang: 'fr', translated: true, aliases: ['Ivory Coast'] },
  { locale: 'fr-CD', country: 'DR Congo', language: 'French', nativeName: 'Français (RDC)', flag: '🇨🇩', baseLang: 'fr', translated: true, aliases: ['Congo'] },
  { locale: 'ar-EG', country: 'Egypt', language: 'Arabic', nativeName: 'العربية (مصر)', flag: '🇪🇬', baseLang: 'ar', translated: true },
  { locale: 'am-ET', country: 'Ethiopia', language: 'Amharic', nativeName: 'አማርኛ', flag: '🇪🇹', baseLang: 'en-GB', translated: false },
  { locale: 'en-GH', country: 'Ghana', language: 'English', nativeName: 'English (Ghana)', flag: '🇬🇭', baseLang: 'en-GB', translated: true },
  { locale: 'sw-KE', country: 'Kenya', language: 'Swahili', nativeName: 'Kiswahili', flag: '🇰🇪', baseLang: 'en-GB', translated: false },
  { locale: 'en-KE', country: 'Kenya', language: 'English', nativeName: 'English (Kenya)', flag: '🇰🇪', baseLang: 'en-GB', translated: true },
  { locale: 'ar-LY', country: 'Libya', language: 'Arabic', nativeName: 'العربية (ليبيا)', flag: '🇱🇾', baseLang: 'ar', translated: true },
  { locale: 'mg-MG', country: 'Madagascar', language: 'Malagasy', nativeName: 'Malagasy', flag: '🇲🇬', baseLang: 'fr', translated: false },
  { locale: 'ar-MA', country: 'Morocco', language: 'Arabic', nativeName: 'العربية (المغرب)', flag: '🇲🇦', baseLang: 'ar', translated: true },
  { locale: 'pt-MZ', country: 'Mozambique', language: 'Portuguese', nativeName: 'Português (Moçambique)', flag: '🇲🇿', baseLang: 'pt', translated: true },
  { locale: 'en-NA', country: 'Namibia', language: 'English', nativeName: 'English (Namibia)', flag: '🇳🇦', baseLang: 'en-GB', translated: true },
  { locale: 'en-NG', country: 'Nigeria', language: 'English', nativeName: 'English (Nigeria)', flag: '🇳🇬', baseLang: 'en-GB', translated: true },
  { locale: 'yo-NG', country: 'Nigeria', language: 'Yoruba', nativeName: 'Yorùbá', flag: '🇳🇬', baseLang: 'en-GB', translated: false },
  { locale: 'ig-NG', country: 'Nigeria', language: 'Igbo', nativeName: 'Igbo', flag: '🇳🇬', baseLang: 'en-GB', translated: false },
  { locale: 'ha-NG', country: 'Nigeria', language: 'Hausa', nativeName: 'Hausa', flag: '🇳🇬', baseLang: 'en-GB', translated: false },
  { locale: 'rw-RW', country: 'Rwanda', language: 'Kinyarwanda', nativeName: 'Ikinyarwanda', flag: '🇷🇼', baseLang: 'en-GB', translated: false },
  { locale: 'fr-SN', country: 'Senegal', language: 'French', nativeName: 'Français (Sénégal)', flag: '🇸🇳', baseLang: 'fr', translated: true },
  { locale: 'so-SO', country: 'Somalia', language: 'Somali', nativeName: 'Soomaali', flag: '🇸🇴', baseLang: 'en-GB', translated: false },
  { locale: 'en-ZA', country: 'South Africa', language: 'English', nativeName: 'English (South Africa)', flag: '🇿🇦', baseLang: 'en-GB', translated: true, aliases: ['SA', 'RSA'] },
  { locale: 'af-ZA', country: 'South Africa', language: 'Afrikaans', nativeName: 'Afrikaans', flag: '🇿🇦', baseLang: 'en-GB', translated: false },
  { locale: 'zu-ZA', country: 'South Africa', language: 'Zulu', nativeName: 'isiZulu', flag: '🇿🇦', baseLang: 'en-GB', translated: false },
  { locale: 'ar-SD', country: 'Sudan', language: 'Arabic', nativeName: 'العربية (السودان)', flag: '🇸🇩', baseLang: 'ar', translated: true },
  { locale: 'sw-TZ', country: 'Tanzania', language: 'Swahili', nativeName: 'Kiswahili (Tanzania)', flag: '🇹🇿', baseLang: 'en-GB', translated: false },
  { locale: 'ar-TN', country: 'Tunisia', language: 'Arabic', nativeName: 'العربية (تونس)', flag: '🇹🇳', baseLang: 'ar', translated: true },
  { locale: 'en-UG', country: 'Uganda', language: 'English', nativeName: 'English (Uganda)', flag: '🇺🇬', baseLang: 'en-GB', translated: true },
  { locale: 'en-ZM', country: 'Zambia', language: 'English', nativeName: 'English (Zambia)', flag: '🇿🇲', baseLang: 'en-GB', translated: true },
  { locale: 'en-ZW', country: 'Zimbabwe', language: 'English', nativeName: 'English (Zimbabwe)', flag: '🇿🇼', baseLang: 'en-GB', translated: true },

  // Oceania
  { locale: 'en-FJ', country: 'Fiji', language: 'English / Fijian', nativeName: 'English (Fiji)', flag: '🇫🇯', baseLang: 'en-GB', translated: true },
  { locale: 'en-PG', country: 'Papua New Guinea', language: 'English / Tok Pisin', nativeName: 'English (PNG)', flag: '🇵🇬', baseLang: 'en-GB', translated: true },
  { locale: 'sm-WS', country: 'Samoa', language: 'Samoan', nativeName: 'Gagana Samoa', flag: '🇼🇸', baseLang: 'en-GB', translated: false },
  { locale: 'to-TO', country: 'Tonga', language: 'Tongan', nativeName: 'Lea Fakatonga', flag: '🇹🇴', baseLang: 'en-GB', translated: false },
];

const SUBDIVISION_FLAG_OVERRIDES: Record<string, string> = {
  'cy-GB': 'gb-wls',
  'gd-GB': 'gb-sct',
  'ca-ES': 'es-ct',
  'eu-ES': 'es-pv',
  'gl-ES': 'es-ga',
};

export function getLocaleFlagCode(localeCode: string): string {
  const override = SUBDIVISION_FLAG_OVERRIDES[localeCode];
  if (override) return override;
  const parts = localeCode.split('-');
  return (parts[1] || 'gb').toLowerCase();
}

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function findLocaleEntry(localeCode: string): LocaleEntry {
  return (
    WORLD_LOCALES.find((entry) => entry.locale === localeCode) ??
    WORLD_LOCALES[0]
  );
}

export function searchLocales(query: string): LocaleEntry[] {
  const q = normalizeSearch(query.trim());
  if (!q) return WORLD_LOCALES;
  return WORLD_LOCALES.filter((entry) => {
    if (normalizeSearch(entry.country).includes(q)) return true;
    if (normalizeSearch(entry.language).includes(q)) return true;
    if (normalizeSearch(entry.nativeName).includes(q)) return true;
    if (entry.locale.toLowerCase().includes(q)) return true;
    if (entry.aliases?.some((a) => normalizeSearch(a).includes(q))) return true;
    return false;
  });
}
