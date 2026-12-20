export function getInitials(name) {
  if (!name) return 'RF';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return '0';
  return num.toLocaleString('en-IN');
}

const AMENITY_ICONS = [
  ['Wi-Fi', '📶'],
  ['AC', '❄️'],
  ['Heat', '🔥'],
  ['Laundry', '🧺'],
  ['Parking', '🚗'],
  ['Gym', '🏋️'],
  ['Kitchen', '🍳'],
  ['Balcony', '🌿'],
  ['Garden', '🌿'],
  ['Dishwasher', '🍽️'],
  ['Pool', '🏊'],
  ['Doorman', '🛎️'],
  ['Bike', '🚲'],
  ['Plant', '🪴'],
  ['Storage', '📦']
];

export function getAmenityIcon(amenity) {
  for (const [key, icon] of AMENITY_ICONS) {
    if (amenity.includes(key)) return icon;
  }
  return '✨';
}

export function parseBudgetRange(budgetVal) {
  switch (budgetVal) {
    case '0-3000':
      return { minPrice: '0', maxPrice: '3000' };
    case '3000-5000':
      return { minPrice: '3000', maxPrice: '5000' };
    case '5000-8000':
      return { minPrice: '5000', maxPrice: '8000' };
    case '8000+':
      return { minPrice: '8000', maxPrice: '' };
    default:
      return { minPrice: '', maxPrice: '' };
  }
}

export const DEFAULT_LISTING_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80';

export const DEFAULT_SUB_PHOTOS = [
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=400&q=80'
];

export const DEFAULT_HOST_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80';
