export const en = {
  locale: 'en',
  appName: 'SizeSetu',
  tagline: 'One Profile. Multiple Brands.',
  sampleBanner:
    'Sample Data Notice: Brand size charts shown here are sample approximations for demonstration. Always verify against the official brand size chart before ordering.',
  nav: {
    home: 'Home',
    results: 'Find My Size',
    compare: 'Compare Brands',
    brands: 'Brands',
    measureGuide: 'Measure Guide',
    profile: 'My Profiles',
    admin: 'Admin',
    login: 'Sign In',
    logout: 'Sign Out',
  },
  hero: {
    badge: 'Built for Indian Shoppers',
    title: 'One Profile. Multiple Brands.',
    subtitle:
      'Enter your body measurements once in cm or inches. Instantly see your exact size across Fabindia, Manyavar, Roadster, Zara, H&M, Levi’s, UNIQLO, and more.',
    ctaGuest: 'Try Size Matcher (No Sign-Up)',
    ctaProfile: 'Create Free Profile',
    ctaGuide: 'How to Measure',
  },
  units: {
    cm: 'cm',
    in: 'inches',
    kg: 'kg',
  },
  genders: {
    men: 'Men',
    women: 'Women',
    kids: 'Kids',
  },
  fits: {
    slim: 'Slim Fit',
    regular: 'Regular Fit',
    relaxed: 'Relaxed Fit',
  },
  measurements: {
    height: 'Height',
    weight: 'Weight (optional)',
    chest: 'Chest / Bust',
    waist: 'Waist',
    hips: 'Hips',
    shoulder: 'Shoulder Width',
    sleeve: 'Sleeve Length',
    inseam: 'Inseam',
  },
  footer: {
    privacy: 'Privacy Policy',
    dataAccuracy: 'Data Accuracy Disclaimer',
    measureGuide: 'How to Measure',
    copyright: 'SizeSetu — Universal Clothing Size Matcher for India.',
  },
} as const;

export type Dictionary = typeof en;
