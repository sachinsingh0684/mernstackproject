export const CITIES = [
  { id: 'delhi', name: 'New Delhi', lat: 28.6139, lng: 77.209, meetup: 'India Gate Circle' },
  { id: 'mumbai', name: 'Mumbai', lat: 19.076, lng: 72.8777, meetup: 'Marine Drive Point' },
  { id: 'bengaluru', name: 'Bengaluru', lat: 12.9716, lng: 77.5946, meetup: 'Cubbon Park Gate' },
  { id: 'london', name: 'London', lat: 51.5072, lng: -0.1276, meetup: 'Trafalgar Square' },
  { id: 'nyc', name: 'New York', lat: 40.758, lng: -73.9855, meetup: 'Bryant Park Lawn' },
  { id: 'tokyo', name: 'Tokyo', lat: 35.6595, lng: 139.7004, meetup: 'Shibuya Crossing' },
];

export const PIN_META = {
  cafe: { label: 'Cafe / Food', color: '#f59e0b', emoji: '☕' },
  parking: { label: 'Parking Spot', color: '#3b82f6', emoji: '🅿️' },
  traffic: { label: 'Traffic Alert', color: '#ef4444', emoji: '🚦' },
  event: { label: 'Hangout / Event', color: '#8b5cf6', emoji: '🎉' },
  safety: { label: 'Safety Tip', color: '#10b981', emoji: '🛡️' },
};

// Haversine formula: returns distance in kilometers
export function distanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function estimateETA(km) {
  const walkMin = Math.max(1, Math.round((km / 4.8) * 60));
  const driveMin = Math.max(1, Math.round((km / 26) * 60));
  return {
    walk: walkMin >= 60 ? `${(walkMin / 60).toFixed(1)}h` : `${walkMin} min`,
    drive: driveMin >= 60 ? `${(driveMin / 60).toFixed(1)}h` : `${driveMin} min`,
  };
}

export function createDemoFriends(centerLat, centerLng) {
  return [
    {
      id: 'f-aarav',
      name: 'Aarav',
      color: '#10b981',
      status: 'On my way',
      lat: centerLat + 0.0115,
      lng: centerLng - 0.0135,
      sos: false,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'f-maya',
      name: 'Maya',
      color: '#8b5cf6',
      status: 'Grabbing coffee',
      lat: centerLat - 0.0085,
      lng: centerLng + 0.014,
      sos: false,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'f-rohan',
      name: 'Rohan',
      color: '#f97316',
      status: 'Stuck in traffic',
      lat: centerLat + 0.0155,
      lng: centerLng + 0.0095,
      sos: false,
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function createDemoPins(centerLat, centerLng) {
  return [
    {
      _id: 'dp-1',
      title: 'Corner Brew Cafe',
      description: 'Great iced latte, fast Wi-Fi, and outdoor seating for groups.',
      category: 'cafe',
      lat: centerLat + 0.0062,
      lng: centerLng + 0.0048,
      authorName: 'Maya',
      upvoteCount: 18,
      upvotedByMe: false,
    },
    {
      _id: 'dp-2',
      title: 'Free Evening Parking',
      description: 'Open lot behind the main block — usually empty after 6 PM.',
      category: 'parking',
      lat: centerLat - 0.0055,
      lng: centerLng - 0.0072,
      authorName: 'Aarav',
      upvoteCount: 12,
      upvotedByMe: false,
    },
    {
      _id: 'dp-3',
      title: 'Slow Traffic at Junction',
      description: 'Road repair work causing 10 min delay — take the side avenue.',
      category: 'traffic',
      lat: centerLat + 0.012,
      lng: centerLng + 0.003,
      authorName: 'Rohan',
      upvoteCount: 9,
      upvotedByMe: false,
    },
    {
      _id: 'dp-4',
      title: 'Sunset Acoustic Jam',
      description: 'Live indie music tonight from 6:30 PM — free entry for everyone!',
      category: 'event',
      lat: centerLat - 0.0032,
      lng: centerLng + 0.0095,
      authorName: 'Priya',
      upvoteCount: 24,
      upvotedByMe: false,
    },
    {
      _id: 'dp-5',
      title: 'Well-lit Safe Walkway',
      description: 'Bright LED streetlights & CCTV all the way to the metro station.',
      category: 'safety',
      lat: centerLat + 0.004,
      lng: centerLng - 0.011,
      authorName: 'Kabir',
      upvoteCount: 15,
      upvotedByMe: false,
    },
  ];
}
