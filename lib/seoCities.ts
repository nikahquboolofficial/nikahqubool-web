export interface SeoCityInfo {
  slug: string;
  name: string;
  state: string;
  country?: string;
  countryCode?: string;
  region?: string;
  areas?: string[];
  nearbySlugs?: string[];
  featured?: boolean;
}

export const SEO_CITIES: SeoCityInfo[] = [
  // PRIORITY #1: BAREILLY & ROHILKHAND / UTTAR PRADESH
  {
    slug: 'bareilly',
    name: 'Bareilly',
    state: 'Uttar Pradesh',
    region: 'Rohilkhand',
    areas: ['Deen Dayal Puram', 'Civil Lines', 'Stadium Road', 'Shahdana', 'Qila', 'Rajendra Nagar', 'Izatnagar', 'Subhash Nagar', 'Koharapeer', 'Prem Nagar', 'Satellite'],
    nearbySlugs: ['pilibhit', 'badaun', 'shahjahanpur', 'rampur', 'moradabad', 'lucknow'],
    featured: true,
  },
  { slug: 'pilibhit', name: 'Pilibhit', state: 'Uttar Pradesh', region: 'Rohilkhand', nearbySlugs: ['bareilly', 'shahjahanpur', 'haldwani', 'rampur'] },
  { slug: 'badaun', name: 'Badaun', state: 'Uttar Pradesh', region: 'Rohilkhand', nearbySlugs: ['bareilly', 'aligarh', 'moradabad', 'shahjahanpur'] },
  { slug: 'shahjahanpur', name: 'Shahjahanpur', state: 'Uttar Pradesh', region: 'Rohilkhand', nearbySlugs: ['bareilly', 'pilibhit', 'lucknow', 'badaun'] },
  { slug: 'rampur', name: 'Rampur', state: 'Uttar Pradesh', region: 'Rohilkhand', nearbySlugs: ['bareilly', 'moradabad', 'haldwani', 'pilibhit'] },
  { slug: 'moradabad', name: 'Moradabad', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['rampur', 'bareilly', 'sambhal', 'amroha', 'delhi'] },
  { slug: 'sambhal', name: 'Sambhal', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['moradabad', 'bareilly', 'badaun', 'amroha'] },
  { slug: 'amroha', name: 'Amroha', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['moradabad', 'sambhal', 'meerut', 'delhi'] },
  { slug: 'bijnor', name: 'Bijnor', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['moradabad', 'meerut', 'muzaffarnagar', 'dehradun'] },
  { slug: 'aligarh', name: 'Aligarh', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['agra', 'bareilly', 'delhi', 'noida'], featured: true },
  { slug: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh', region: 'Awadh', areas: ['Gomti Nagar', 'Chowk', 'Aminabad', 'Aliganj', 'Indira Nagar', 'Hazratganj'], nearbySlugs: ['kanpur', 'bareilly', 'prayagraj', 'gorakhpur'], featured: true },
  { slug: 'kanpur', name: 'Kanpur', state: 'Uttar Pradesh', region: 'Central UP', nearbySlugs: ['lucknow', 'bareilly', 'prayagraj', 'agra'], featured: true },
  { slug: 'agra', name: 'Agra', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['aligarh', 'delhi', 'jaipur', 'bareilly'] },
  { slug: 'meerut', name: 'Meerut', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['delhi', 'noida', 'ghaziabad', 'muzaffarnagar'] },
  { slug: 'muzaffarnagar', name: 'Muzaffarnagar', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['meerut', 'saharanpur', 'dehradun', 'delhi'] },
  { slug: 'saharanpur', name: 'Saharanpur', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['dehradun', 'muzaffarnagar', 'meerut', 'chandigarh'] },
  { slug: 'noida', name: 'Noida', state: 'Uttar Pradesh', region: 'Delhi NCR', nearbySlugs: ['delhi', 'ghaziabad', 'gurgaon', 'meerut'] },
  { slug: 'ghaziabad', name: 'Ghaziabad', state: 'Uttar Pradesh', region: 'Delhi NCR', nearbySlugs: ['delhi', 'noida', 'meerut', 'bareilly'] },
  { slug: 'prayagraj', name: 'Prayagraj', state: 'Uttar Pradesh', nearbySlugs: ['lucknow', 'kanpur', 'varanasi'] },
  { slug: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', nearbySlugs: ['prayagraj', 'gorakhpur', 'patna', 'lucknow'] },
  { slug: 'gorakhpur', name: 'Gorakhpur', state: 'Uttar Pradesh', nearbySlugs: ['lucknow', 'varanasi', 'patna'] },

  // TOP METRO & PAN-INDIA CITIES
  { slug: 'delhi', name: 'Delhi', state: 'Delhi NCR', areas: ['Okhla', 'Jamia Nagar', 'Shaheen Bagh', 'Old Delhi', 'South Delhi', 'Dwarka'], nearbySlugs: ['noida', 'ghaziabad', 'gurgaon', 'faridabad', 'bareilly', 'aligarh'], featured: true },
  { slug: 'gurgaon', name: 'Gurgaon', state: 'Haryana', region: 'Delhi NCR', nearbySlugs: ['delhi', 'noida', 'faridabad'] },
  { slug: 'faridabad', name: 'Faridabad', state: 'Haryana', region: 'Delhi NCR', nearbySlugs: ['delhi', 'noida', 'gurgaon'] },
  { slug: 'mumbai', name: 'Mumbai', state: 'Maharashtra', areas: ['Bandra', 'Andheri', 'Mira Road', 'Kurla', 'Byculla', 'Navi Mumbai'], nearbySlugs: ['thane', 'navi-mumbai', 'pune', 'surat'], featured: true },
  { slug: 'thane', name: 'Thane', state: 'Maharashtra', nearbySlugs: ['mumbai', 'navi-mumbai', 'pune'] },
  { slug: 'navi-mumbai', name: 'Navi Mumbai', state: 'Maharashtra', nearbySlugs: ['mumbai', 'thane', 'pune'] },
  { slug: 'pune', name: 'Pune', state: 'Maharashtra', nearbySlugs: ['mumbai', 'aurangabad', 'nagpur'], featured: true },
  { slug: 'aurangabad', name: 'Aurangabad', state: 'Maharashtra', nearbySlugs: ['pune', 'mumbai', 'nagpur', 'hyderabad'] },
  { slug: 'nagpur', name: 'Nagpur', state: 'Maharashtra', nearbySlugs: ['pune', 'bhopal', 'hyderabad'] },
  { slug: 'hyderabad', name: 'Hyderabad', state: 'Telangana', areas: ['Banjara Hills', 'Tolichowki', 'Mehdipatnam', 'Charminar', 'Gachibowli'], nearbySlugs: ['bengaluru', 'pune', 'mumbai', 'chennai'], featured: true },
  { slug: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', nearbySlugs: ['hyderabad', 'chennai', 'mumbai', 'kozhikode'], featured: true },
  { slug: 'chennai', name: 'Chennai', state: 'Tamil Nadu', nearbySlugs: ['bengaluru', 'hyderabad', 'kozhikode'] },
  { slug: 'kolkata', name: 'Kolkata', state: 'West Bengal', nearbySlugs: ['patna', 'ranchi', 'guwahati'], featured: true },
  { slug: 'patna', name: 'Patna', state: 'Bihar', nearbySlugs: ['lucknow', 'varanasi', 'ranchi', 'kolkata'], featured: true },
  { slug: 'ranchi', name: 'Ranchi', state: 'Jharkhand', nearbySlugs: ['patna', 'kolkata', 'jamshedpur'] },
  { slug: 'jamshedpur', name: 'Jamshedpur', state: 'Jharkhand', nearbySlugs: ['ranchi', 'kolkata', 'patna'] },
  { slug: 'bhopal', name: 'Bhopal', state: 'Madhya Pradesh', nearbySlugs: ['indore', 'nagpur', 'jaipur', 'lucknow'], featured: true },
  { slug: 'indore', name: 'Indore', state: 'Madhya Pradesh', nearbySlugs: ['bhopal', 'ahmedabad', 'jaipur'] },
  { slug: 'jaipur', name: 'Jaipur', state: 'Rajasthan', nearbySlugs: ['ajmer', 'delhi', 'agra', 'ahmedabad'], featured: true },
  { slug: 'ajmer', name: 'Ajmer', state: 'Rajasthan', nearbySlugs: ['jaipur', 'delhi', 'ahmedabad'] },
  { slug: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', nearbySlugs: ['surat', 'vadodara', 'mumbai', 'jaipur'], featured: true },
  { slug: 'surat', name: 'Surat', state: 'Gujarat', nearbySlugs: ['ahmedabad', 'vadodara', 'mumbai'] },
  { slug: 'vadodara', name: 'Vadodara', state: 'Gujarat', nearbySlugs: ['ahmedabad', 'surat', 'indore'] },
  { slug: 'dehradun', name: 'Dehradun', state: 'Uttarakhand', nearbySlugs: ['haldwani', 'saharanpur', 'bareilly', 'delhi'] },
  { slug: 'haldwani', name: 'Haldwani', state: 'Uttarakhand', nearbySlugs: ['bareilly', 'pilibhit', 'rampur', 'dehradun'] },
  { slug: 'roorkee', name: 'Roorkee', state: 'Uttarakhand', nearbySlugs: ['haridwar', 'saharanpur', 'dehradun', 'muzaffarnagar'] },
  { slug: 'haridwar', name: 'Haridwar', state: 'Uttarakhand', nearbySlugs: ['roorkee', 'dehradun', 'saharanpur', 'bijnor'] },
  { slug: 'kashipur', name: 'Kashipur', state: 'Uttarakhand', nearbySlugs: ['moradabad', 'rampur', 'haldwani', 'bareilly'] },
  { slug: 'rudrapur', name: 'Rudrapur', state: 'Uttarakhand', nearbySlugs: ['haldwani', 'bareilly', 'rampur', 'kashipur'] },
  { slug: 'srinagar', name: 'Srinagar', state: 'Jammu & Kashmir', nearbySlugs: ['chandigarh', 'delhi', 'dehradun', 'jammu'], featured: true },
  { slug: 'jammu', name: 'Jammu', state: 'Jammu & Kashmir', nearbySlugs: ['srinagar', 'chandigarh', 'ludhiana', 'delhi'] },
  { slug: 'chandigarh', name: 'Chandigarh', state: 'Chandigarh', nearbySlugs: ['delhi', 'dehradun', 'srinagar', 'ludhiana'] },
  { slug: 'ludhiana', name: 'Ludhiana', state: 'Punjab', nearbySlugs: ['chandigarh', 'amritsar', 'jalandhar', 'delhi'] },
  { slug: 'amritsar', name: 'Amritsar', state: 'Punjab', nearbySlugs: ['ludhiana', 'jalandhar', 'chandigarh'] },
  { slug: 'jalandhar', name: 'Jalandhar', state: 'Punjab', nearbySlugs: ['ludhiana', 'amritsar', 'chandigarh'] },
  { slug: 'panipat', name: 'Panipat', state: 'Haryana', nearbySlugs: ['delhi', 'gurgaon', 'karnal', 'meerut'] },
  { slug: 'rohtak', name: 'Rohtak', state: 'Haryana', nearbySlugs: ['delhi', 'gurgaon', 'faridabad'] },
  { slug: 'guwahati', name: 'Guwahati', state: 'Assam', nearbySlugs: ['kolkata', 'patna'] },
  { slug: 'kozhikode', name: 'Kozhikode', state: 'Kerala', nearbySlugs: ['kochi', 'bengaluru', 'chennai', 'malappuram'] },
  { slug: 'kochi', name: 'Kochi', state: 'Kerala', nearbySlugs: ['kozhikode', 'bengaluru', 'chennai', 'thrissur'] },
  { slug: 'malappuram', name: 'Malappuram', state: 'Kerala', nearbySlugs: ['kozhikode', 'kochi', 'kannur', 'thrissur'] },
  { slug: 'kannur', name: 'Kannur', state: 'Kerala', nearbySlugs: ['kozhikode', 'malappuram', 'mangaluru'] },
  { slug: 'thrissur', name: 'Thrissur', state: 'Kerala', nearbySlugs: ['kochi', 'malappuram', 'kozhikode'] },
  { slug: 'thiruvananthapuram', name: 'Thiruvananthapuram', state: 'Kerala', nearbySlugs: ['kochi', 'kozhikode', 'madurai'] },

  // MORE UTTAR PRADESH CITIES
  { slug: 'azamgarh', name: 'Azamgarh', state: 'Uttar Pradesh', region: 'Purvanchal', nearbySlugs: ['mau', 'varanasi', 'gorakhpur', 'lucknow'] },
  { slug: 'mau', name: 'Mau', state: 'Uttar Pradesh', region: 'Purvanchal', nearbySlugs: ['azamgarh', 'varanasi', 'gorakhpur'] },
  { slug: 'jaunpur', name: 'Jaunpur', state: 'Uttar Pradesh', region: 'Purvanchal', nearbySlugs: ['varanasi', 'azamgarh', 'prayagraj', 'lucknow'] },
  { slug: 'firozabad', name: 'Firozabad', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['agra', 'aligarh', 'etawah', 'kanpur'] },
  { slug: 'mathura', name: 'Mathura', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['agra', 'aligarh', 'delhi', 'faridabad'] },
  { slug: 'bulandshahr', name: 'Bulandshahr', state: 'Uttar Pradesh', region: 'Western UP', nearbySlugs: ['aligarh', 'noida', 'ghaziabad', 'meerut'] },
  { slug: 'sitapur', name: 'Sitapur', state: 'Uttar Pradesh', region: 'Awadh', nearbySlugs: ['lucknow', 'shahjahanpur', 'bareilly', 'barabanki'] },
  { slug: 'bahraich', name: 'Bahraich', state: 'Uttar Pradesh', region: 'Awadh', nearbySlugs: ['lucknow', 'barabanki', 'gonda', 'sitapur'] },
  { slug: 'barabanki', name: 'Barabanki', state: 'Uttar Pradesh', region: 'Awadh', nearbySlugs: ['lucknow', 'ayodhya', 'sitapur', 'bahraich'] },
  { slug: 'ayodhya', name: 'Ayodhya', state: 'Uttar Pradesh', region: 'Awadh', nearbySlugs: ['lucknow', 'barabanki', 'sultanpur', 'gorakhpur'] },
  { slug: 'sultanpur', name: 'Sultanpur', state: 'Uttar Pradesh', region: 'Awadh', nearbySlugs: ['lucknow', 'ayodhya', 'prayagraj', 'jaunpur'] },
  { slug: 'jhansi', name: 'Jhansi', state: 'Uttar Pradesh', region: 'Bundelkhand', nearbySlugs: ['kanpur', 'gwalior', 'agra', 'bhopal'] },
  { slug: 'etawah', name: 'Etawah', state: 'Uttar Pradesh', region: 'Central UP', nearbySlugs: ['kanpur', 'agra', 'firozabad'] },
  { slug: 'budaun', name: 'Budaun', state: 'Uttar Pradesh', region: 'Rohilkhand', nearbySlugs: ['bareilly', 'aligarh', 'badaun', 'moradabad'] },

  // BIHAR & JHARKHAND
  { slug: 'darbhanga', name: 'Darbhanga', state: 'Bihar', nearbySlugs: ['patna', 'muzaffarpur', 'purnia', 'kishanganj'] },
  { slug: 'muzaffarpur', name: 'Muzaffarpur', state: 'Bihar', nearbySlugs: ['patna', 'darbhanga', 'gaya'] },
  { slug: 'purnia', name: 'Purnia', state: 'Bihar', nearbySlugs: ['kishanganj', 'bhagalpur', 'patna', 'siliguri'] },
  { slug: 'kishanganj', name: 'Kishanganj', state: 'Bihar', nearbySlugs: ['purnia', 'siliguri', 'patna', 'malda'] },
  { slug: 'gaya', name: 'Gaya', state: 'Bihar', nearbySlugs: ['patna', 'ranchi', 'dhanbad'] },
  { slug: 'bhagalpur', name: 'Bhagalpur', state: 'Bihar', nearbySlugs: ['patna', 'purnia', 'dhanbad'] },
  { slug: 'dhanbad', name: 'Dhanbad', state: 'Jharkhand', nearbySlugs: ['ranchi', 'jamshedpur', 'asansol', 'patna'] },

  // WEST BENGAL & ODISHA
  { slug: 'asansol', name: 'Asansol', state: 'West Bengal', nearbySlugs: ['kolkata', 'durgapur', 'dhanbad'] },
  { slug: 'durgapur', name: 'Durgapur', state: 'West Bengal', nearbySlugs: ['asansol', 'kolkata', 'dhanbad'] },
  { slug: 'siliguri', name: 'Siliguri', state: 'West Bengal', nearbySlugs: ['kishanganj', 'malda', 'kolkata', 'guwahati'] },
  { slug: 'malda', name: 'Malda', state: 'West Bengal', nearbySlugs: ['murshidabad', 'siliguri', 'kolkata'] },
  { slug: 'murshidabad', name: 'Murshidabad', state: 'West Bengal', nearbySlugs: ['malda', 'kolkata', 'asansol'] },
  { slug: 'bhubaneswar', name: 'Bhubaneswar', state: 'Odisha', nearbySlugs: ['cuttack', 'kolkata', 'hyderabad'] },
  { slug: 'cuttack', name: 'Cuttack', state: 'Odisha', nearbySlugs: ['bhubaneswar', 'kolkata'] },

  // MAHARASHTRA, GUJARAT, RAJASTHAN & MP
  { slug: 'nashik', name: 'Nashik', state: 'Maharashtra', nearbySlugs: ['malegaon', 'mumbai', 'pune', 'aurangabad'] },
  { slug: 'malegaon', name: 'Malegaon', state: 'Maharashtra', nearbySlugs: ['nashik', 'aurangabad', 'surat', 'mumbai'] },
  { slug: 'solapur', name: 'Solapur', state: 'Maharashtra', nearbySlugs: ['pune', 'kolhapur', 'hyderabad', 'kalaburagi'] },
  { slug: 'amravati', name: 'Amravati', state: 'Maharashtra', nearbySlugs: ['nagpur', 'akola', 'aurangabad'] },
  { slug: 'akola', name: 'Akola', state: 'Maharashtra', nearbySlugs: ['amravati', 'nagpur', 'aurangabad'] },
  { slug: 'nanded', name: 'Nanded', state: 'Maharashtra', nearbySlugs: ['aurangabad', 'hyderabad', 'parbhani'] },
  { slug: 'kolhapur', name: 'Kolhapur', state: 'Maharashtra', nearbySlugs: ['pune', 'belagavi', 'solapur'] },
  { slug: 'rajkot', name: 'Rajkot', state: 'Gujarat', nearbySlugs: ['ahmedabad', 'vadodara', 'surat'] },
  { slug: 'kota', name: 'Kota', state: 'Rajasthan', nearbySlugs: ['jaipur', 'udaipur', 'indore'] },
  { slug: 'udaipur', name: 'Udaipur', state: 'Rajasthan', nearbySlugs: ['ajmer', 'kota', 'ahmedabad'] },
  { slug: 'jodhpur', name: 'Jodhpur', state: 'Rajasthan', nearbySlugs: ['jaipur', 'ajmer', 'udaipur'] },
  { slug: 'jabalpur', name: 'Jabalpur', state: 'Madhya Pradesh', nearbySlugs: ['bhopal', 'nagpur', 'indore'] },
  { slug: 'ujjain', name: 'Ujjain', state: 'Madhya Pradesh', nearbySlugs: ['indore', 'bhopal', 'kota'] },
  { slug: 'gwalior', name: 'Gwalior', state: 'Madhya Pradesh', nearbySlugs: ['agra', 'jhansi', 'bhopal'] },
  { slug: 'raipur', name: 'Raipur', state: 'Chhattisgarh', nearbySlugs: ['bilaspur', 'nagpur', 'bhopal'] },
  { slug: 'bilaspur', name: 'Bilaspur', state: 'Chhattisgarh', nearbySlugs: ['raipur', 'jabalpur', 'ranchi'] },

  // SOUTH INDIA (TELANGANA, AP, KARNATAKA, TAMIL NADU)
  { slug: 'warangal', name: 'Warangal', state: 'Telangana', nearbySlugs: ['hyderabad', 'karimnagar', 'nizamabad'] },
  { slug: 'nizamabad', name: 'Nizamabad', state: 'Telangana', nearbySlugs: ['hyderabad', 'nanded', 'karimnagar'] },
  { slug: 'karimnagar', name: 'Karimnagar', state: 'Telangana', nearbySlugs: ['hyderabad', 'warangal', 'nizamabad'] },
  { slug: 'kurnool', name: 'Kurnool', state: 'Andhra Pradesh', nearbySlugs: ['hyderabad', 'bengaluru', 'vijayawada'] },
  { slug: 'vijayawada', name: 'Vijayawada', state: 'Andhra Pradesh', nearbySlugs: ['hyderabad', 'visakhapatnam', 'chennai'] },
  { slug: 'visakhapatnam', name: 'Visakhapatnam', state: 'Andhra Pradesh', nearbySlugs: ['vijayawada', 'hyderabad', 'bhubaneswar'] },
  { slug: 'mysuru', name: 'Mysuru', state: 'Karnataka', nearbySlugs: ['bengaluru', 'mangaluru', 'kozhikode'] },
  { slug: 'mangaluru', name: 'Mangaluru', state: 'Karnataka', nearbySlugs: ['bengaluru', 'mysuru', 'kannur'] },
  { slug: 'hubballi', name: 'Hubballi', state: 'Karnataka', nearbySlugs: ['belagavi', 'bengaluru', 'kalaburagi'] },
  { slug: 'belagavi', name: 'Belagavi', state: 'Karnataka', nearbySlugs: ['kolhapur', 'hubballi', 'pune'] },
  { slug: 'kalaburagi', name: 'Kalaburagi', state: 'Karnataka', nearbySlugs: ['solapur', 'hyderabad', 'hubballi'] },
  { slug: 'coimbatore', name: 'Coimbatore', state: 'Tamil Nadu', nearbySlugs: ['chennai', 'madurai', 'kochi'] },
  { slug: 'madurai', name: 'Madurai', state: 'Tamil Nadu', nearbySlugs: ['chennai', 'coimbatore', 'tiruchirappalli'] },
  { slug: 'tiruchirappalli', name: 'Tiruchirappalli', state: 'Tamil Nadu', nearbySlugs: ['chennai', 'madurai', 'coimbatore'] },
];

export const SEO_SECTS = [
  { slug: 'sunni', name: 'Sunni' },
  { slug: 'barelvi', name: 'Barelvi' },
  { slug: 'deobandi', name: 'Deobandi' },
  { slug: 'hanafi', name: 'Hanafi' },
  { slug: 'shia', name: 'Shia' },
  { slug: 'ahl-e-hadees', name: 'Ahl-e-Hadees' },
  { slug: 'syed', name: 'Syed' },
  { slug: 'sheikh', name: 'Sheikh' },
  { slug: 'pathan', name: 'Pathan' },
  { slug: 'ansari', name: 'Ansari' },
  { slug: 'siddiqui', name: 'Siddiqui' },
  { slug: 'qureshi', name: 'Qureshi' },
  { slug: 'khan', name: 'Khan' },
  { slug: 'malik', name: 'Malik' },
  { slug: 'mansoori', name: 'Mansoori' },
  { slug: 'saifi', name: 'Saifi' },
];

export const SEO_PROFESSIONS = [
  { slug: 'doctor', name: 'Doctor' },
  { slug: 'engineer', name: 'Engineer' },
  { slug: 'software-engineer', name: 'Software Engineer' },
  { slug: 'ca', name: 'Chartered Accountant (CA)' },
  { slug: 'advocate', name: 'Advocate & Lawyer' },
  { slug: 'teacher', name: 'Teacher & Professor' },
  { slug: 'government-job', name: 'Government Officer' },
  { slug: 'business', name: 'Business & Entrepreneur' },
  { slug: 'nri', name: 'NRI & Abroad Settled' },
];

export const SEO_INTERNATIONAL_CITIES: SeoCityInfo[] = [
  { slug: 'dubai', name: 'Dubai', state: 'UAE', country: 'United Arab Emirates', countryCode: 'AE', region: 'GCC / Gulf', areas: ['Deira', 'Bur Dubai', 'Dubai Marina', 'Al Nahda', 'Jumeirah', 'Sharjah Border'], nearbySlugs: ['abu-dhabi', 'sharjah', 'doha', 'riyadh', 'mumbai', 'delhi'], featured: true },
  { slug: 'abu-dhabi', name: 'Abu Dhabi', state: 'UAE', country: 'United Arab Emirates', countryCode: 'AE', region: 'GCC / Gulf', nearbySlugs: ['dubai', 'sharjah', 'doha', 'muscat'], featured: true },
  { slug: 'sharjah', name: 'Sharjah', state: 'UAE', country: 'United Arab Emirates', countryCode: 'AE', region: 'GCC / Gulf', nearbySlugs: ['dubai', 'abu-dhabi', 'doha'] },
  { slug: 'riyadh', name: 'Riyadh', state: 'Saudi Arabia', country: 'Saudi Arabia', countryCode: 'SA', region: 'GCC / Gulf', nearbySlugs: ['jeddah', 'dammam', 'dubai', 'doha', 'hyderabad', 'lucknow'], featured: true },
  { slug: 'jeddah', name: 'Jeddah', state: 'Saudi Arabia', country: 'Saudi Arabia', countryCode: 'SA', region: 'GCC / Gulf', nearbySlugs: ['riyadh', 'dammam', 'dubai', 'hyderabad'], featured: true },
  { slug: 'dammam', name: 'Dammam', state: 'Saudi Arabia', country: 'Saudi Arabia', countryCode: 'SA', region: 'GCC / Gulf', nearbySlugs: ['riyadh', 'jeddah', 'manama', 'dubai'] },
  { slug: 'doha', name: 'Doha', state: 'Qatar', country: 'Qatar', countryCode: 'QA', region: 'GCC / Gulf', nearbySlugs: ['dubai', 'abu-dhabi', 'riyadh', 'kuwait-city'], featured: true },
  { slug: 'kuwait-city', name: 'Kuwait City', state: 'Kuwait', country: 'Kuwait', countryCode: 'KW', region: 'GCC / Gulf', nearbySlugs: ['doha', 'dubai', 'riyadh', 'manama'] },
  { slug: 'muscat', name: 'Muscat', state: 'Oman', country: 'Oman', countryCode: 'OM', region: 'GCC / Gulf', nearbySlugs: ['dubai', 'abu-dhabi', 'doha', 'mumbai'] },
  { slug: 'manama', name: 'Manama', state: 'Bahrain', country: 'Bahrain', countryCode: 'BH', region: 'GCC / Gulf', nearbySlugs: ['dammam', 'doha', 'dubai', 'riyadh'] },
  { slug: 'london', name: 'London', state: 'United Kingdom', country: 'United Kingdom', countryCode: 'GB', region: 'UK & Europe', areas: ['East London', 'Ilford', 'Whitechapel', 'Wembley', 'Hounslow', 'Slough'], nearbySlugs: ['birmingham', 'manchester', 'dubai', 'delhi', 'mumbai'], featured: true },
  { slug: 'birmingham', name: 'Birmingham', state: 'United Kingdom', country: 'United Kingdom', countryCode: 'GB', region: 'UK & Europe', nearbySlugs: ['london', 'manchester', 'dubai'] },
  { slug: 'manchester', name: 'Manchester', state: 'United Kingdom', country: 'United Kingdom', countryCode: 'GB', region: 'UK & Europe', nearbySlugs: ['london', 'birmingham', 'dubai'] },
  { slug: 'new-york', name: 'New York', state: 'USA', country: 'United States', countryCode: 'US', region: 'North America', nearbySlugs: ['chicago', 'houston', 'toronto', 'london', 'hyderabad'], featured: true },
  { slug: 'chicago', name: 'Chicago', state: 'USA', country: 'United States', countryCode: 'US', region: 'North America', nearbySlugs: ['new-york', 'houston', 'dallas', 'toronto'] },
  { slug: 'houston', name: 'Houston', state: 'USA', country: 'United States', countryCode: 'US', region: 'North America', nearbySlugs: ['dallas', 'new-york', 'chicago', 'hyderabad'] },
  { slug: 'dallas', name: 'Dallas', state: 'USA', country: 'United States', countryCode: 'US', region: 'North America', nearbySlugs: ['houston', 'chicago', 'new-york'] },
  { slug: 'toronto', name: 'Toronto', state: 'Canada', country: 'Canada', countryCode: 'CA', region: 'North America', nearbySlugs: ['vancouver', 'new-york', 'chicago', 'london'], featured: true },
  { slug: 'vancouver', name: 'Vancouver', state: 'Canada', country: 'Canada', countryCode: 'CA', region: 'North America', nearbySlugs: ['toronto', 'new-york', 'london'] },
  { slug: 'sydney', name: 'Sydney', state: 'Australia', country: 'Australia', countryCode: 'AU', region: 'Asia-Pacific', nearbySlugs: ['melbourne', 'singapore', 'dubai'] },
  { slug: 'melbourne', name: 'Melbourne', state: 'Australia', country: 'Australia', countryCode: 'AU', region: 'Asia-Pacific', nearbySlugs: ['sydney', 'singapore', 'dubai'] },
  { slug: 'singapore', name: 'Singapore', state: 'Singapore', country: 'Singapore', countryCode: 'SG', region: 'Asia-Pacific', nearbySlugs: ['kuala-lumpur', 'sydney', 'dubai', 'chennai'] },
  { slug: 'kuala-lumpur', name: 'Kuala Lumpur', state: 'Malaysia', country: 'Malaysia', countryCode: 'MY', region: 'Asia-Pacific', nearbySlugs: ['singapore', 'dubai', 'chennai'] },
];

export const SEO_NICHE_INTENTS = [
  { slug: 'top-muslim-matrimony-site-in-india', label: 'Top Muslim Matrimony Site & Verified Shaadi Services India', short: 'Top Matrimony Site' },
  { slug: 'top-10-muslim-matrimony-sites', label: 'Top 10 Muslim Matrimony Sites & Halal Nikah Apps in India', short: 'Top 10 Matrimony' },
  { slug: 'top-muslim-marriage-bureau-india', label: 'Top Muslim Marriage Bureau & Direct Family Rishte Services', short: 'Top Marriage Bureau' },
  { slug: 'top-muslim-shaadi-site', label: 'Top Muslim Shaadi Site & Online Rishte Platform', short: 'Top Shaadi Site' },
  { slug: 'top-matrimony-services-india', label: 'Top Muslim Matrimony Services & Verified Rishte', short: 'Top Matrimony Services' },
  { slug: 'second-marriage-muslim-matrimony', label: 'Muslim Second Marriage & Remarriage', short: 'Second Marriage' },
  { slug: 'divorced-muslim-matrimony', label: 'Divorced & Khula Muslim Matrimony', short: 'Divorced Rishte' },
  { slug: 'widow-muslim-matrimony', label: 'Widow & Widower Muslim Matrimony', short: 'Widow Rishte' },
  { slug: 'nri-muslim-matrimony', label: 'NRI Muslim Matrimony (UAE, Saudi, UK, USA, Canada)', short: 'NRI Matrimony' },
  { slug: 'hafiz-alim-muslim-rishte', label: 'Hafiz, Alim & Practicing Muslim Rishte', short: 'Hafiz & Alim' },
  { slug: 'online-muslim-shadi', label: 'Online Muslim Shadi & Halal Nikah India', short: 'Online Muslim Shadi' },
  { slug: 'free-muslim-rishte', label: 'Free Muslim Rishte & Matrimony Registration', short: 'Free Muslim Rishte' },
  { slug: 'halal-nikah-india', label: '100% Halal Nikah & Pakiza Rishte India', short: 'Halal Nikah' },
];

function titleCase(str: string): string {
  return str
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export interface ParsedSeoPage {
  slug: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  city?: SeoCityInfo;
  sectName?: string;
  professionName?: string;
  intent?: 'brides' | 'grooms' | 'bureau' | 'second-marriage' | 'nri' | 'practicing' | 'shadi' | 'general';
  introParagraph: string;
  localDetailsParagraph: string;
  relatedLinks: { label: string; href: string }[];
  faqs: { q: string; a: string }[];
}

export function parseMatrimonySlug(rawSlug: string): ParsedSeoPage {
  const slug = decodeURIComponent(rawSlug || '').toLowerCase().trim().replace(/\/+$/, '');

  // 1. Match known curated Indian OR International/NRI city, OR dynamically extract ANY city from URL pattern!
  const ALL_CURATED_CITIES = [...SEO_CITIES, ...SEO_INTERNATIONAL_CITIES];
  let city = ALL_CURATED_CITIES.find(
    (c) =>
      slug === `${c.slug}-muslim-matrimony` ||
      slug.endsWith(`-in-${c.slug}`) ||
      slug === c.slug ||
      slug.startsWith(`${c.slug}-`)
  );

  if (!city) {
    const inMatch = slug.match(/-in-([a-z0-9-]+)$/);
    const prefixMatch = slug.match(/^([a-z0-9-]+)-(?:muslim-matrimony|muslim-rishte|nikah-bureau|marriage-bureau|brides|grooms|shaadi|shadi)$/);
    const extracted = inMatch?.[1] || prefixMatch?.[1];
    if (extracted && extracted.length >= 2 && extracted !== 'india' && !extracted.includes('pakistan')) {
      const dynamicName = titleCase(extracted);
      city = {
        slug: extracted,
        name: dynamicName,
        state: 'India',
        country: 'India',
        countryCode: 'IN',
        nearbySlugs: ['bareilly', 'delhi', 'lucknow', 'mumbai', 'hyderabad'],
      };
    }
  }

  const sect = SEO_SECTS.find((s) => slug.startsWith(`${s.slug}-`) || slug === s.slug || slug.includes(`-${s.slug}-`));
  const prof = SEO_PROFESSIONS.find((p) => slug.includes(`-${p.slug}-`) || slug.startsWith(`muslim-${p.slug}`) || slug.endsWith(`-${p.slug}-rishte`));
  const intent: ParsedSeoPage['intent'] =
    (slug.includes('second-marriage') || slug.includes('divorce') || slug.includes('khula') || slug.includes('widow') || slug.includes('remarriage')) ? 'second-marriage' :
    (slug.includes('nri') || slug.includes('dubai') || slug.includes('saudi') || slug.includes('abroad')) ? 'nri' :
    (slug.includes('hafiz') || slug.includes('alim') || slug.includes('alima') || slug.includes('practicing')) ? 'practicing' :
    (slug.includes('shadi') || slug.includes('shaadi') || slug.includes('free-muslim') || slug.includes('pakiza') || slug.includes('halal-nikah')) ? 'shadi' :
    slug.includes('bride') ? 'brides' :
    slug.includes('groom') ? 'grooms' :
    (slug.includes('bureau') || slug.includes('marriage-agency')) ? 'bureau' :
    'general';

  const prettyTitle = titleCase(slug);

  let h1 = `${prettyTitle} – Verified Muslim Rishte`;
  let metaTitle = `${prettyTitle} | OTP & ID Verified Muslim Matrimony – Nikah Qubool`;
  let metaDescription = `Find OTP & ID verified Muslim brides and grooms for ${prettyTitle} on Nikah Qubool. Selfie & mobile OTP verified profiles, private photo lock, and Halal matchmaking across India.`;

  if (intent === 'second-marriage') {
    const loc = city ? ` in ${city.name}, ${city.state}` : ' in India';
    h1 = `Muslim Second Marriage, Divorced & Widow Rishte${loc}`;
    metaTitle = `Muslim Second Marriage & Divorced Matrimony${loc} | Nikah Qubool`;
    metaDescription = `Dignified, respectful Muslim second marriage, divorced, khula, and widow/widower rishte${loc} on Nikah Qubool. OTP & ID verified identities and strict private photo protection.`;
  } else if (intent === 'nri') {
    const loc = city ? ` for ${city.name} Families` : ' (UAE, Saudi, UK, USA, Canada)';
    h1 = `NRI Muslim Matrimony – Verified Overseas Brides & Grooms${loc}`;
    metaTitle = `NRI Muslim Matrimony India${loc} | Nikah Qubool`;
    metaDescription = `Connect with verified NRI Muslim doctors, engineers, and professionals settled in UAE, Saudi Arabia, UK, USA, Canada & Australia seeking Indian Muslim matches on Nikah Qubool.`;
  } else if (intent === 'practicing') {
    const loc = city ? ` in ${city.name}` : ' Across India';
    h1 = `Hafiz, Alim & Practicing Muslim Rishte${loc}`;
    metaTitle = `Hafiz, Alim & Practicing Muslim Matrimony${loc} | Nikah Qubool`;
    metaDescription = `Find Deendar, practicing Muslim brides and grooms (Hafiz-e-Quran, Alim, Alima, Namazi families)${loc} on Nikah Qubool Halal Matrimony with strict Haya and photo privacy.`;
  } else if (intent === 'shadi') {
    const loc = city ? ` in ${city.name}, ${city.state}` : ' in India';
    h1 = `Online Muslim Shaadi, Matrimony & Verified Rishte${loc}`;
    metaTitle = `Muslim Shaadi & Free Rishte${loc} | Nikah Qubool Matrimony`;
    metaDescription = `Register free for Muslim Shaadi & verified rishte${loc} on Nikah Qubool™ (Nikah Qubool Matrimony Pvt. Ltd.). OTP & ID verified profiles across India with strict photo privacy.`;
  } else if (city && intent === 'brides') {
    h1 = `Muslim Brides in ${city.name}, ${city.state} – Verified Proposals`;
    metaTitle = `Muslim Brides in ${city.name} – OTP & ID Verified ${city.name} Muslim Girls Rishte | Nikah Qubool`;
    metaDescription = `Search verified, educated Muslim brides in ${city.name}, ${city.state} on Nikah Qubool. Sunni, Barelvi, Deobandi, Shia, Syed, Pathan & Ansari bride profiles with private photo albums.`;
  } else if (city && intent === 'grooms') {
    h1 = `Muslim Grooms in ${city.name}, ${city.state} – Verified Proposals`;
    metaTitle = `Muslim Grooms in ${city.name} – Verified ${city.name} Muslim Boys Rishte | Nikah Qubool`;
    metaDescription = `Connect with well-settled, verified Muslim grooms in ${city.name}, ${city.state} (Doctors, Engineers, Business, Govt Officers) on Nikah Qubool Halal Matrimony.`;
  } else if (city && intent === 'bureau') {
    h1 = `Best Muslim Marriage Bureau in ${city.name}, ${city.state} – Nikah Qubool`;
    metaTitle = `Muslim Marriage Bureau in ${city.name} | Verified Rishte – Nikah Qubool`;
    metaDescription = `Looking for a trusted Muslim marriage bureau in ${city.name}? Nikah Qubool offers OTP & ID verified Muslim rishte & shaadi proposals in ${city.name} with zero broker fees.`;
  } else if (city && sect) {
    h1 = `${sect.name} Muslim Rishte in ${city.name}, ${city.state}`;
    metaTitle = `${sect.name} Rishte in ${city.name} – Verified ${sect.name} Matrimony | Nikah Qubool`;
    metaDescription = `Search OTP & ID verified ${sect.name} Muslim brides and grooms in ${city.name}, ${city.state} on Nikah Qubool. Private photo albums, selfie verification, and respectful family matchmaking.`;
  } else if (city) {
    h1 = `${city.name} Muslim Matrimony, Shaadi & Marriage Bureau – Verified Rishte`;
    metaTitle = `${city.name} Muslim Matrimony & Shaadi | Trusted Rishte in ${city.name}, ${city.state}`;
    metaDescription = `Find verified Muslim shaadi, matrimony & marriage bureau rishte in ${city.name}, ${city.state} on Nikah Qubool™. Sunni, Shia, Syed, Pathan & Ansari profiles with photo privacy.`;
  } else if (prof) {
    h1 = `Muslim ${prof.name} Rishte & Matrimony Proposals in India`;
    metaTitle = `Muslim ${prof.name} Matrimony – Verified ${prof.name} Brides & Grooms | Nikah Qubool`;
    metaDescription = `Connect with educated, verified Muslim ${prof.name} brides and grooms across Bareilly, Delhi, Lucknow, Mumbai, Hyderabad & India on Nikah Qubool Matrimony.`;
  } else if (sect) {
    h1 = `${sect.name} Muslim Matrimony – Verified ${sect.name} Rishte Across India`;
    metaTitle = `${sect.name} Muslim Matrimony India – Verified ${sect.name} Brides & Grooms | Nikah Qubool`;
    metaDescription = `Explore OTP & ID verified ${sect.name} Muslim brides and grooms across Bareilly, Delhi, Lucknow, Mumbai & India on Nikah Qubool with strict photo privacy and OTP verification.`;
  }

  const cityName = city?.name || 'India';
  const stateName = city?.state || 'India';
  const areasText = city?.areas?.length
    ? `Families across major localities including ${city.areas.join(', ')} trust Nikah Qubool for dignified, verified Nikah proposals.`
    : `Respected families across ${cityName} and nearby ${stateName} districts use Nikah Qubool to connect safely for serious Nikah proposals.`;

  const introParagraph = city
    ? `Nikah Qubool connects sincere, educated Muslim brides and grooms in ${city.name}, ${city.state}${sect ? ` specifically from the ${sect.name} community` : ''}. Every profile undergoes mobile OTP authentication, optional live selfie & Government ID verification, and comes with full Private Photo Album Allow/Deny controls so families can explore matches with complete peace of mind.`
    : `Nikah Qubool is India's privacy-first Halal Muslim matrimony platform for ${prettyTitle}. Filter verified profiles by city, age, height, education, profession, sect, biradari, and religious practice while keeping your family's photos and contact details completely protected.`;

  const localDetailsParagraph = city?.slug === 'bareilly'
    ? `Headquartered right at SA-15, Deen Dayal Puram, Bareilly (UP 243001), Nikah Qubool is Bareilly's #1 dedicated Muslim matrimony platform. ${areasText} Whether you are looking for Sunni, Barelvi, Deobandi, Syed, Pathan, Sheikh, Ansari, Qureshi, or educated doctor/engineer proposals from Bareilly and Rohilkhand, register free in 2 minutes to browse live verified matches.`
    : `${areasText} Create your free profile today to access live online matches, shortlist compatible proposals, request private photo access respectfully, and connect directly with verified families in ${cityName}.`;

  const keywords = Array.from(
    new Set([
      prettyTitle,
      city ? `Top Muslim Matrimony in ${city.name}` : 'Top Muslim Matrimony Site India',
      city ? `Top Muslim Marriage Bureau in ${city.name}` : 'Top Muslim Marriage Bureau India',
      city ? `${city.name} Muslim Matrimony` : 'Muslim Matrimony India',
      city ? `Muslim Rishte in ${city.name}` : 'Top Muslim Rishte India',
      city ? `${city.name} Muslim Shaadi` : 'Top Muslim Shaadi Site',
      city ? `Best Matrimony Services in ${city.name}` : 'Top Matrimony Services India',
      city ? `Muslim Brides in ${city.name}` : 'Muslim Brides India',
      city ? `Muslim Grooms in ${city.name}` : 'Muslim Grooms India',
      city ? `${city.name} Nikah Bureau` : 'Halal Nikah India',
      sect ? `${sect.name} Matrimony ${cityName}` : 'Syed Pathan Ansari Rishte',
      prof ? `Muslim ${prof.name} Matrimony` : 'Nikah Qubool Matrimony',
      'Top 10 Muslim Matrimony Sites',
      'Nikah Qubool',
    ])
  );

  // Build rich internal links for SEO crawl depth
  const relatedLinks: { label: string; href: string }[] = [];
  if (city?.nearbySlugs) {
    city.nearbySlugs.forEach((nSlug) => {
      const nCity = ALL_CURATED_CITIES.find((c) => c.slug === nSlug);
      if (nCity) {
        relatedLinks.push({
          label: `Muslim Matrimony in ${nCity.name}`,
          href: nCity.slug === 'bareilly' ? '/matrimony/bareilly-muslim-matrimony' : `/matrimony/muslim-matrimony-in-${nCity.slug}`,
        });
      }
    });
  }
  const targetCitySlug = city?.slug || 'bareilly';
  const targetCityLabel = city?.name || 'Bareilly';
  ['sunni', 'barelvi', 'deobandi', 'syed', 'pathan', 'ansari'].forEach((sSlug) => {
    const sObj = SEO_SECTS.find((s) => s.slug === sSlug);
    if (sObj) {
      relatedLinks.push({
        label: `${sObj.name} Rishte in ${targetCityLabel}`,
        href: `/matrimony/${sObj.slug}-rishte-in-${targetCitySlug}`,
      });
    }
  });
  if (targetCitySlug !== 'bareilly') {
    relatedLinks.push({ label: 'Bareilly Muslim Matrimony', href: '/matrimony/bareilly-muslim-matrimony' });
  }
  relatedLinks.push({ label: 'Explore All Indian Cities & Sects', href: '/matrimony' });

  const faqs = [
    {
      q: `How do I find verified Muslim rishte in ${cityName} on Nikah Qubool?`,
      a: `Register free with your mobile OTP on Nikah Qubool, set your preferred city to ${cityName} (and optional sect/biradari filters), and browse verified Muslim brides and grooms immediately with real-time online status.`,
    },
    {
      q: `Are photos of brides and families in ${cityName} kept private?`,
      a: `Yes! Members can lock their photo albums under "Approved Requests Only" so photos remain blurred until you explicitly click Allow on a Photo Access Request.`,
    },
    {
      q: `Which sects and biradaris are available for ${prettyTitle}?`,
      a: `Nikah Qubool supports all Muslim sects and communities including Sunni, Barelvi, Deobandi, Hanafi, Shia, Ahl-e-Hadees, Syed, Sheikh, Pathan, Ansari, Siddiqui, Qureshi, Khan, Malik, and "Open to All" matches.`,
    },
    {
      q: `Is Nikah Qubool free to join in ${cityName}?`,
      a: `Yes, profile creation, photo privacy setup, partner search, shortlisting, and sending/receiving proposals are free to start. Optional VIP plans unlock unlimited chat and verified family contact numbers.`,
    },
  ];

  return {
    slug,
    h1,
    metaTitle,
    metaDescription,
    keywords,
    city,
    sectName: sect?.name,
    professionName: prof?.name,
    intent,
    introParagraph,
    localDetailsParagraph,
    relatedLinks: relatedLinks.slice(0, 12),
    faqs,
  };
}
