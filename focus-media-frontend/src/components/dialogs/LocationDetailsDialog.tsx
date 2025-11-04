import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Chip,
  Divider,
  CircularProgress,
} from '@mui/material';
import {
  LocationOn,
  AspectRatio,
  Euro,
  Category,
  Info,
  Business,
  Visibility,
  Warning,
  Map,
  Directions,
  OpenInNew,
  CheckCircle,
  Lightbulb,
  CalendarToday,
  Person,
} from '@mui/icons-material';
import { LocationWithDetails, reservationsAPI } from '../../services/api';

// Using imported LocationWithDetails interface from api.ts

interface LocationDetailsDialogProps {
  open: boolean;
  onClose: () => void;
  location: LocationWithDetails | null;
}

// Google Maps component
const GoogleMapEmbed: React.FC<{ location: LocationWithDetails }> = ({ location }) => {
  const [mapError, setMapError] = React.useState(false);
  
  // Build coordinates for map - PRIORITY for manual GPS
  let coordinates = '';
  
  // 1. MAXIMUM PRIORITY: Manual GPS coordinates
  if (location.gps && location.gps.trim() !== '') {
    coordinates = location.gps.trim();
  } 
  // 2. Separate coordinates (latitude/longitude)
  else if ((location as any).latitude && (location as any).longitude) {
    coordinates = `${(location as any).latitude},${(location as any).longitude}`;
  } 
  // 3. LAST OPTION: Geocoding based on address
  else if (location.adresa) {
    coordinates = `${location.adresa}, ${location.oras || 'România'}`;
  }
  
  if (!coordinates) {
    return (
      <Box
        sx={{
          height: 300,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'grey.100',
          borderRadius: 2,
          border: '2px dashed',
          borderColor: 'grey.300',
        }}
      >
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
          <Map sx={{ fontSize: 48, color: 'grey.400', mb: 1, display: 'block', mx: 'auto' }} />
          Nu sunt disponibile coordonate GPS
        </Typography>
      </Box>
    );
  }

  if (mapError) {
    return (
      <Box
        sx={{
          height: 300,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'grey.100',
          borderRadius: 2,
        }}
      >
        <Typography variant="body2" color="error" sx={{ textAlign: 'center' }}>
          <Warning sx={{ fontSize: 48, color: 'error.main', mb: 1, display: 'block', mx: 'auto' }} />
          Eroare la încărcarea hărții
        </Typography>
      </Box>
    );
  }

  // Folosim Google Maps Embed simplu care nu necesită API key
  let mapSrc = '';
  if (coordinates.includes(',')) {
    const [lat, lng] = coordinates.split(',').map(coord => coord.trim());
    mapSrc = `https://maps.google.com/maps?q=${lat},${lng}&hl=ro&z=15&output=embed`;
  } else {
    mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(coordinates)}&hl=ro&z=15&output=embed`;
  }

  return (
    <Box sx={{ position: 'relative', height: 300, borderRadius: 2, overflow: 'hidden' }}>
      <iframe
        width="100%"
        height="100%"
        style={{ border: 0 }}
        src={mapSrc}
        allowFullScreen
        onError={() => setMapError(true)}
        title={`Harta pentru ${location.nume}`}
      />
      {coordinates && (
        <Button
          variant="contained"
          size="small"
          startIcon={<Directions />}
          onClick={() => {
            const gpsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordinates)}`;
            window.open(gpsUrl, '_blank');
          }}
          sx={{
            position: 'absolute',
            bottom: 16,
            right: 16,
            borderRadius: 3,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
            '&:hover': {
              background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
              boxShadow: '0 6px 20px rgba(102, 126, 234, 0.6)',
            },
          }}
        >
          Direcții
        </Button>
      )}
    </Box>
  );
};

const LocationDetailsDialog: React.FC<LocationDetailsDialogProps> = ({
  open,
  onClose,
  location
}) => {
  const [activeReservation, setActiveReservation] = useState<any>(null);
  const [loadingReservation, setLoadingReservation] = useState(false);

  // Preluare rezervare activă pentru locația închiriată sau rezervată
  useEffect(() => {
    if (!location || !open || (location.status !== 'inchiriat' && location.status !== 'rezervat')) {
      setActiveReservation(null);
      return;
    }

    const loadActiveReservation = async () => {
      try {
        setLoadingReservation(true);
        // Force refresh reservations to get latest data
        const reservations = await reservationsAPI.getAll();
        
        console.log('All reservations:', reservations);
        console.log('Looking for location ID:', location.id);
        
        // Găsește rezervarea activă pentru această locație
        // Căutăm rezervările aprobate pentru această locație care sunt active (data_end >= azi)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const locationReservations = reservations
          .filter((res: any) => {
            // API returnează 'locatie_id', nu 'loc_id'
            const locIdMatch = res.locatie_id === location.id || res.loc_id === location.id;
            const isApproved = res.approval_status === 'approved' || res.approval_status === 'pending' || res.approval_status === 'confirmed';
            const endDate = new Date(res.data_end);
            endDate.setHours(0, 0, 0, 0);
            const isActive = endDate >= today;
            
            console.log(`Reservation ${res.id}: locatie_id=${res.locatie_id}, loc_id=${res.loc_id}, approved=${isApproved}, active=${isActive}, end_date=${res.data_end}`);
            return locIdMatch && isApproved && isActive;
          })
          .sort((a: any, b: any) => new Date(b.data_start).getTime() - new Date(a.data_start).getTime());
        
        console.log('Filtered active reservations for this location:', locationReservations);
        
        // Ia prima (cea mai recentă) rezervare activă
        const active = locationReservations.length > 0 ? locationReservations[0] : null;
        
        console.log('Selected active reservation:', active);
        setActiveReservation(active);
      } catch (error) {
        console.error('Error loading active reservation:', error);
      } finally {
        setLoadingReservation(false);
      }
    };

    loadActiveReservation();
  }, [location, open]);

  if (!location) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'disponibil':
        return 'success';
      case 'inchiriat':
        return 'error';
      case 'rezervat':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'disponibil':
        return 'Disponibil';
      case 'inchiriat':
        return 'Închiriat';
      case 'rezervat':
        return 'Rezervat';
      default:
        return status || 'Unknown';
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 4,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          maxHeight: '90vh',
        },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <LocationOn sx={{ color: 'primary.main' }} />
          <Typography variant="h5" fontWeight="bold">
            {location.nume}
          </Typography>
          <Chip
            label={getStatusLabel(location.status)}
            color={getStatusColor(location.status) as any}
            size="small"
            sx={{ ml: 'auto' }}
          />
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' } }}>
          {/* Image Section */}
          {location.linkFoto && (
            <Box sx={{ flex: { xs: '1', md: '0 0 50%' } }}>
              <Box
                sx={{
                  position: 'relative',
                  width: '100%',
                  height: 300,
                  borderRadius: 3,
                  overflow: 'hidden',
                  backgroundColor: 'grey.100',
                }}
              >
                <img
                  src={`${process.env.NODE_ENV === 'production' 
                    ? 'https://excellencemediaproduction.ro/api' 
                    : 'http://localhost:8000'}/${location.linkFoto}`}
                  alt={location.nume}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                  }}
                />
              </Box>
            </Box>
          )}

          {/* Details Section */}
          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Basic Info */}
              <Box>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Info color="primary" />
                  Informații Generale
                </Typography>
                <Box sx={{ pl: 4 }}>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Adresa:</strong> {location.adresa}
                  </Typography>
                  {location.oras && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Oraș:</strong> {location.oras}
                    </Typography>
                  )}
                  {location.judet && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Județ:</strong> {location.judet}
                    </Typography>
                  )}
                  {location.gps && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>GPS:</strong> {location.gps}
                    </Typography>
                  )}
                  {location.cod && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Cod:</strong> {location.cod}
                    </Typography>
                  )}
                </Box>
              </Box>

              <Divider />

              {/* Technical Info */}
              <Box>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AspectRatio color="primary" />
                  Specificații Tehnice
                </Typography>
                <Box sx={{ pl: 4 }}>
                  {location.dimensiune && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Dimensiune:</strong> {location.dimensiune}
                    </Typography>
                  )}
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Suprafață:</strong> {location.capacitate || location.suprafata || 'N/A'} m²
                  </Typography>
                  {location.tip && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Tip:</strong> {location.tip}
                    </Typography>
                  )}
                  {location.material && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Material:</strong> {location.material}
                    </Typography>
                  )}
                  {location.iluminare !== undefined && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Iluminare:</strong> {location.iluminare ? 'Da' : 'Nu'}
                    </Typography>
                  )}
                  {location.fata && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Față:</strong> {location.fata}
                    </Typography>
                  )}
                  {location.esteMobila !== undefined && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Mobilă:</strong> {location.esteMobila ? 'Da' : 'Nu'}
                    </Typography>
                  )}
                </Box>
              </Box>

              <Divider />

              {/* Pricing Info */}
              <Box>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Euro color="primary" />
                  Informații Preț
                </Typography>
                <Box sx={{ pl: 4 }}>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Preț principal:</strong> {location.pret ? `${location.pret} EUR` : 'Preț la cerere'}
                  </Typography>
                  {location.pretRatecard && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Preț Ratecard:</strong> {location.pretRatecard} EUR
                    </Typography>
                  )}
                  {location.pretVanzare && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Preț Vânzare:</strong> {location.pretVanzare} EUR
                    </Typography>
                  )}
                  {location.pretFlotant && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Preț Flotant:</strong> {location.pretFlotant} EUR
                    </Typography>
                  )}
                  {location.costuriDecorare && (
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Costuri Decorare:</strong> {location.costuriDecorare} EUR
                    </Typography>
                  )}
                </Box>
              </Box>

              {/* GPS and Location Map */}
              <Divider />
              <Box>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Map color="primary" />
                  Hartă și Coordonate GPS
                </Typography>
                <Box sx={{ pl: 4 }}>
                  {location.gps && (
                    <Typography variant="body1" sx={{ mb: 2 }}>
                      <strong>Coordonate GPS:</strong> {location.gps}
                    </Typography>
                  )}
                  <GoogleMapEmbed location={location} />
                </Box>
              </Box>

              {/* Business Info */}
              {(location.client || location.grup || location.status === 'inchiriat') && (
                <>
                  <Divider />
                  <Box>
                    <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Business color="primary" />
                      Informații Business
                    </Typography>
                    <Box sx={{ pl: 4 }}>
                      {location.client && (
                        <Typography variant="body1" sx={{ mb: 1 }}>
                          <strong>Client:</strong> {location.client}
                        </Typography>
                      )}
                      {location.grup && (
                        <Typography variant="body1" sx={{ mb: 1 }}>
                          <strong>Grup:</strong> {location.grup}
                        </Typography>
                      )}
                      
                      {/* Informații despre închiriere */}
                      {location.status === 'inchiriat' && (
                        <>
                          <Divider sx={{ my: 2 }} />
                          <Typography variant="subtitle2" color="primary" sx={{ mb: 1.5, fontWeight: 600 }}>
                            📋 Detalii Închiriere
                          </Typography>
                          
                          {loadingReservation ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <CircularProgress size={16} />
                              <Typography variant="body2">Se încarcă detaliile...</Typography>
                            </Box>
                          ) : activeReservation ? (
                            <>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                <Person sx={{ fontSize: 18, color: 'primary.main' }} />
                                <Typography variant="body1">
                                  <strong>Client Activ:</strong> {activeReservation.client_name || activeReservation.client || 'N/A'}
                                </Typography>
                              </Box>
                              
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                <CalendarToday sx={{ fontSize: 18, color: 'primary.main' }} />
                                <Typography variant="body1">
                                  <strong>Perioadă:</strong> {new Date(activeReservation.data_start).toLocaleDateString('ro-RO')} - {new Date(activeReservation.data_end).toLocaleDateString('ro-RO')}
                                  {(() => {
                                    const start = new Date(activeReservation.data_start);
                                    const end = new Date(activeReservation.data_end);
                                    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                                    return (
                                      <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                                        ({days} {days === 1 ? 'zi' : 'zile'})
                                      </Typography>
                                    );
                                  })()}
                                </Typography>
                              </Box>
                              
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                <Euro sx={{ fontSize: 18, color: 'success.main' }} />
                                <Typography variant="body1">
                                  <strong>Sumă:</strong> {(activeReservation.suma || 0).toLocaleString()} EUR
                                </Typography>
                              </Box>
                              
                              {activeReservation.firma_nume && (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                  <Business sx={{ fontSize: 18, color: 'info.main' }} />
                                  <Typography variant="body1">
                                    <strong>Firmă:</strong> {activeReservation.firma_nume}
                                  </Typography>
                                </Box>
                              )}
                              
                              {activeReservation.campaign && (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                  <Info sx={{ fontSize: 18, color: 'info.main' }} />
                                  <Typography variant="body1">
                                    <strong>Campanie:</strong> {activeReservation.campaign}
                                  </Typography>
                                </Box>
                              )}
                            </>
                          ) : (
                            <Typography variant="body2" color="text.secondary">
                              Nu s-au găsit detalii despre închiriere
                            </Typography>
                          )}
                        </>
                      )}
                    </Box>
                  </Box>
                </>
              )}

              {/* Description */}
              {location.descriere && (
                <>
                  <Divider />
                  <Box>
                    <Typography variant="h6" gutterBottom>
                      Descriere
                    </Typography>
                    <Typography variant="body1" sx={{ pl: 2, fontStyle: 'italic' }}>
                      {location.descriere}
                    </Typography>
                  </Box>
                </>
              )}
            </Box>
          </Box>
        </Box>
      </DialogContent>
      
      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose} variant="outlined">
          Închide
        </Button>
        <Button
          variant="contained"
          startIcon={<Visibility />}
          onClick={() => {
            // Open location in map or external viewer if GPS coordinates available
            if (location.gps) {
              window.open(`https://maps.google.com/?q=${location.gps}`, '_blank');
            }
          }}
          disabled={!location.gps}
          sx={{
            background: 'linear-gradient(45deg, #667eea, #764ba2)',
          }}
        >
          Vezi pe Hartă
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default LocationDetailsDialog;
