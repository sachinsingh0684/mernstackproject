import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Cloud,
  Compass,
  Copy,
  Crosshair,
  Flag,
  MapPin,
  Moon,
  Navigation,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings2,
  Sun,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { api, getErrorMessage, tokenStorage } from './api/client';
import {
  CITIES,
  PIN_META,
  createDemoFriends,
  createDemoPins,
  distanceKm,
  estimateETA,
  formatDistance,
} from './utils/geo';
import MapCanvas from './components/MapCanvas';
import PinModal from './components/PinModal';
import AuthModal from './components/AuthModal';

const STATUS_OPTIONS = ['On my way', 'Arrived', 'Stuck in traffic', 'Grabbing coffee'];
const DEFAULT_CITY = CITIES[0];

export default function App() {
  const [city, setCity] = useState(DEFAULT_CITY);
  const [tab, setTab] = useState('live');
  const [panelOpen, setPanelOpen] = useState(true);
  const [mapStyle, setMapStyle] = useState('light');

  const [myLocation, setMyLocation] = useState({ lat: DEFAULT_CITY.lat, lng: DEFAULT_CITY.lng });
  const [gpsActive, setGpsActive] = useState(false);
  const [simulateMove, setSimulateMove] = useState(true);
  const [myStatus, setMyStatus] = useState('On my way');
  const [mySos, setMySos] = useState(false);
  const [roomCode, setRoomCode] = useState('LIVE84');
  const [roomName, setRoomName] = useState('Weekend Meetup');
  const [joinInput, setJoinInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const [meetingPoint, setMeetingPoint] = useState({
    label: DEFAULT_CITY.meetup,
    lat: DEFAULT_CITY.lat + 0.0028,
    lng: DEFAULT_CITY.lng + 0.0018,
  });

  const [friends, setFriends] = useState(() => createDemoFriends(DEFAULT_CITY.lat, DEFAULT_CITY.lng));
  const [pins, setPins] = useState(() => createDemoPins(DEFAULT_CITY.lat, DEFAULT_CITY.lng));
  const [pinCategory, setPinCategory] = useState('all');
  const [radiusKm, setRadiusKm] = useState(5);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [pickMode, setPickMode] = useState(null);
  const [pendingPinCoords, setPendingPinCoords] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [toast, setToast] = useState('');

  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const watchIdRef = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    clearTimeout(notify._t);
    notify._t = setTimeout(() => setToast(''), 2800);
  }, []);

  useEffect(() => {
    const token = tokenStorage.get();
    if (!token) return;
    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => tokenStorage.clear());
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 3) {
      setSearchResults([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(q)}`,
          { signal: ctrl.signal }
        );
        const data = await res.json();
        setSearchResults(Array.isArray(data) ? data : []);
      } catch {
        // ignore abort / offline
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [searchQuery]);

  useEffect(() => {
    if (!simulateMove) return;
    const id = setInterval(() => {
      setFriends((prev) =>
        prev.map((f) => {
          const dLat = meetingPoint.lat - f.lat;
          const dLng = meetingPoint.lng - f.lng;
          const dist = Math.hypot(dLat, dLng);
          if (dist < 0.0007) return { ...f, status: 'Arrived' };
          const step = 0.00032;
          return {
            ...f,
            lat: f.lat + (dLat / dist) * step + (Math.random() - 0.5) * 0.00006,
            lng: f.lng + (dLng / dist) * step + (Math.random() - 0.5) * 0.00006,
          };
        })
      );
    }, 2000);
    return () => clearInterval(id);
  }, [simulateMove, meetingPoint]);

  const toggleLiveGps = () => {
    if (gpsActive) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setGpsActive(false);
      notify('Stopped live GPS tracking.');
      return;
    }
    if (!navigator.geolocation) {
      notify('Geolocation is not supported in this browser.');
      return;
    }
    notify('Requesting your live GPS location…');
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMyLocation(coords);
        setFlyTarget({ ...coords, zoom: 15, ts: Date.now() });
        setGpsActive(true);
        if (user && roomCode) {
          api
            .patch(`/rooms/${roomCode}/location`, {
              lat: coords.lat,
              lng: coords.lng,
              status: myStatus,
              sos: mySos,
            })
            .catch(() => {});
        }
      },
      () => {
        setGpsActive(false);
        notify('GPS unavailable — exploring in Live Preview Mode!');
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  const switchCity = (nextCity) => {
    setCity(nextCity);
    setMyLocation({ lat: nextCity.lat, lng: nextCity.lng });
    setMeetingPoint({
      label: nextCity.meetup,
      lat: nextCity.lat + 0.0028,
      lng: nextCity.lng + 0.0018,
    });
    setFriends(createDemoFriends(nextCity.lat, nextCity.lng));
    setPins(createDemoPins(nextCity.lat, nextCity.lng));
    setFlyTarget({ lat: nextCity.lat, lng: nextCity.lng, zoom: 14, ts: Date.now() });
    notify(`Jumped to ${nextCity.name}`);
  };

  const handleSelectSearchPlace = (place) => {
    const lat = Number(place.lat);
    const lng = Number(place.lon);
    const shortName = place.display_name.split(',')[0];
    setFlyTarget({ lat, lng, zoom: 15, ts: Date.now() });
    setMeetingPoint({ label: shortName, lat, lng });
    setSearchQuery('');
    setSearchResults([]);
    notify(`Meetup moved to ${shortName}`);
  };

  const handleMapClick = (lat, lng) => {
    if (pickMode === 'pin') {
      setPendingPinCoords({ lat, lng });
      setPickMode(null);
    } else if (pickMode === 'meetup') {
      setMeetingPoint({ label: 'Custom Meetup', lat, lng });
      setPickMode(null);
      notify('Meetup spot updated!');
    }
  };

  const handleSavePin = async (pinData) => {
    if (user) {
      try {
        const { data } = await api.post('/pins', pinData);
        setPins((prev) => [data.pin, ...prev]);
        setPendingPinCoords(null);
        notify('Pin saved to MongoDB Atlas!');
        return;
      } catch {
        // fallback locally
      }
    }
    setPins((prev) => [
      {
        ...pinData,
        _id: `dp-${Date.now()}`,
        authorName: user?.name || 'You',
        upvoteCount: 1,
        upvotedByMe: true,
      },
      ...prev,
    ]);
    setPendingPinCoords(null);
    notify('Place pin dropped on map!');
  };

  const handleUpvote = async (pin) => {
    if (user && !String(pin._id).startsWith('dp-')) {
      try {
        const { data } = await api.post(`/pins/${pin._id}/upvote`);
        setPins((prev) => prev.map((p) => (p._id === pin._id ? data.pin : p)));
        return;
      } catch {
        // fallback
      }
    }
    setPins((prev) =>
      prev.map((p) =>
        p._id === pin._id
          ? {
              ...p,
              upvotedByMe: !p.upvotedByMe,
              upvoteCount: (p.upvoteCount || 0) + (p.upvotedByMe ? -1 : 1),
            }
          : p
      )
    );
  };

  const handleToggleSos = () => {
    const next = !mySos;
    setMySos(next);
    if (next) {
      setMyStatus('SOS — Need help!');
      setFlyTarget({ ...myLocation, zoom: 16, ts: Date.now() });
      notify('SOS Alert broadcast to your circle!');
    } else {
      setMyStatus('Safe now');
      notify('SOS Alert cleared.');
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    const code = joinInput.trim().toUpperCase();
    if (!code) return;
    if (user) {
      try {
        const { data } = await api.post(`/rooms/${code}/join`, myLocation);
        setRoomCode(data.room.code);
        setRoomName(data.room.name);
        setJoinInput('');
        notify(`Joined live room ${data.room.code}`);
        return;
      } catch (err) {
        notify(getErrorMessage(err));
        return;
      }
    }
    setRoomCode(code);
    setRoomName(`Circle ${code}`);
    setJoinInput('');
    notify(`Switched circle to ${code}`);
  };

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
    } catch {
      // ignore
    }
    setCopiedCode(true);
    notify(`Copied invite code: ${roomCode}`);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const filteredPins = useMemo(() => {
    return pins.filter((p) => {
      if (pinCategory !== 'all' && p.category !== pinCategory) return false;
      return distanceKm(myLocation.lat, myLocation.lng, p.lat, p.lng) <= radiusKm;
    });
  }, [pins, pinCategory, radiusKm, myLocation]);

  const myDistToMeetup = distanceKm(
    myLocation.lat,
    myLocation.lng,
    meetingPoint.lat,
    meetingPoint.lng
  );
  const myEta = estimateETA(myDistToMeetup);

  const handleLogin = async (creds) => {
    const { data } = await api.post('/auth/login', creds);
    tokenStorage.set(data.token);
    setUser(data.user);
    notify(`Welcome back, ${data.user.name}!`);
  };

  const handleRegister = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    tokenStorage.set(data.token);
    setUser(data.user);
    notify('Account created & synced with Atlas!');
  };

  const handleLogout = () => {
    tokenStorage.clear();
    setUser(null);
    notify('Signed out — back to preview mode.');
  };

  const allPeople = [
    { id: 'me', name: user?.name || 'You', color: mySos ? '#ef4444' : '#2563eb' },
    ...friends,
  ];

  return (
    <div className="map-shell" data-map-theme={mapStyle}>
      <MapCanvas
        center={city}
        flyTarget={flyTarget}
        mapStyle={mapStyle}
        myLocation={myLocation}
        myName={user?.name || 'You'}
        mySos={mySos}
        friends={friends}
        meetingPoint={meetingPoint}
        pins={filteredPins}
        radiusKm={radiusKm}
        pickMode={pickMode}
        onMapClick={handleMapClick}
      />

      {!panelOpen && (
        <button
          type="button"
          className="fab-pill panel-reopen"
          onClick={() => setPanelOpen(true)}
        >
          <PanelLeftOpen size={17} /> PulseMap
        </button>
      )}

      {/* Floating Place Search Bar */}
      <div className={`floating-search-wrap ${panelOpen ? '' : 'panel-closed'}`}>
        <div className="floating-search">
          <Search size={16} style={{ color: 'var(--text-muted)' }} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any landmark or address to meet…"
            aria-label="Search place"
          />
          {searchQuery && (
            <button
              type="button"
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'grid' }}
              onClick={() => {
                setSearchQuery('');
                setSearchResults([]);
              }}
            >
              <X size={14} style={{ color: 'var(--text-muted)' }} />
            </button>
          )}
        </div>

        {searchResults.length > 0 && (
          <div className="search-results">
            {searchResults.map((place) => (
              <button
                key={place.place_id}
                type="button"
                className="search-result-item"
                onClick={() => handleSelectSearchPlace(place)}
              >
                <MapPin size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {place.display_name}
                </span>
              </button>
            ))}
          </div>
        )}
        {searching && searchResults.length === 0 && (
          <div className="search-results">
            <div style={{ padding: '10px 14px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Searching places…
            </div>
          </div>
        )}
      </div>

      {/* Top-Right Quick Controls */}
      <div className="map-fab-bar">
        <button type="button" className="fab-pill" onClick={toggleLiveGps}>
          <span
            className="live-indicator"
            style={
              !gpsActive
                ? { background: '#f59e0b', boxShadow: '0 0 0 3px rgba(245, 158, 11, 0.22)' }
                : undefined
            }
          />
          {gpsActive ? 'GPS Live' : 'Use GPS'}
        </button>

        <button
          type="button"
          className="fab-pill fab-icon-only"
          onClick={() => setMapStyle((s) => (s === 'light' ? 'dark' : 'light'))}
          title="Switch Light / Dark Map"
        >
          {mapStyle === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>

        <button type="button" className="fab-pill" onClick={() => setAuthOpen(true)}>
          <Cloud size={15} style={{ color: user ? '#10b981' : '#2563eb' }} />
          <span>{user ? user.name.split(' ')[0] : 'Atlas'}</span>
        </button>
      </div>

      {pickMode && (
        <div className="pick-banner">
          <MapPin size={16} />
          <span>
            {pickMode === 'pin'
              ? 'Tap anywhere on the map to drop a Place Pin'
              : 'Tap anywhere on the map to set the Meetup Spot'}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', border: 'none', boxShadow: 'none' }}
            onClick={() => setPickMode(null)}
          >
            <X size={14} /> Cancel
          </button>
        </div>
      )}

      {mySos && (
        <div className="sos-banner">
          <AlertTriangle size={18} />
          <span>SOS Active — Everyone in {roomCode} sees your pin!</span>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#fff', color: '#dc2626', border: 'none' }}
            onClick={handleToggleSos}
          >
            I&apos;m Safe
          </button>
        </div>
      )}

      {/* Bottom Floating Quick Dock */}
      <div className={`map-dock ${panelOpen ? '' : 'panel-closed'}`}>
        <button
          type="button"
          className="dock-btn primary"
          onClick={() => {
            setPickMode('pin');
            notify('Tap anywhere on the map to drop a pin!');
          }}
        >
          <Plus size={15} /> Drop Pin
        </button>
        <button
          type="button"
          className="dock-btn"
          onClick={() => {
            setPickMode('meetup');
            notify('Tap anywhere on the map to move meetup spot!');
          }}
        >
          <Flag size={14} /> Meetup
        </button>
        <button
          type="button"
          className="dock-btn"
          onClick={() => setFlyTarget({ ...myLocation, zoom: 15, ts: Date.now() })}
        >
          <Crosshair size={14} /> Recenter
        </button>
        <span className="dock-sep" />
        <button
          type="button"
          className={`dock-btn ${mySos ? 'sos-active' : ''}`}
          style={!mySos ? { color: '#ef4444' } : undefined}
          onClick={handleToggleSos}
        >
          <AlertTriangle size={14} /> {mySos ? 'Safe' : 'SOS'}
        </button>
      </div>

      {/* Left Frosted Glass Panel */}
      <aside className={`side-panel ${panelOpen ? '' : 'collapsed'}`}>
        <div className="panel-header">
          <div className="brand-row">
            <div className="brand-icon">
              <Navigation size={20} />
            </div>
            <div>
              <div className="brand-name">PulseMap</div>
              <div className="brand-sub">
                <span className="live-dot-sm" />
                Live circle · {city.name}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setPanelOpen(false)}
            title="Collapse sidebar"
          >
            <PanelLeftClose size={17} />
          </button>
        </div>

        <nav className="tabs" aria-label="PulseMap navigation">
          <button
            type="button"
            className={`tab ${tab === 'live' ? 'active' : ''}`}
            onClick={() => setTab('live')}
          >
            <Users size={14} /> Live Room
          </button>
          <button
            type="button"
            className={`tab ${tab === 'pins' ? 'active' : ''}`}
            onClick={() => setTab('pins')}
          >
            <Compass size={14} /> Nearby
          </button>
          <button
            type="button"
            className={`tab ${tab === 'setup' ? 'active' : ''}`}
            onClick={() => setTab('setup')}
          >
            <Settings2 size={14} /> Explore
          </button>
        </nav>

        <div className="panel-body">
          {tab === 'live' && (
            <div className="tab-fade">
              <div className="hero-circle-card">
                <div className="card-title-row" style={{ marginBottom: 4 }}>
                  <div>
                    <div className="section-label">Active Meetup</div>
                    <div className="circle-title">{roomName}</div>
                  </div>
                  <button
                    type="button"
                    className="room-badge"
                    onClick={copyRoomCode}
                    title="Copy room code"
                  >
                    {roomCode} {copiedCode ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                </div>

                <div className="avatar-stack-row">
                  <div className="avatar-stack">
                    {allPeople.map((p) => (
                      <span
                        key={p.id}
                        className="stack-dot"
                        style={{ background: p.color }}
                        title={p.name}
                      >
                        {p.name[0].toUpperCase()}
                      </span>
                    ))}
                  </div>
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    {allPeople.length} sharing live
                  </span>
                </div>

                <div className="meetup-summary">
                  <div className="meetup-summary-icon">
                    <Flag size={15} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{meetingPoint.label}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {formatDistance(myDistToMeetup)} away · {myEta.walk} walk · {myEta.drive} drive
                    </div>
                  </div>
                </div>

                <div className="btn-grid">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setPickMode('meetup');
                      notify('Tap anywhere on the map to set meetup spot.');
                    }}
                  >
                    <Flag size={13} /> Move Meetup
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setFlyTarget({ ...meetingPoint, zoom: 15, ts: Date.now() })}
                  >
                    <Crosshair size={13} /> Focus Spot
                  </button>
                </div>
              </div>

              <div className="card">
                <div className="card-title-row">
                  <span className="section-label">My Status</span>
                  <button
                    type="button"
                    className={`btn btn-sm ${mySos ? 'btn-success' : 'btn-danger'}`}
                    onClick={handleToggleSos}
                  >
                    <AlertTriangle size={12} /> {mySos ? 'Clear SOS' : 'SOS'}
                  </button>
                </div>
                <div className="status-chips">
                  {STATUS_OPTIONS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`chip ${myStatus === st ? 'active' : ''}`}
                      onClick={() => {
                        setMyStatus(st);
                        notify(`Status: ${st}`);
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="card">
                <div className="card-title-row">
                  <span className="section-label">Live ETAs</span>
                  <label
                    style={{
                      fontSize: '0.72rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      cursor: 'pointer',
                      fontWeight: 600,
                      color: 'var(--text-2)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={simulateMove}
                      onChange={(e) => setSimulateMove(e.target.checked)}
                      style={{ accentColor: '#2563eb' }}
                    />
                    Simulate
                  </label>
                </div>

                <div className="member-list">
                  <button
                    type="button"
                    className={`member-row ${mySos ? 'sos' : ''}`}
                    onClick={() => setFlyTarget({ ...myLocation, zoom: 15, ts: Date.now() })}
                  >
                    <div className="member-top">
                      <span
                        className="mini-avatar"
                        style={{ background: mySos ? '#ef4444' : '#2563eb' }}
                      >
                        {(user?.name || 'Y')[0].toUpperCase()}
                      </span>
                      <div className="member-info">
                        <div className="member-name">You {gpsActive ? '· GPS' : ''}</div>
                        <div className="member-status">{myStatus}</div>
                      </div>
                      <div className="member-dist">
                        <div className="dist-val">{formatDistance(myDistToMeetup)}</div>
                        <div className="eta-val">{myEta.walk} walk</div>
                      </div>
                    </div>
                  </button>

                  {friends.map((f) => {
                    const distToSpot = distanceKm(f.lat, f.lng, meetingPoint.lat, meetingPoint.lng);
                    const eta = estimateETA(distToSpot);
                    const pct = Math.max(10, Math.min(100, Math.round((1 - distToSpot / 2.6) * 100)));
                    const arrived = f.status === 'Arrived';
                    return (
                      <button
                        key={f.id}
                        type="button"
                        className="member-row"
                        onClick={() => setFlyTarget({ lat: f.lat, lng: f.lng, zoom: 16, ts: Date.now() })}
                      >
                        <div className="member-top">
                          <span className="mini-avatar" style={{ background: f.color }}>
                            {f.name[0]}
                          </span>
                          <div className="member-info">
                            <div className="member-name">
                              {f.name}
                              {arrived && <span className="arrived-pill">ARRIVED</span>}
                            </div>
                            <div className="member-status">{f.status}</div>
                          </div>
                          <div className="member-dist">
                            <div className="dist-val">{formatDistance(distToSpot)}</div>
                            <div className="eta-val">{arrived ? 'At spot' : eta.walk}</div>
                          </div>
                        </div>
                        <div className="eta-track">
                          <div
                            className="eta-fill"
                            style={{
                              width: `${arrived ? 100 : pct}%`,
                              background: arrived ? '#10b981' : f.color,
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form className="card" onSubmit={handleJoinRoom}>
                <div className="section-label" style={{ marginBottom: 8 }}>
                  Join Room by Code
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value)}
                    placeholder="e.g. ROAD24"
                    style={{
                      flex: 1,
                      padding: '8px 11px',
                      borderRadius: 10,
                      border: '1px solid var(--panel-border)',
                      background: 'var(--panel-solid)',
                      fontSize: '0.82rem',
                      textTransform: 'uppercase',
                      fontWeight: 700,
                      outline: 'none',
                    }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    Join
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'pins' && (
            <div className="tab-fade">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setPickMode('pin');
                  notify('Tap anywhere on the map to drop a new pin!');
                }}
              >
                <Plus size={16} /> Drop a Place Pin
              </button>

              <div className="card">
                <div className="card-title-row">
                  <span className="section-label">Radius Filter</span>
                  <strong style={{ fontSize: '0.82rem', color: 'var(--primary)' }}>
                    {radiusKm} km
                  </strong>
                </div>
                <input
                  type="range"
                  min="1"
                  max="15"
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#2563eb' }}
                />

                <div className="status-chips" style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className={`chip ${pinCategory === 'all' ? 'active' : ''}`}
                    onClick={() => setPinCategory('all')}
                  >
                    All ({pins.length})
                  </button>
                  {Object.entries(PIN_META).map(([key, meta]) => (
                    <button
                      key={key}
                      type="button"
                      className={`chip ${pinCategory === key ? 'active' : ''}`}
                      onClick={() => setPinCategory(key)}
                    >
                      {meta.emoji} {meta.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="member-list">
                {filteredPins.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    No pins inside {radiusKm} km yet. Widen the radius or drop one!
                  </div>
                ) : (
                  filteredPins.map((pin) => {
                    const meta = PIN_META[pin.category] || PIN_META.cafe;
                    const dist = distanceKm(myLocation.lat, myLocation.lng, pin.lat, pin.lng);
                    return (
                      <div
                        key={pin._id}
                        className="pin-card"
                        onClick={() =>
                          setFlyTarget({ lat: pin.lat, lng: pin.lng, zoom: 16, ts: Date.now() })
                        }
                      >
                        <div className="pin-emoji" style={{ background: meta.color }}>
                          {meta.emoji}
                        </div>
                        <div className="pin-body">
                          <h4 className="pin-title">{pin.title}</h4>
                          {pin.description && <p className="pin-desc">{pin.description}</p>}
                          <div className="pin-foot">
                            <span>
                              {formatDistance(dist)} · {pin.authorName}
                            </span>
                            <button
                              type="button"
                              className={`upvote-btn ${pin.upvotedByMe ? 'active' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpvote(pin);
                              }}
                            >
                              <ThumbsUp size={11} /> {pin.upvoteCount || 0}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {tab === 'setup' && (
            <div className="tab-fade">
              <div className="card">
                <div className="section-label" style={{ marginBottom: 10 }}>
                  Explore Cities
                </div>
                <div className="btn-grid">
                  {CITIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`city-card ${city.id === c.id ? 'active' : ''}`}
                      onClick={() => switchCity(c)}
                    >
                      <div className="city-card-name">{c.name}</div>
                      <div className="city-card-spot">{c.meetup}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="card">
                <div className="section-label" style={{ marginBottom: 9 }}>
                  Map Style
                </div>
                <div className="btn-grid">
                  <button
                    type="button"
                    className={`btn btn-sm ${mapStyle === 'light' ? 'btn-primary' : ''}`}
                    onClick={() => setMapStyle('light')}
                  >
                    <Sun size={14} /> Light Streets
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${mapStyle === 'dark' ? 'btn-primary' : ''}`}
                    onClick={() => setMapStyle('dark')}
                  >
                    <Moon size={14} /> Dark Night
                  </button>
                </div>
              </div>

              <div className="card">
                <div className="section-label" style={{ marginBottom: 6 }}>
                  MongoDB Atlas + Socket.io
                </div>
                <p style={{ margin: '0 0 11px', fontSize: '0.78rem', color: 'var(--text-2)', lineHeight: 1.48 }}>
                  Powered by <strong>MongoDB 2dsphere</strong> geospatial queries and real-time{' '}
                  <strong>Socket.io</strong> WebSockets across devices.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => setAuthOpen(true)}
                >
                  <Cloud size={15} /> {user ? `Connected: ${user.name}` : 'Sign In / Connect Atlas'}
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      <PinModal
        coords={pendingPinCoords}
        onClose={() => setPendingPinCoords(null)}
        onSave={handleSavePin}
      />

      <AuthModal
        isOpen={authOpen}
        user={user}
        onClose={() => setAuthOpen(false)}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onLogout={handleLogout}
      />

      {toast && (
        <div className="toast" role="status">
          <span className="live-dot-sm" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
