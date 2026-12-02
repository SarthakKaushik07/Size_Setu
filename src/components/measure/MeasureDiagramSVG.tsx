import React from 'react';

export type GuideFieldKey =
  | 'height'
  | 'weight'
  | 'chest'
  | 'waist'
  | 'hips'
  | 'shoulder'
  | 'sleeve'
  | 'inseam';

export interface GuideItem {
  key: GuideFieldKey;
  title: string;
  shortTip: string;
  steps: string[];
  typicalRangeCm: string;
}

export const MEASURE_GUIDES: Record<GuideFieldKey, GuideItem> = {
  height: {
    key: 'height',
    title: 'Height',
    shortTip: 'Stand barefoot straight against a wall and measure from floor to crown.',
    steps: [
      'Remove shoes and stand flat with heels, shoulders, and head touching a wall.',
      'Place a flat book gently on top of your head and mark the wall.',
      'Measure vertically from the floor to the mark in cm or inches.',
    ],
    typicalRangeCm: '150–190 cm (adults)',
  },
  weight: {
    key: 'weight',
    title: 'Weight (Optional)',
    shortTip: 'Use a standard scale without heavy footwear or outerwear.',
    steps: [
      'Weigh yourself in light indoor clothing.',
      'Used as optional context only; clothing sizes match body dimensions first.',
    ],
    typicalRangeCm: '45–110 kg (adults)',
  },
  chest: {
    key: 'chest',
    title: 'Chest / Bust',
    shortTip: 'Wrap the tape horizontally around the fullest part of your chest.',
    steps: [
      'Stand relaxed with arms down at your sides.',
      'Pass the measuring tape under your arms across the fullest part of the chest/bust and shoulder blades.',
      'Keep the tape level and snug—do not pull tight or puff out.',
    ],
    typicalRangeCm: '80–120 cm',
  },
  waist: {
    key: 'waist',
    title: 'Waist',
    shortTip: 'Measure around your natural waistline, just above the belly button.',
    steps: [
      'Bend slightly sideways to locate your natural waist crease above your hips.',
      'Wrap the tape parallel to the floor without sucking in your stomach.',
      'Leave one finger of breathing room for comfortable jeans/trouser fit.',
    ],
    typicalRangeCm: '64–108 cm',
  },
  hips: {
    key: 'hips',
    title: 'Hips',
    shortTip: 'Stand with feet together and measure around the widest part of your hips.',
    steps: [
      'Keep feet together and stand straight.',
      'Wrap the tape horizontally around the fullest part of your seat/hips.',
      'Essential for kurtas, dresses, jeans, and trousers.',
    ],
    typicalRangeCm: '86–122 cm',
  },
  shoulder: {
    key: 'shoulder',
    title: 'Shoulder Width',
    shortTip: 'Measure across your upper back from left shoulder bone to right shoulder bone.',
    steps: [
      'Feel the bony outer edge (acromion) on each shoulder.',
      'Have a friend measure straight across the upper back from tip to tip.',
      'Alternatively, measure a well-fitting shirt flat from shoulder seam to seam.',
    ],
    typicalRangeCm: '36–52 cm',
  },
  sleeve: {
    key: 'sleeve',
    title: 'Sleeve Length',
    shortTip: 'Measure from the outer shoulder edge down to your wrist bone.',
    steps: [
      'Slightly bend your arm (~15 degrees) at the elbow.',
      'Start the tape at the outer shoulder tip and run it along the outside of your arm to the wrist bone.',
    ],
    typicalRangeCm: '54–68 cm',
  },
  inseam: {
    key: 'inseam',
    title: 'Inseam',
    shortTip: 'Measure the inner leg from the crotch seam down to your ankle bone.',
    steps: [
      'Wear well-fitting jeans or stand barefoot with feet slightly apart.',
      'Measure straight down the inside of your leg from the top inner thigh to the ankle bone.',
      'Or measure flat along the inner seam of your best-fitting trousers.',
    ],
    typicalRangeCm: '70–86 cm',
  },
};

export function MeasureDiagramSVG({
  field,
  className = 'h-44 w-36',
}: {
  field: GuideFieldKey;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 140 200"
      className={className}
      role="img"
      aria-label={`${MEASURE_GUIDES[field].title} measurement diagram`}
    >
      <rect x="0" y="0" width="140" height="200" rx="12" fill="#f8fafc" stroke="#e2e8f0" />
      {/* Simple stylized body silhouette */}
      <circle cx="70" cy="26" r="12" fill="#cbd5e1" />
      {/* Neck */}
      <rect x="65" y="38" width="10" height="8" rx="3" fill="#cbd5e1" />
      {/* Torso + Arms */}
      <path
        d="M42 52 C42 46 52 46 65 46 L75 46 C88 46 98 46 98 52 L114 96 C116 101 110 105 106 101 L93 66 L90 112 L94 182 C94 186 86 186 85 182 L75 122 L65 122 L55 182 C54 186 46 186 46 182 L50 112 L47 66 L34 101 C30 105 24 101 26 96 Z"
        fill="#cbd5e1"
      />

      {/* Highlighted Measurement Line */}
      {field === 'height' && (
        <g stroke="#4f46e5" strokeWidth="2.5">
          <line x1="20" y1="14" x2="20" y2="186" />
          <line x1="15" y1="14" x2="25" y2="14" />
          <line x1="15" y1="186" x2="25" y2="186" />
        </g>
      )}
      {field === 'weight' && (
        <g>
          <rect x="38" y="176" width="64" height="14" rx="4" fill="#4f46e5" opacity="0.2" stroke="#4f46e5" strokeWidth="2" />
          <circle cx="70" cy="183" r="3" fill="#4f46e5" />
        </g>
      )}
      {field === 'shoulder' && (
        <g stroke="#4f46e5" strokeWidth="3" strokeLinecap="round">
          <line x1="41" y1="50" x2="99" y2="50" />
          <circle cx="41" cy="50" r="3.5" fill="#4f46e5" />
          <circle cx="99" cy="50" r="3.5" fill="#4f46e5" />
        </g>
      )}
      {field === 'chest' && (
        <g stroke="#4f46e5" strokeWidth="3">
          <ellipse cx="70" cy="72" rx="22" ry="6" fill="none" />
        </g>
      )}
      {field === 'waist' && (
        <g stroke="#0d9488" strokeWidth="3">
          <ellipse cx="70" cy="94" rx="19" ry="5.5" fill="none" />
        </g>
      )}
      {field === 'hips' && (
        <g stroke="#d97706" strokeWidth="3">
          <ellipse cx="70" cy="112" rx="22" ry="6" fill="none" />
        </g>
      )}
      {field === 'sleeve' && (
        <g stroke="#4f46e5" strokeWidth="3" strokeLinecap="round">
          <line x1="98" y1="52" x2="113" y2="100" />
          <circle cx="98" cy="52" r="3" fill="#4f46e5" />
          <circle cx="113" cy="100" r="3" fill="#4f46e5" />
        </g>
      )}
      {field === 'inseam' && (
        <g stroke="#4f46e5" strokeWidth="3" strokeLinecap="round">
          <line x1="68" y1="122" x2="54" y2="182" />
          <circle cx="68" cy="122" r="3" fill="#4f46e5" />
          <circle cx="54" cy="182" r="3" fill="#4f46e5" />
        </g>
      )}
    </svg>
  );
}
