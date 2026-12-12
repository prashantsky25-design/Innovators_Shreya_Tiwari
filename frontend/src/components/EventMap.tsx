import React, { useEffect, useRef } from 'react';
import { EventItem } from '../types/index.js';
import L from '../services/mapAssets.js';

// Custom styled SVG pin for EventSphere
const createCustomPin = (color: string) => {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `
      <div style="background-color: ${color}; width: 32px; height: 32px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; items-center: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.3); border: 2px solid #ffffff;">
        <div style="width: 10px; height: 10px; background-color: #ffffff; border-radius: 50%; transform: rotate(45deg); margin: auto;"></div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });
};

interface EventMapProps {
  events: EventItem[];
  userLocation?: [number, number] | null;
  radiusKm?: number;
  height?: string;
}

export const EventMap: React.FC<EventMapProps> = ({
  events,
  userLocation,
  radiusKm,
  height = '500px',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => () => {
    mapInstanceRef.current?.remove();
    mapInstanceRef.current = null;
    markersLayerRef.current = null;
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Default center around NCR / New Delhi or userLocation
      const defaultCenter: [number, number] = userLocation || [28.6139, 77.2090];

      const map = L.map(mapContainerRef.current).setView(defaultCenter, 11);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();

    const bounds = L.latLngBounds([]);

    // Add user location circle & marker if available
    if (userLocation) {
      const userMarker = L.circleMarker(userLocation, {
        radius: 8,
        fillColor: 'var(--primary)',
        color: '#ffffff',
        weight: 2,
        fillOpacity: 1,
      }).bindPopup('<strong>Your Current Location</strong>');
      markersLayer.addLayer(userMarker);
      bounds.extend(userLocation);

      if (radiusKm) {
        const radiusCircle = L.circle(userLocation, {
          radius: radiusKm * 1000,
          color: 'var(--info)',
          fillColor: 'var(--info)',
          fillOpacity: 0.1,
          weight: 1,
          dashArray: '4 4',
        });
        markersLayer.addLayer(radiusCircle);
        bounds.extend(radiusCircle.getBounds());
      }
    }

    // Add event markers
    events.forEach((ev) => {
      if (ev.location && ev.location.coordinates && ev.location.coordinates.length === 2) {
        const [lng, lat] = ev.location.coordinates;
        if (lat && lng && !isNaN(lat) && !isNaN(lng)) {
          const latLng: [number, number] = [lat, lng];

          const marker = L.marker(latLng, {
            icon: createCustomPin(ev.domain === 'AI/ML' ? 'var(--info)' : ev.domain === 'Hackathons' ? '#f59e0b' : '#10b981'),
          });

          const popupContent = document.createElement('div');
          popupContent.className = 'p-1 min-w-48';
          const category = document.createElement('small');
          category.textContent = ev.domain;
          const title = document.createElement('h4');
          title.className = 'font-bold text-sm';
          title.textContent = ev.title;
          const venue = document.createElement('p');
          venue.textContent = ev.venueName;
          const details = document.createElement('a');
          details.href = `/${ev.eventType === 'hackathon' ? 'hackathons' : 'events'}/${encodeURIComponent(ev.slug || ev._id)}`;
          details.textContent = ev.title;
          details.setAttribute('aria-label', `View ${ev.title}`);
          popupContent.append(category, title, venue, details);

          marker.bindPopup(popupContent);
          markersLayer.addLayer(marker);
          bounds.extend(latLng);
        }
      }
    });

    if (events.length > 0 && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [events, userLocation, radiusKm]);

  return (
    <div className="relative rounded overflow-hidden border border-slate-200 dark:border-slate-800">
      <div ref={mapContainerRef} style={{ height, width: '100%' }} />
    </div>
  );
};
