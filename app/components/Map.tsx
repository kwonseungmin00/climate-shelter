'use client'

import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const defaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
})

const greenIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
})

const redIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [35, 57], iconAnchor: [17, 57], popupAnchor: [1, -34],
})

interface Props {
    parks: any[]
    shelters: any[]
    highlightParks?: any[]
    highlightShelters?: any[]
    showParks?: boolean
    showShelters?: boolean
    showHighlight?: boolean
    selectedDistrict?: string | null
}

export default function Map({
                                parks, shelters,
                                highlightParks = [], highlightShelters = [],
                                showParks = true, showShelters = true, showHighlight = true,
                                selectedDistrict = null
                            }: Props) {

    const highlightParkNames = highlightParks.map(p => p.name)
    const highlightShelterNames = highlightShelters.map(s => s.name)

    // 구 선택시 해당 구 공원만 필터
    const filteredParks = selectedDistrict
        ? parks.filter(p => p.district === selectedDistrict)
        : parks

    return (
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            <MapContainer
                center={[37.5665, 126.9780]}
                zoom={11}
                style={{ height: '100%', width: '100%' }}
            >
                <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {/* 공원 마커 */}
                {showParks && filteredParks.map((park, i) => {
                    if (!park.lat || !park.lng) return null
                    const isHighlight = showHighlight && highlightParkNames.includes(park.name)
                    return (
                        <Marker
                            key={`park-${i}`}
                            position={[parseFloat(park.lat), parseFloat(park.lng)]}
                            icon={isHighlight ? redIcon : greenIcon}
                            zIndexOffset={isHighlight ? 1000 : 0}
                        >
                            <Popup>
                                <div style={{ fontSize: 13 }}>
                                    {isHighlight && (
                                        <div style={{
                                            background: '#e74c3c', color: 'white', borderRadius: 4,
                                            padding: '2px 8px', fontSize: 11, marginBottom: 6, textAlign: 'center'
                                        }}>⭐ AI 추천 공원</div>
                                    )}
                                    <b>🌳 {park.name}</b><br />
                                    <span style={{ color: '#666' }}>{park.district}</span><br />
                                    <span style={{ color: '#888', fontSize: 11 }}>{park.address}</span>
                                </div>
                            </Popup>
                        </Marker>
                    )
                })}

                {/* 쉼터 마커 */}
                {showShelters && shelters.slice(0, 200).map((shelter, i) => {
                    if (!shelter.lat || !shelter.lng) return null
                    const isHighlight = showHighlight && highlightShelterNames.includes(shelter.name)
                    return (
                        <Marker
                            key={`shelter-${i}`}
                            position={[parseFloat(shelter.lat), parseFloat(shelter.lng)]}
                            icon={isHighlight ? redIcon : defaultIcon}
                            zIndexOffset={isHighlight ? 1000 : 0}
                        >
                            <Popup>
                                <div style={{ fontSize: 13 }}>
                                    {isHighlight && (
                                        <div style={{
                                            background: '#e74c3c', color: 'white', borderRadius: 4,
                                            padding: '2px 8px', fontSize: 11, marginBottom: 6, textAlign: 'center'
                                        }}>⭐ AI 추천 쉼터</div>
                                    )}
                                    <b>🏠 {shelter.name}</b><br />
                                    <span style={{ color: '#339af0' }}>{shelter.type2}</span><br />
                                    <span style={{ color: '#888', fontSize: 11 }}>{shelter.address}</span><br />
                                    <span style={{ color: '#888', fontSize: 11 }}>수용인원: {shelter.capacity}명</span>
                                </div>
                            </Popup>
                        </Marker>
                    )
                })}
            </MapContainer>
        </div>
    )
}