import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  IconButton,
  Chip,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Divider,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  Switch,
  FormControlLabel,
  Alert,
  Drawer,
  AppBar,
  Toolbar,
  CircularProgress,
} from '@mui/material';
import {
  Map,
  LocationOn,
  MyLocation,
  Layers,
  FilterList,
  Fullscreen,
  FullscreenExit,
  Close,
  ZoomIn,
  ZoomOut,
  CenterFocusStrong,
  Satellite,
  Terrain,
  Traffic,
  DirectionsWalk,
  DirectionsCar,
  Info,
  PhotoCamera,
  Euro,
  Straighten,
} from '@mui/icons-material';

interface LocationMapViewProps {
  locations: any[];
  selectedLocationIds?: number[];
  onLocationSelect?: (location: any) => void;
  onLocationClick?: (location: any) => void;
  height?: string | number;
  showControls?: boolean;
  initialCenter?: { lat: number; lng: number };
  initialZoom?: number;
}

interface MapMarker {
  id: number;
  position: { lat: number; lng: number };
  location: any;
  status: string;
  cluster?: boolean;
}

interface MapCluster {
  id: string;
  position: { lat: number; lng: number };
  count: number;
  locations: any[];
}

const LocationMapView: React.FC<LocationMapViewProps> = ({
  locations,
  selectedLocationIds = [],
  onLocationSelect,
  onLocationClick,
  height = '600px',
  showControls = true,
  initialCenter = { lat: 45.9432, lng: 24.9668 }, // Romania center
  initialZoom = 7,
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [markers, setMarkers] = useState<Map<number, google.maps.Marker>>(
    () => new (globalThis.Map)<number, google.maps.Marker>()
  );
  const [clusters, setClusters] = useState<MapCluster[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [currentView, setCurrentView] = useState<'roadmap' | 'satellite' | 'terrain'>('roadmap');
  const [showTraffic, setShowTraffic] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState<any>(null);
  const [searchRadius, setSearchRadius] = useState(0);
  const [filterStatus, setFilterStatus] = useState<string[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  // Initialize Google Maps
  useEffect(() => {
    if (!window.google && !document.querySelector('#google-maps-script')) {
      const script = document.createElement('script');
      script.id = 'google-maps-script';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.REACT_APP_GOOGLE_MAPS_API_KEY}&libraries=geometry,places`;
      script.async = true;
      script.defer = true;
      
      script.onload = () => {
        initializeMap();
      };
      
      document.head.appendChild(script);
    } else if (window.google) {
      initializeMap();
    }
  }, []);

  const initializeMap = useCallback(() => {
    if (!mapRef.current || !window.google) return;

    const map = new window.google.maps.Map(mapRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      mapTypeId: currentView as google.maps.MapTypeId,
      styles: [
        {
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{ visibility: 'off' }]
        }
      ],
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
    });

    setMapInstance(map);
    setMapLoaded(true);

    // Add click listener to map
    map.addListener('click', () => {
      setSelectedMarker(null);
    });
  }, [initialCenter, initialZoom, currentView]);

  // Process locations and create markers
  useEffect(() => {
    if (!mapInstance || !mapLoaded) return;

    // Clear existing markers
    markers.forEach((marker: google.maps.Marker) => marker.setMap(null));
    setMarkers(new (globalThis.Map)<number, google.maps.Marker>());

    const newMarkers = new (globalThis.Map)<number, google.maps.Marker>();
    const processedLocations: MapMarker[] = [];

    locations.forEach(location => {
      // Skip if filtered
      if (filterStatus.length > 0 && !filterStatus.includes(location.status)) {
        return;
      }

      let lat: number, lng: number;

      // Parse GPS coordinates
      if (location.gps) {
        const coords = location.gps.split(',').map((coord: string) => parseFloat(coord.trim()));
        if (coords.length === 2 && !isNaN(coords[0]) && !isNaN(coords[1])) {
          [lat, lng] = coords;
        } else {
          return; // Skip if invalid GPS
        }
      } else if (location.latitude && location.longitude) {
        lat = parseFloat(location.latitude);
        lng = parseFloat(location.longitude);
      } else {
        return; // Skip if no coordinates
      }

      processedLocations.push({
        id: location.id,
        position: { lat, lng },
        location,
        status: location.status || 'disponibil',
      });
    });

    // Create markers
    processedLocations.forEach(({ id, position, location, status }) => {
      const markerIcon = {
        url: getMarkerIcon(status, selectedLocationIds.includes(id)),
        scaledSize: new window.google.maps.Size(40, 40),
        anchor: new window.google.maps.Point(20, 40),
      };

      const marker = new window.google.maps.Marker({
        position,
        map: mapInstance,
        title: location.nume,
        icon: markerIcon,
      });

      // Create info window
      const infoWindow = new window.google.maps.InfoWindow({
        content: createInfoWindowContent(location),
      });

      marker.addListener('click', () => {
        // Close other info windows
        markers.forEach((m: google.maps.Marker, markerId: number) => {
          if (markerId !== id) {
            m.infoWindow?.close();
          }
        });

        infoWindow.open(mapInstance, marker);
        setSelectedMarker({ marker, location });
        onLocationClick?.(location);
      });

      marker.infoWindow = infoWindow;
      newMarkers.set(id, marker);
    });

    setMarkers(newMarkers);
  }, [mapInstance, mapLoaded, locations, filterStatus, selectedLocationIds]);

  const getMarkerIcon = (status: string, isSelected: boolean) => {
    const baseUrl = 'data:image/svg+xml;base64,';
    let color = '#4CAF50'; // disponibil
    
    switch (status) {
      case 'inchiriat':
        color = '#FF9800';
        break;
      case 'rezervat':
        color = '#2196F3';
        break;
      case 'maintenance':
        color = '#9C27B0';
        break;
      case 'inactive':
        color = '#757575';
        break;
    }

    if (isSelected) {
      color = '#F44336'; // Red for selected
    }

    const svg = `
      <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="15" fill="${color}" stroke="white" stroke-width="3"/>
        <circle cx="20" cy="20" r="5" fill="white"/>
      </svg>
    `;
    
    return baseUrl + btoa(svg);
  };

  const createInfoWindowContent = (location: any) => {
    const statusColors: Record<string, string> = {
      disponibil: '#4CAF50',
      inchiriat: '#FF9800',
      rezervat: '#2196F3',
      maintenance: '#9C27B0',
      inactive: '#757575',
    };
    const statusColor = statusColors[location.status] || '#757575';

    return `
      <div style="max-width: 300px; font-family: Arial, sans-serif;">
        <h3 style="margin: 0 0 10px 0; color: #333;">${location.nume}</h3>
        <p style="margin: 0 0 8px 0; color: #666; font-size: 14px;">
          <strong>📍</strong> ${location.adresa}
        </p>
        <p style="margin: 0 0 8px 0; color: #666; font-size: 14px;">
          <strong>📏</strong> ${location.dimensiune || 'N/A'} | 
          <strong>💰</strong> ${location.pretRatecard || location.pret || 0} EUR
        </p>
        <div style="margin: 8px 0;">
          <span style="
            background: ${statusColor}; 
            color: white; 
            padding: 4px 8px; 
            border-radius: 12px; 
            font-size: 12px;
            text-transform: capitalize;
          ">
            ${location.status || 'disponibil'}
          </span>
        </div>
        ${location.linkFoto || location.imagine ? `
          <img src="${location.linkFoto || location.imagine}" 
               alt="${location.nume}" 
               style="width: 100%; max-height: 150px; object-fit: cover; border-radius: 4px; margin-top: 8px;"
               onerror="this.style.display='none'">
        ` : ''}
      </div>
    `;
  };

  const handleMapTypeChange = (type: 'roadmap' | 'satellite' | 'terrain') => {
    if (mapInstance) {
      mapInstance.setMapTypeId(type as google.maps.MapTypeId);
      setCurrentView(type);
    }
  };

  const handleTrafficToggle = () => {
    if (mapInstance) {
      if (showTraffic) {
        // Remove traffic layer
        mapInstance.trafficLayer?.setMap(null);
      } else {
        // Add traffic layer
        const trafficLayer = new window.google.maps.TrafficLayer();
        trafficLayer.setMap(mapInstance);
        mapInstance.trafficLayer = trafficLayer;
      }
      setShowTraffic(!showTraffic);
    }
  };

  const handleZoomIn = () => {
    if (mapInstance) {
      mapInstance.setZoom(mapInstance.getZoom() + 1);
    }
  };

  const handleZoomOut = () => {
    if (mapInstance) {
      mapInstance.setZoom(mapInstance.getZoom() - 1);
    }
  };

  const handleCenterOnLocations = () => {
    if (mapInstance && markers.size > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      markers.forEach((marker: google.maps.Marker) => {
        const position = marker.getPosition();
        if (position) {
          bounds.extend(position);
        }
      });
      mapInstance.fitBounds(bounds);
    }
  };

  const handleGetUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userPos = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(userPos);
          
          if (mapInstance) {
            mapInstance.setCenter(userPos);
            mapInstance.setZoom(12);
            
            // Add user location marker
            new window.google.maps.Marker({
              position: userPos,
              map: mapInstance,
              title: 'Locația ta',
              icon: {
                url: 'data:image/svg+xml;base64,' + btoa(`
                  <svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="10" cy="10" r="8" fill="#4285F4" stroke="white" stroke-width="2"/>
                    <circle cx="10" cy="10" r="3" fill="white"/>
                  </svg>
                `),
                scaledSize: new window.google.maps.Size(20, 20),
              },
            });
          }
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };

  const statusOptions = [
    { value: 'disponibil', label: 'Disponibil', color: '#4CAF50' },
    { value: 'inchiriat', label: 'Închiriat', color: '#FF9800' },
    { value: 'rezervat', label: 'Rezervat', color: '#2196F3' },
    { value: 'maintenance', label: 'Mentenanță', color: '#9C27B0' },
    { value: 'inactive', label: 'Inactiv', color: '#757575' },
  ];

  if (!mapLoaded) {
    return (
      <Box sx={{ 
        height, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        bgcolor: 'grey.100',
        borderRadius: 2,
      }}>
        <CircularProgress />
        <Typography variant="body1" sx={{ ml: 2 }}>
          Se încarcă harta...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative', height, borderRadius: 2, overflow: 'hidden' }}>
      {/* Map Container */}
      <div 
        ref={mapRef} 
        style={{ 
          width: '100%', 
          height: '100%',
          position: fullscreen ? 'fixed' : 'relative',
          top: fullscreen ? 0 : 'auto',
          left: fullscreen ? 0 : 'auto',
          zIndex: fullscreen ? 9999 : 'auto',
        }} 
      />

      {/* Map Controls */}
      {showControls && (
        <>
          {/* Zoom Controls */}
          <Box sx={{ 
            position: 'absolute', 
            top: 16, 
            right: 16, 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 1 
          }}>
            <Paper elevation={2}>
              <IconButton onClick={handleZoomIn} size="small">
                <ZoomIn />
              </IconButton>
            </Paper>
            <Paper elevation={2}>
              <IconButton onClick={handleZoomOut} size="small">
                <ZoomOut />
              </IconButton>
            </Paper>
            <Paper elevation={2}>
              <IconButton onClick={handleCenterOnLocations} size="small">
                <CenterFocusStrong />
              </IconButton>
            </Paper>
            <Paper elevation={2}>
              <IconButton onClick={handleGetUserLocation} size="small">
                <MyLocation />
              </IconButton>
            </Paper>
          </Box>

          {/* Map Type Controls */}
          <Box sx={{ 
            position: 'absolute', 
            top: 16, 
            left: 16, 
            display: 'flex', 
            gap: 1 
          }}>
            <Chip
              label="Hartă"
              onClick={() => handleMapTypeChange('roadmap')}
              color={currentView === 'roadmap' ? 'primary' : 'default'}
              variant={currentView === 'roadmap' ? 'filled' : 'outlined'}
            />
            <Chip
              label="Satelit"
              onClick={() => handleMapTypeChange('satellite')}
              color={currentView === 'satellite' ? 'primary' : 'default'}
              variant={currentView === 'satellite' ? 'filled' : 'outlined'}
            />
            <Chip
              label="Teren"
              onClick={() => handleMapTypeChange('terrain')}
              color={currentView === 'terrain' ? 'primary' : 'default'}
              variant={currentView === 'terrain' ? 'filled' : 'outlined'}
            />
          </Box>

          {/* Bottom Controls */}
          <Box sx={{ 
            position: 'absolute', 
            bottom: 16, 
            left: 16, 
            right: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
          }}>
            {/* Status Legend */}
            <Paper sx={{ p: 2, maxWidth: 300 }}>
              <Typography variant="subtitle2" gutterBottom>
                Legendă Status
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {statusOptions.map(option => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    size="small"
                    sx={{ 
                      bgcolor: option.color, 
                      color: 'white',
                      opacity: filterStatus.length === 0 || filterStatus.includes(option.value) ? 1 : 0.5,
                    }}
                    onClick={() => {
                      if (filterStatus.includes(option.value)) {
                        setFilterStatus(prev => prev.filter(s => s !== option.value));
                      } else {
                        setFilterStatus(prev => [...prev, option.value]);
                      }
                    }}
                  />
                ))}
              </Box>
            </Paper>

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Fab
                size="small"
                onClick={() => setSidebarOpen(true)}
                sx={{ bgcolor: 'primary.main', color: 'white' }}
              >
                <FilterList />
              </Fab>
              <Fab
                size="small"
                onClick={() => setFullscreen(!fullscreen)}
                sx={{ bgcolor: 'primary.main', color: 'white' }}
              >
                {fullscreen ? <FullscreenExit /> : <Fullscreen />}
              </Fab>
            </Box>
          </Box>
        </>
      )}

      {/* Sidebar */}
      <Drawer
        anchor="left"
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        PaperProps={{ sx: { width: 350 } }}
      >
        <AppBar position="static" color="primary">
          <Toolbar>
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              Filtre Hartă
            </Typography>
            <IconButton color="inherit" onClick={() => setSidebarOpen(false)}>
              <Close />
            </IconButton>
          </Toolbar>
        </AppBar>
        
        <Box sx={{ p: 2 }}>
          <FormControlLabel
            control={
              <Switch checked={showTraffic} onChange={handleTrafficToggle} />
            }
            label="Afișează traficul"
          />
          
          <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
            Filtrare după Status
          </Typography>
          
          {statusOptions.map(option => (
            <FormControlLabel
              key={option.value}
              control={
                <Switch
                  checked={filterStatus.length === 0 || filterStatus.includes(option.value)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setFilterStatus(prev => prev.includes(option.value) ? prev : [...prev, option.value]);
                    } else {
                      setFilterStatus(prev => prev.filter(s => s !== option.value));
                    }
                  }}
                  color="primary"
                />
              }
              label={option.label}
              sx={{ display: 'block' }}
            />
          ))}
          
          <Button
            fullWidth
            variant="outlined"
            onClick={() => setFilterStatus([])}
            sx={{ mt: 2 }}
          >
            Resetează Filtrele
          </Button>
        </Box>
      </Drawer>

      {/* Statistics */}
      <Paper sx={{ 
        position: 'absolute', 
        bottom: 16, 
        right: 90,
        p: 1,
        bgcolor: 'rgba(255, 255, 255, 0.9)',
      }}>
        <Typography variant="caption">
          {markers.size} locații afișate din {locations.length} total
        </Typography>
      </Paper>
    </Box>
  );
};

export default LocationMapView;
