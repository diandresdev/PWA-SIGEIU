import { useEffect } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

export interface Coordinates {
  lat: number
  lng: number
}

const reportPin = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

function MapClickHandler({ onChange }: { onChange: (coords: Coordinates) => void }) {
  useMapEvents({
    click(event) {
      onChange({ lat: event.latlng.lat, lng: event.latlng.lng })
    },
  })
  return null
}

function MapViewport({ position }: { position: Coordinates }) {
  const map = useMap()
  useEffect(() => {
    map.flyTo([position.lat, position.lng], Math.max(map.getZoom(), 16), { duration: 0.45 })
  }, [map, position.lat, position.lng])
  return null
}

function DraggableReportMarker({
  position,
  onChange,
}: {
  position: Coordinates
  onChange: (coords: Coordinates) => void
}) {
  return (
    <Marker
      position={[position.lat, position.lng]}
      icon={reportPin}
      draggable
      eventHandlers={{
        dragend(event) {
          const marker = event.target as L.Marker
          const next = marker.getLatLng()
          onChange({ lat: next.lat, lng: next.lng })
        },
      }}
    />
  )
}

interface ReportMapProps {
  position: Coordinates
  onPositionChange: (coords: Coordinates) => void
}

export function ReportMap({ position, onPositionChange }: ReportMapProps) {
  return (
    <div className="map-frame">
      <MapContainer
        center={[position.lat, position.lng]}
        zoom={15}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onChange={onPositionChange} />
        <MapViewport position={position} />
        <DraggableReportMarker position={position} onChange={onPositionChange} />
      </MapContainer>
    </div>
  )
}
