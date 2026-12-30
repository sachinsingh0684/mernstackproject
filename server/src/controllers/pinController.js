import { PIN_CATEGORIES, PlacePin } from '../models/PlacePin.js';

function formatPin(doc, userId) {
  const obj = doc.toObject ? doc.toObject() : doc;
  const [lng, lat] = obj.location?.coordinates || [0, 0];
  return {
    _id: obj._id,
    title: obj.title,
    description: obj.description,
    category: obj.category,
    lat,
    lng,
    authorName: obj.authorName,
    author: obj.author,
    upvoteCount: obj.upvoteCount || 0,
    upvotedByMe: userId
      ? (obj.upvotes || []).some((id) => id.toString() === userId.toString())
      : false,
    createdAt: obj.createdAt,
  };
}

// GET /api/pins?lat=28.61&lng=77.20&radiusKm=5&category=cafe
export async function getNearbyPins(req, res) {
  const { lat, lng, radiusKm = 10, category } = req.query;
  const query = {};

  if (category && PIN_CATEGORIES.includes(category)) {
    query.category = category;
  }

  // Real MongoDB 2dsphere geospatial $near query when coordinates are provided
  if (lat !== undefined && lng !== undefined && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))) {
    query.location = {
      $near: {
        $geometry: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
        $maxDistance: Math.max(500, Number(radiusKm) * 1000),
      },
    };
  }

  const docs = await PlacePin.find(query).limit(80).lean();
  res.json({ pins: docs.map((d) => formatPin(d, req.user?._id)) });
}

export async function createPin(req, res) {
  const { title, description, category, lat, lng } = req.body || {};
  if (!title || !String(title).trim()) {
    return res.status(400).json({ message: 'Pin title is required.' });
  }
  if (typeof Number(lat) !== 'number' || typeof Number(lng) !== 'number' || Number.isNaN(Number(lat))) {
    return res.status(400).json({ message: 'Valid lat and lng are required.' });
  }

  const doc = await PlacePin.create({
    title: String(title).trim(),
    description: typeof description === 'string' ? description.trim() : '',
    category: PIN_CATEGORIES.includes(category) ? category : 'cafe',
    location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
    author: req.user._id,
    authorName: req.user.name,
  });

  const pin = formatPin(doc, req.user._id);
  req.app.get('io')?.emit('pin:created', pin);
  res.status(201).json({ pin });
}

export async function togglePinUpvote(req, res) {
  const doc = await PlacePin.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Pin not found.' });

  const uid = req.user._id.toString();
  const idx = doc.upvotes.findIndex((id) => id.toString() === uid);
  if (idx >= 0) doc.upvotes.splice(idx, 1);
  else doc.upvotes.push(req.user._id);
  doc.upvoteCount = doc.upvotes.length;
  await doc.save();

  res.json({ pin: formatPin(doc, req.user._id) });
}

export async function deletePin(req, res) {
  const deleted = await PlacePin.findOneAndDelete({ _id: req.params.id, author: req.user._id });
  if (!deleted) return res.status(404).json({ message: 'Pin not found or unauthorized.' });
  res.json({ message: 'Pin removed.', id: deleted._id });
}
