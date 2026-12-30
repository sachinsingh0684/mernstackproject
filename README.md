# PulseMap — Live Location Sharing, Group Meetup & Nearby Discovery (MERN Stack)

A practical, real-world **live location MERN application** designed for everyday use — meet up with friends/family, share live GPS coordinates in real time, send SOS safety pings, calculate walking/driving ETAs, and discover helpful nearby places (*Cafes, Free Parking, Traffic Alerts, Events, Safety Tips*).

## Tech Stack
- **MongoDB Atlas + Mongoose 8** — Uses real GeoJSON `Point` schemas and **`2dsphere` geospatial indexes** (`$near` radius queries!).
- **Express 5 + Socket.io** — Real-time WebSocket broadcasts for live marker movement, meetup updates, SOS alerts, and new community pins.
- **React 19 + Leaflet + OpenStreetMap (Free, No API Key)** — Full-bleed interactive map with Dark/Light themes, custom pulsing avatar pins, route lines, and browser `navigator.geolocation`.
- **Node.js + JWT Auth** — Secure `bcryptjs` + JWT user accounts and room management.

## Quick Start

```bash
npm run install:all
cp server/.env.example server/.env   # Add your MongoDB Atlas URI & JWT_SECRET
npm run dev                          # Starts Express + Socket.io (:5000) and Map UI (:5173)
```

Or preview the interactive map instantly with live simulated friends & city switching:
```bash
npm run dev:client                   # http://localhost:5173/
```

## Key API Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | No | API, MongoDB & Socket.io status |
| POST | `/api/auth/register` / `login` | No | Create account / sign in with JWT |
| POST | `/api/rooms` | Yes | Create a live 6-character meetup room |
| POST | `/api/rooms/:code/join` | Yes | Join a friend's live room |
| PATCH | `/api/rooms/:code/location` | Yes | Broadcast live GPS coordinates, status, or SOS |
| PATCH | `/api/rooms/:code/meetup` | Yes | Update shared destination pin |
| GET | `/api/pins?lat=&lng=&radiusKm=` | Optional | MongoDB `$near` geospatial nearby place query |
| POST | `/api/pins` | Yes | Drop a new community place pin |
| POST | `/api/pins/:id/upvote` | Yes | Upvote a helpful pin |
