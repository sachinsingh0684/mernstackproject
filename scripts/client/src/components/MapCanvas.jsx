import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PIN_META, distanceKm, formatDistance } from '../utils/geo';

// OpenStreetMap tiles (no API key required)
const TILE_URLS = {
  light: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  dark: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
};

const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function makeAvatarIcon(name, color, isMe = false, sos = false) {
  const initial = (name || 'U').trim().charAt(0).toUpperCase();
  const pulseClass = sos
    ? 'marker-pulse sos'
    : isMe
      ? 'marker-pulse me'
      : 'marker-pulse';

  return L.divIcon({
    className: 'custom-div-icon',
    html: `
      <div class="avatar-pin-wrap">
        <span class="${pulseClass}" style="border-color:${sos ? '#ef4444' : color}"></span>
        <span class="avatar-pin" style="background:${sos ? '#ef4444' : color}">${initial}</span>
        <span class="avatar-tag">${isMe ? 'You' : name}</span>
      </div>
    `,
    iconSize: [44, 54],
    iconAnchor: [22, 22],
  });
}

function makeMeetupIcon(label) {
  return L.divIcon({
    className: 'custom-div-icon',
    html: `
      <div class="meetup-pin-wrap">
        <span class="meetup-dot">📍</span>
        <span class="meetup-tag">${label || 'Meetup Spot'}</span>
      </div>
    `,
    iconSize: [44, 54],
    iconAnchor: [22, 26],
  });
}

function makePlaceIcon(category) {
  const meta = PIN_META[category] || PIN_META.cafe;

  return L.divIcon({
    className: 'custom-div-icon',
    html: `<div class="place-pin" style="background:${meta.color}" title="${meta.label}">${meta.emoji}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

export default function MapCanvas({
  center,
  flyTarget,
  mapStyle,
  myLocation,
  myName,
  mySos,
  friends,
  meetingPoint,
  pins,
  radiusKm,
  pickMode,
  onMapClick,
  onPinSelect,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileRef = useRef(null);
  const layerGroupRef = useRef(null);

  const clickHandlerRef = useRef(onMapClick);
  clickHandlerRef.current = onMapClick;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 14,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    tileRef.current = L.tileLayer(
      TILE_URLS[mapStyle] || TILE_URLS.light,
      {
        attribution: TILE_ATTRIBUTION,
        maxZoom: 19,
      }
    ).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      if (clickHandlerRef.current) {
        clickHandlerRef.current(e.latlng.lat, e.latlng.lng);
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Switch light / dark map tiles
  useEffect(() => {
    if (!mapRef.current) return;

    if (tileRef.current) {
      mapRef.current.removeLayer(tileRef.current);
    }

    tileRef.current = L.tileLayer(
      TILE_URLS[mapStyle] || TILE_URLS.light,
      {
        attribution: TILE_ATTRIBUTION,
        maxZoom: 19,
      }
    ).addTo(mapRef.current);
  }, [mapStyle]);

  // Smooth flyTo camera movement
  useEffect(() => {
    if (!mapRef.current || !flyTarget) return;

    mapRef.current.flyTo(
      [flyTarget.lat, flyTarget.lng],
      flyTarget.zoom || 15,
      { duration: 0.9 }
    );
  }, [flyTarget]);

  // Update cursor when picking a location
  useEffect(() => {
    if (!containerRef.current) return;

    containerRef.current.style.cursor = pickMode
      ? 'crosshair'
      : '';
  }, [pickMode]);

  // Render dynamic layers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;

    group.clearLayers();

    // Radius ring around user
    if (myLocation && radiusKm) {
      L.circle(
        [myLocation.lat, myLocation.lng],
        {
          radius: radiusKm * 1000,
          color: '#2563eb',
          weight: 1.5,
          opacity: 0.35,
          fillColor: '#3b82f6',
          fillOpacity: 0.05,
          dashArray: '6 6',
        }
      ).addTo(group);
    }

    // Meetup beacon
    if (meetingPoint?.lat && meetingPoint?.lng) {
      L.marker(
        [meetingPoint.lat, meetingPoint.lng],
        {
          icon: makeMeetupIcon(meetingPoint.label),
          zIndexOffset: 400,
        }
      )
        .bindPopup(
          `<div class="map-popup">
            <strong>${meetingPoint.label || 'Meetup Spot'}</strong>
            <br/>Shared destination
          </div>`
        )
        .addTo(group);
    }

    // Community / Nearby Pins
    pins.forEach((pin) => {
      const meta = PIN_META[pin.category] || PIN_META.cafe;

      const dist = myLocation
        ? formatDistance(
            distanceKm(
              myLocation.lat,
              myLocation.lng,
              pin.lat,
              pin.lng
            )
          )
        : '';

      const marker = L.marker(
        [pin.lat, pin.lng],
        {
          icon: makePlaceIcon(pin.category),
          zIndexOffset: 200,
        }
      ).bindPopup(
        `<div class="map-popup">
          <div style="font-size:11px;font-weight:700;color:${meta.color};text-transform:uppercase">
            ${meta.emoji} ${meta.label}
          </div>
          <strong style="font-size:14px">${pin.title}</strong>
          ${
            pin.description
              ? `<p style="margin:4px 0;font-size:12px;color:#475569">${pin.description}</p>`
              : ''
          }
          <div style="font-size:11px;color:#64748b;margin-top:4px">
            By ${pin.authorName || 'Community'}${dist ? ` · ${dist} away` : ''}
          </div>
        </div>`
      );

      marker.on('click', () => {
        if (onPinSelect) onPinSelect(pin);
      });

      marker.addTo(group);
    });

    // Friends + route lines
    friends.forEach((friend) => {
      const refLat = meetingPoint?.lat ?? myLocation?.lat;
      const refLng = meetingPoint?.lng ?? myLocation?.lng;

      if (refLat !== undefined && refLng !== undefined) {
        L.polyline(
          [
            [friend.lat, friend.lng],
            [refLat, refLng],
          ],
          {
            color: friend.sos ? '#ef4444' : friend.color,
            weight: 2.5,
            opacity: 0.55,
            dashArray: '6 8',
          }
        ).addTo(group);
      }

      const dLabel =
        myLocation !== null
          ? formatDistance(
              distanceKm(
                myLocation.lat,
                myLocation.lng,
                friend.lat,
                friend.lng
              )
            )
          : '';

      L.marker(
        [friend.lat, friend.lng],
        {
          icon: makeAvatarIcon(
            friend.name,
            friend.color,
            false,
            friend.sos
          ),
          zIndexOffset: friend.sos ? 900 : 500,
        }
      )
        .bindPopup(
          `<div class="map-popup">
            <strong>
              ${friend.name}${friend.sos ? ' — SOS ALERT!' : ''}
            </strong>
            <div style="font-size:12px;margin-top:2px">
              ${friend.status || 'Active'}
            </div>
            ${
              dLabel
                ? `<div style="font-size:11px;color:#64748b;margin-top:4px">${dLabel} from you</div>`
                : ''
            }
          </div>`
        )
        .addTo(group);
    });

    // My live location marker + meetup route
    if (myLocation) {
      if (meetingPoint?.lat && meetingPoint?.lng) {
        L.polyline(
          [
            [myLocation.lat, myLocation.lng],
            [meetingPoint.lat, meetingPoint.lng],
          ],
          {
            color: mySos ? '#ef4444' : '#2563eb',
            weight: 3,
            opacity: 0.72,
            dashArray: '8 8',
          }
        ).addTo(group);
      }

      L.marker(
        [myLocation.lat, myLocation.lng],
        {
          icon: makeAvatarIcon(
            myName || 'Y',
            '#2563eb',
            true,
            mySos
          ),
          zIndexOffset: 1000,
        }
      )
        .bindPopup(
          `<div class="map-popup">
            <strong>You (${myName || 'Live'})</strong>
            <div style="font-size:11px;color:#64748b">
              ${myLocation.lat.toFixed(4)}, ${myLocation.lng.toFixed(4)}
            </div>
          </div>`
        )
        .addTo(group);
    }
  }, [
    myLocation,
    myName,
    mySos,
    friends,
    meetingPoint,
    pins,
    radiusKm,
    mapStyle,
    onPinSelect,
  ]);

  return <div ref={containerRef} className="map-canvas" />;
}