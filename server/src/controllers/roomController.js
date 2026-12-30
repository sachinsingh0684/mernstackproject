import crypto from 'node:crypto';
import { Room } from '../models/Room.js';

function makeCode() {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

export async function createRoom(req, res) {
  const { name = 'Hangout Meetup', lat = 28.6139, lng = 77.209 } = req.body || {};
  let code = makeCode();
  while (await Room.findOne({ code })) {
    code = makeCode();
  }

  const room = await Room.create({
    code,
    name: String(name).trim().slice(0, 80) || 'Hangout Meetup',
    host: req.user._id,
    meetingPoint: {
      label: `${name} Meetup`,
      location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
    },
    members: [
      {
        user: req.user._id,
        name: req.user.name,
        color: req.user.avatarColor || '#2563eb',
        status: 'On my way',
        location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
        sos: false,
        updatedAt: new Date(),
      },
    ],
  });

  res.status(201).json({ room });
}

export async function joinRoom(req, res) {
  const code = String(req.params.code || '').trim().toUpperCase();
  const { lat = 28.6139, lng = 77.209 } = req.body || {};

  const room = await Room.findOne({ code });
  if (!room) return res.status(404).json({ message: `Room "${code}" not found.` });

  const idx = room.members.findIndex((m) => m.user.toString() === req.user._id.toString());
  if (idx >= 0) {
    room.members[idx].location = { type: 'Point', coordinates: [Number(lng), Number(lat)] };
    room.members[idx].updatedAt = new Date();
  } else {
    room.members.push({
      user: req.user._id,
      name: req.user.name,
      color: req.user.avatarColor || '#10b981',
      status: 'Joined room',
      location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
      sos: false,
      updatedAt: new Date(),
    });
  }

  await room.save();
  req.app.get('io')?.to(code).emit('room:updated', room);
  res.json({ room });
}

export async function updateMyLocation(req, res) {
  const code = String(req.params.code || '').trim().toUpperCase();
  const { lat, lng, status, sos } = req.body || {};
  const room = await Room.findOne({ code });
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const member = room.members.find((m) => m.user.toString() === req.user._id.toString());
  if (!member) return res.status(403).json({ message: 'Join this room first.' });

  if (typeof lat === 'number' && typeof lng === 'number') {
    member.location = { type: 'Point', coordinates: [lng, lat] };
  }
  if (typeof status === 'string' && status.trim()) {
    member.status = status.trim().slice(0, 60);
  }
  if (typeof sos === 'boolean') {
    member.sos = sos;
  }
  member.updatedAt = new Date();
  await room.save();

  req.app.get('io')?.to(code).emit('room:updated', room);
  res.json({ room });
}

export async function setMeetingPoint(req, res) {
  const code = String(req.params.code || '').trim().toUpperCase();
  const { label = 'Meetup Spot', lat, lng } = req.body || {};
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ message: 'Valid lat and lng coordinates required.' });
  }
  const room = await Room.findOneAndUpdate(
    { code },
    {
      $set: {
        meetingPoint: {
          label: String(label).trim().slice(0, 80) || 'Meetup Spot',
          location: { type: 'Point', coordinates: [lng, lat] },
        },
      },
    },
    { new: true }
  );
  if (!room) return res.status(404).json({ message: 'Room not found.' });
  req.app.get('io')?.to(code).emit('room:updated', room);
  res.json({ room });
}
