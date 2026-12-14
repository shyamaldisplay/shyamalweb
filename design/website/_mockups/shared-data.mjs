export const BRAND = {
  name: 'ShyamalSign',
  legalName: 'Shyamal Enterprise',
  orange: '#EA580C',
  tagline: 'Advertising, Exhibition & Display Hardware — Built for Impact',
  phone: '+91 98250 11223',
  whatsapp: '+91 98250 11223',
  email: 'sales@shyamalsign.in',
  address: '204, Shyamal Trade Centre, Ring Road, Surat, Gujarat 395002',
  hours: 'Mon–Sat, 9:30 AM – 7:00 PM',
  gstin: '24AABCS1429B1Z8',
};

export const CATEGORIES = [
  {
    id: 'gazebo-tents',
    name: 'Gazebo Tents & Canopies',
    count: 12,
    description:
      'Heavy-duty foldable promotional gazebo tents and custom-printed outdoor canopies engineered for roadshows, exhibitions, and retail activations.',
  },
  {
    id: 'roll-up-standees',
    name: 'Roll-Up Standees',
    count: 18,
    description:
      'Portable aluminium retractable banner standees with crisp non-curling media for indoor lobbies, trade booths, and store entrances.',
  },
  {
    id: 'led-frames',
    name: 'LED Frames & Lights',
    count: 24,
    description:
      'Ultra-slim backlit acrylic clip-on frames, snap LED boards, and waterproof 12V SMPS power supplies for high-brightness brand displays.',
  },
  {
    id: 'outdoor-umbrellas',
    name: 'Outdoor Umbrellas',
    count: 9,
    description:
      'Commercial-grade promotional garden and kiosk umbrellas with full-colour UV-resistant canopy branding.',
  },
  {
    id: 'printing-rolls',
    name: 'Printing Rolls & Ink',
    count: 23,
    description:
      'Wide-format flex, vinyl, backlit film rolls, and high-gamut eco-solvent digital inks for print houses and signage fabricators.',
  },
];

export const PRODUCT_SVGS = {
  gazebo: (accent = '#EA580C', ink = '#0F172A', bg = '#F1F5F9') => `
    <svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <rect width="320" height="220" fill="${bg}"/>
      <ellipse cx="160" cy="186" rx="95" ry="12" fill="#000" opacity="0.08"/>
      <polygon points="160,36 62,88 258,88" fill="${accent}" opacity="0.92"/>
      <polygon points="160,36 160,88 258,88" fill="#000" opacity="0.12"/>
      <rect x="62" y="88" width="196" height="16" fill="${accent}"/>
      <rect x="74" y="104" width="6" height="80" fill="${ink}" opacity="0.75"/>
      <rect x="240" y="104" width="6" height="80" fill="${ink}" opacity="0.75"/>
      <rect x="157" y="104" width="6" height="72" fill="${ink}" opacity="0.35"/>
      <rect x="80" y="104" width="160" height="36" fill="#FFFFFF" opacity="0.9"/>
      <rect x="108" y="116" width="104" height="10" rx="5" fill="${accent}" opacity="0.28"/>
    </svg>`,
  canopy: (accent = '#EA580C', ink = '#0F172A', bg = '#F1F5F9') => `
    <svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <rect width="320" height="220" fill="${bg}"/>
      <ellipse cx="160" cy="186" rx="82" ry="10" fill="#000" opacity="0.08"/>
      <polygon points="160,44 76,92 244,92" fill="${ink}" opacity="0.85"/>
      <polygon points="160,44 124,92 196,92" fill="${accent}"/>
      <rect x="86" y="92" width="5" height="90" fill="${ink}" opacity="0.7"/>
      <rect x="229" y="92" width="5" height="90" fill="${ink}" opacity="0.7"/>
      <rect x="91" y="138" width="138" height="44" fill="#FFFFFF" stroke="${accent}" stroke-width="2"/>
      <rect x="115" y="154" width="90" height="8" rx="4" fill="${accent}"/>
    </svg>`,
  standee: (accent = '#EA580C', ink = '#0F172A', bg = '#F1F5F9') => `
    <svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <rect width="320" height="220" fill="${bg}"/>
      <ellipse cx="160" cy="192" rx="48" ry="8" fill="#000" opacity="0.1"/>
      <rect x="122" y="180" width="76" height="12" rx="4" fill="${ink}" opacity="0.85"/>
      <rect x="126" y="32" width="68" height="148" rx="2" fill="#FFFFFF" stroke="${ink}" stroke-opacity="0.2" stroke-width="2"/>
      <rect x="126" y="32" width="68" height="46" fill="${accent}"/>
      <rect x="136" y="90" width="48" height="7" rx="3" fill="${ink}" opacity="0.7"/>
      <rect x="136" y="104" width="36" height="5" rx="2" fill="${ink}" opacity="0.3"/>
      <rect x="136" y="116" width="44" height="5" rx="2" fill="${ink}" opacity="0.3"/>
      <rect x="136" y="148" width="48" height="16" rx="4" fill="${accent}" opacity="0.2"/>
    </svg>`,
  ledFrame: (accent = '#EA580C', ink = '#0F172A', bg = '#F1F5F9') => `
    <svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <rect width="320" height="220" fill="${bg}"/>
      <rect x="74" y="36" width="172" height="144" rx="8" fill="${ink}" opacity="0.9"/>
      <rect x="84" y="46" width="152" height="124" rx="4" fill="#FFFFFF"/>
      <rect x="88" y="50" width="144" height="116" rx="2" fill="${accent}" opacity="0.14"/>
      <circle cx="160" cy="100" r="24" fill="${accent}" opacity="0.85"/>
      <rect x="116" y="136" width="88" height="10" rx="5" fill="${ink}" opacity="0.75"/>
    </svg>`,
  umbrella: (accent = '#EA580C', ink = '#0F172A', bg = '#F1F5F9') => `
    <svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <rect width="320" height="220" fill="${bg}"/>
      <ellipse cx="160" cy="188" rx="42" ry="8" fill="#000" opacity="0.1"/>
      <rect x="157" y="66" width="6" height="120" fill="${ink}" opacity="0.75"/>
      <path d="M68,94 Q160,26 252,94 Z" fill="${accent}"/>
      <path d="M114,94 Q160,36 206,94 Z" fill="#FFFFFF" opacity="0.9"/>
      <rect x="134" y="182" width="52" height="8" rx="4" fill="${ink}" opacity="0.8"/>
    </svg>`,
  easel: (accent = '#EA580C', ink = '#0F172A', bg = '#F1F5F9') => `
    <svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <rect width="320" height="220" fill="${bg}"/>
      <line x1="160" y1="30" x2="108" y2="188" stroke="#92400E" stroke-width="7" stroke-linecap="round"/>
      <line x1="160" y1="30" x2="212" y2="188" stroke="#92400E" stroke-width="7" stroke-linecap="round"/>
      <line x1="160" y1="30" x2="160" y2="180" stroke="#78350F" stroke-width="6" stroke-linecap="round"/>
      <rect x="108" y="54" width="104" height="86" rx="4" fill="#FFFFFF" stroke="${ink}" stroke-opacity="0.2" stroke-width="2"/>
      <rect x="120" y="72" width="80" height="14" rx="3" fill="${accent}" opacity="0.85"/>
      <rect x="120" y="96" width="60" height="8" rx="3" fill="${ink}" opacity="0.25"/>
      <rect x="98" y="140" width="124" height="8" rx="3" fill="#92400E"/>
    </svg>`,
  powerSupply: (accent = '#EA580C', ink = '#0F172A', bg = '#F1F5F9') => `
    <svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <rect width="320" height="220" fill="${bg}"/>
      <rect x="78" y="64" width="164" height="92" rx="8" fill="${ink}" opacity="0.88"/>
      <rect x="92" y="78" width="136" height="64" rx="4" fill="#334155"/>
      <rect x="104" y="92" width="44" height="14" rx="3" fill="${accent}"/>
      <circle cx="206" cy="99" r="6" fill="#22C55E"/>
      <rect x="104" y="118" width="90" height="6" rx="3" fill="#94A3B8" opacity="0.5"/>
    </svg>`,
  ink: (accent = '#EA580C', ink = '#0F172A', bg = '#F1F5F9') => `
    <svg viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
      <rect width="320" height="220" fill="${bg}"/>
      <rect x="106" y="56" width="108" height="126" rx="10" fill="#FFFFFF" stroke="${ink}" stroke-opacity="0.2" stroke-width="2"/>
      <rect x="134" y="38" width="52" height="18" rx="4" fill="${ink}" opacity="0.85"/>
      <rect x="116" y="88" width="88" height="62" rx="6" fill="${accent}" opacity="0.18"/>
      <circle cx="144" cy="119" r="10" fill="#06B6D4"/>
      <circle cx="160" cy="119" r="10" fill="#EC4899"/>
      <circle cx="176" cy="119" r="10" fill="#EAB308"/>
    </svg>`,
};

export const PRODUCTS = [
  {
    id: 'gazebo-10x10',
    name: '10x10 ft Promotional Gazebo Tent',
    category: 'Gazebo Tents & Canopies',
    categoryId: 'gazebo-tents',
    priceText: 'Rs 7,500',
    hasPrice: true,
    featured: true,
    sku: 'SS-GZ-1010',
    svgKey: 'gazebo',
    shortSpec: 'Powder-coated steel · 600D UV Polyester',
  },
  {
    id: 'printed-canopy',
    name: 'Printed Canopy Tent (6x6 ft)',
    category: 'Gazebo Tents & Canopies',
    categoryId: 'gazebo-tents',
    priceText: 'Rs 5,200',
    hasPrice: true,
    featured: false,
    sku: 'SS-CN-0606',
    svgKey: 'canopy',
    shortSpec: 'Custom full-sublimation · Carry bag incl.',
  },
  {
    id: 'rollup-standee',
    name: 'Aluminium Roll-Up Standee (3x6 ft)',
    category: 'Roll-Up Standees',
    categoryId: 'roll-up-standees',
    priceText: 'Rs 1,650',
    hasPrice: true,
    featured: true,
    sku: 'SS-RS-0306',
    svgKey: 'standee',
    shortSpec: 'Heavy base · Star flex / PP matte print',
  },
  {
    id: 'slim-led-frame',
    name: 'Slim LED Clip-On Frame (A2)',
    category: 'LED Frames & Lights',
    categoryId: 'led-frames',
    priceText: 'Rs 3,400',
    hasPrice: true,
    featured: true,
    sku: 'SS-LED-A2',
    svgKey: 'ledFrame',
    shortSpec: '18mm ultra-slim · Backlit acrylic panel',
  },
  {
    id: 'outdoor-umbrella',
    name: 'Outdoor Advertising Umbrella',
    category: 'Outdoor Umbrellas',
    categoryId: 'outdoor-umbrellas',
    priceText: 'Rs 2,850',
    hasPrice: true,
    featured: false,
    sku: 'SS-UM-72',
    svgKey: 'umbrella',
    shortSpec: '72-inch span · Waterproof branded canopy',
  },
  {
    id: 'wood-easel',
    name: 'Teak Wood Display Easel Stand',
    category: 'Roll-Up Standees',
    categoryId: 'roll-up-standees',
    priceText: 'Price on request',
    hasPrice: false,
    featured: true,
    sku: 'SS-ES-TW01',
    svgKey: 'easel',
    shortSpec: 'Adjustable height · Indoor reception finish',
  },
  {
    id: 'led-power-supply',
    name: '12V Waterproof LED Power Supply (400W)',
    category: 'LED Frames & Lights',
    categoryId: 'led-frames',
    priceText: 'Rs 1,150',
    hasPrice: true,
    featured: false,
    sku: 'SS-PS-400W',
    svgKey: 'powerSupply',
    shortSpec: 'IP67 rainproof · Surge protected',
  },
  {
    id: 'printing-ink',
    name: 'Eco-Solvent Digital Printing Ink (1L)',
    category: 'Printing Rolls & Ink',
    categoryId: 'printing-rolls',
    priceText: 'Price on request',
    hasPrice: false,
    featured: false,
    sku: 'SS-INK-1L',
    svgKey: 'ink',
    shortSpec: 'CMYK high-gamut · Bulk carton supply',
  },
];

export const GAZEBO_DETAIL = {
  title: '10x10 ft Promotional Gazebo Tent',
  category: 'Gazebo Tents & Canopies',
  sku: 'SS-GZ-1010',
  price: 'Rs 7,500',
  gstNote: 'Incl. GST (18%)',
  description:
    'Heavy-duty 10x10 ft foldable promotional gazebo tent engineered for outdoor exhibitions, dealer activations, and weekend roadshows. Features a scissor-lock powder-coated steel frame and weatherproof custom-printed 600D polyester canopy.',
  variants: {
    sizes: ['6x6 ft', '10x10 ft', '12x12 ft'],
    colours: ['Brand Orange', 'Royal Blue', 'Classic White'],
  },
  specs: [
    ['Frame Material', 'Powder-coated 30mm Hex Steel'],
    ['Canopy Fabric', '600D Waterproof UV-Protected Polyester'],
    ['Printing Process', 'High-Definition Dye Sublimation'],
    ['Setup Time', 'Under 3 minutes (Tool-free pop-up)'],
    ['Total Weight', '21.5 kg (with heavy carry bag)'],
    ['HSN / GST', '6306 · 18% GST Inclusive'],
  ],
};
