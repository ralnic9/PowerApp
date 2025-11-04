import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  CircularProgress,
  Alert,
  Paper,
  IconButton,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  LocationOn,
  AspectRatio,
  Business,
  Visibility,
  Schedule,
  Category,
  Euro,
  Image,
  Map,
  Close,
  Share,
  Download,
  Info,
  CheckCircle,
  Lightbulb,
  Directions,
  Public,
  AccessTime,
  OpenInNew,
} from '@mui/icons-material';

interface LocationData {
  id: number;
  nume: string;
  adresa: string;
  oras?: string;
  judet?: string;
  dimensiune?: string;
  grup?: string;
  fata?: 'A' | 'B';
  esteMobila?: boolean;
  iluminare?: boolean;
  status: 'disponibil' | 'inchiriat' | 'rezervat';
  disponibilDin?: string;
  disponibilPanaLa?: string;
  gps?: string;
  cod?: string;
  linkFoto?: string;
  schitaProductie?: string;
  descriere?: string;
  pretRatecard?: number;
  pretVanzare?: number;
  pretFlotant?: number;
  costuriDecorare?: number;
  suprafata?: number;
  material?: string;
  tipSuport?: string;
  city?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

interface PresentationData {
  type: 'disponibil' | 'oferte';
  locations: LocationData[];
  generatedAt: string;
  validUntil: string;
}

interface LocationPresentationProps {
  token: string;
}

const LocationPresentation: React.FC<LocationPresentationProps> = ({ token }) => {
  const [presentationData, setPresentationData] = useState<PresentationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');

  // Componentă pentru Google Maps
  const GoogleMapEmbed: React.FC<{ location: LocationData }> = ({ location }) => {
    const [mapError, setMapError] = useState(false);
    
    // Construiește coordonatele pentru hartă - PRIORITATE pentru GPS manual
    let coordinates = '';
    
    // 1. PRIORITATE MAXIMĂ: Coordonate GPS introduse manual
    if (location.gps && location.gps.trim() !== '') {
      coordinates = location.gps.trim();
      console.log('Folosind coordonate GPS manuale:', coordinates);
    } 
    // 2. Coordonate separate (latitude/longitude)
    else if (location.latitude && location.longitude) {
      coordinates = `${location.latitude},${location.longitude}`;
      console.log('Folosind coordonate lat/lng:', coordinates);
    } 
    // 3. ULTIMA OPȚIUNE: Geocoding pe baza adresei
    else if (location.adresa) {
      coordinates = `${location.adresa}, ${location.oras || location.city || 'România'}`;
      console.log('Folosind geocoding pentru adresa:', coordinates);
    }
    
    if (!coordinates) {
      return (
        <Box sx={{ 
          height: 300, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          bgcolor: 'grey.100',
          borderRadius: 2,
          flexDirection: 'column',
          gap: 1
        }}>
          <Map sx={{ fontSize: 48, color: 'grey.400' }} />
          <Typography color="text.secondary" variant="body2">
            Coordonate GPS indisponibile
          </Typography>
        </Box>
      );
    }

    if (mapError) {
      return (
        <Box sx={{ 
          height: 300, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          bgcolor: 'grey.100',
          borderRadius: 2,
          flexDirection: 'column',
          gap: 2,
          p: 2
        }}>
          <Map sx={{ fontSize: 48, color: 'grey.400' }} />
          <Typography color="text.secondary" variant="body2" textAlign="center">
            Harta nu poate fi încărcată
          </Typography>
          <Button
            variant="outlined"
            size="small"
            startIcon={<OpenInNew />}
            onClick={() => {
              const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordinates)}`;
              window.open(mapsUrl, '_blank');
            }}
          >
            Deschide în Google Maps
          </Button>
        </Box>
      );
    }

    // URL pentru embed Google Maps - folosim coordonatele GPS direct
    let embedUrl = '';
    
    // Verifică dacă coordonatele sunt în format lat,lng
    if (coordinates.includes(',')) {
      const [lat, lng] = coordinates.split(',').map(coord => coord.trim());
      // Folosim Google Maps Embed cu coordonatele direct - format simplu care funcționează
      embedUrl = `https://maps.google.com/maps?q=${lat},${lng}&hl=ro&z=15&output=embed`;
    } else {
      // Fallback pentru adrese - folosim Google Maps Embed cu adresa
      embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(coordinates)}&hl=ro&z=15&output=embed`;
    }
    
    return (
      <Box sx={{ height: 300, borderRadius: 2, overflow: 'hidden', position: 'relative' }}>
        <iframe
          src={embedUrl}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title={`Harta pentru ${location.nume}`}
          onError={() => setMapError(true)}
          onLoad={(e) => {
            // Verifică dacă iframe-ul s-a încărcat cu succes
            const iframe = e.target as HTMLIFrameElement;
            try {
              // Testează dacă iframe-ul este accesibil
              if (iframe.contentWindow) {
                setMapError(false);
              }
            } catch (error) {
              console.log('Map iframe loaded successfully');
            }
          }}
        />
        
        {/* Fallback button overlay */}
        <Button
          variant="contained"
          size="small"
          startIcon={<OpenInNew />}
          onClick={() => {
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordinates)}`;
            window.open(mapsUrl, '_blank');
          }}
          sx={{
            position: 'absolute',
            bottom: 8,
            right: 8,
            bgcolor: 'rgba(255, 255, 255, 0.9)',
            color: 'primary.main',
            fontSize: '0.75rem',
            py: 0.5,
            px: 1,
            '&:hover': {
              bgcolor: 'white',
            },
          }}
        >
          Vezi în Maps
        </Button>
      </Box>
    );
  };

  useEffect(() => {
    try {
      // Decodifică token-ul care a fost encodat cu encodeURIComponent
      const decodedToken = decodeURIComponent(token);
      const decodedData = JSON.parse(decodedToken);
      
      // Verifică dacă link-ul nu a expirat
      if (new Date(decodedData.validUntil) < new Date()) {
        setError('Link-ul de prezentare a expirat. Vă rugăm să solicitați un link nou.');
        setLoading(false);
        return;
      }
      
      setPresentationData(decodedData);
      setLoading(false);
    } catch (err) {
      setError('Link-ul de prezentare este invalid.');
      setLoading(false);
    }
  }, [token]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'disponibil':
        return 'success';
      case 'inchiriat':
        return 'info';
      case 'rezervat':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'disponibil':
        return 'Disponibil';
      case 'inchiriat':
        return 'Închiriat';
      case 'rezervat':
        return 'Rezervat';
      default:
        return status;
    }
  };

  const handleLocationClick = (location: LocationData) => {
    setSelectedLocation(location);
    setDetailDialogOpen(true);
  };

  const handleImageClick = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    setImageDialogOpen(true);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Focus Media - Prezentare Locații',
        text: 'Vezi prezentarea locațiilor publicitare Focus Media',
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link-ul a fost copiat în clipboard!');
    }
  };

  const handleDownload = () => {
    if (!presentationData?.locations || presentationData.locations.length === 0) {
      alert('Nu există locații de descărcat!');
      return;
    }

    // Generează un fișier CSV îmbunătățit cu informațiile complete
    const data = presentationData.locations.map(location => ({
      'Cod Locație': location.cod || location.id.toString(),
      'Nume Locație': location.nume,
      'Adresă Completă': location.adresa,
      'Oraș': location.oras || location.city || '',
      'Județ': location.judet || '',
      'Dimensiuni': location.dimensiune || '',
      'Suprafață (mp)': location.suprafata || '',
      'Tip Suport': location.tipSuport || location.grup || '',
      'Material': location.material || 'Blockout',
      'Iluminare': location.iluminare ? 'Da' : 'Nu',
      'Mobilă': location.esteMobila ? 'Da' : 'Nu',
      'Față': location.fata || '',
      'Preț Ratecard (EUR)': location.pretRatecard || '',
      'Preț Vânzare (EUR)': location.pretVanzare || '',
      'Preț Flotant (EUR)': location.pretFlotant || '',
      'Status': getStatusText(location.status),
      'Disponibil din': location.disponibilDin || '',
      'Disponibil până la': location.disponibilPanaLa || '',
      'GPS': location.gps || '',
      'Observații': location.descriere || ''
    }));

    const csvContent = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Focus_Media_Prezentare_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <CircularProgress size={60} sx={{ color: 'white' }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          p: 4,
        }}
      >
        <Alert severity="error" sx={{ maxWidth: 600, borderRadius: 3 }}>
          {error}
        </Alert>
      </Box>
    );
  }

  if (!presentationData) {
    return null;
  }

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.9) 0%, rgba(118, 75, 162, 0.9) 100%)',
          backdropFilter: 'blur(20px)',
          color: 'white',
          p: 4,
          mb: 4,
          borderRadius: 0,
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.05"%3E%3Ccircle cx="30" cy="30" r="2"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
            opacity: 0.3,
          },
        }}
      >
        <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 1200, mx: 'auto' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <Box
                sx={{
                  p: 2,
                  borderRadius: 3,
                  background: 'rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                }}
              >
                <LocationOn sx={{ fontSize: 48, color: 'white' }} />
              </Box>
              <Box>
                <Typography variant="h3" fontWeight="bold" sx={{ mb: 1 }}>
                  Focus Media
                </Typography>
                <Typography variant="h5" sx={{ opacity: 0.9, fontWeight: 400 }}>
                  Prezentare Locații Publicitare
                </Typography>
              </Box>
            </Box>
            
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="outlined"
                startIcon={<Share />}
                onClick={handleShare}
                sx={{
                  color: 'white',
                  borderColor: 'rgba(255, 255, 255, 0.5)',
                  background: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)',
                  borderRadius: 3,
                  px: 3,
                  py: 1.5,
                  fontWeight: 600,
                  '&:hover': {
                    background: 'rgba(255, 255, 255, 0.2)',
                    borderColor: 'white',
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                Partajează
              </Button>
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={handleDownload}
                sx={{
                  color: 'white',
                  borderColor: 'rgba(255, 255, 255, 0.5)',
                  background: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)',
                  borderRadius: 3,
                  px: 3,
                  py: 1.5,
                  fontWeight: 600,
                  '&:hover': {
                    background: 'rgba(255, 255, 255, 0.2)',
                    borderColor: 'white',
                    transform: 'translateY(-2px)',
                  },
                }}
              >
                Descarcă CSV
              </Button>
            </Box>
          </Box>
          
          {/* Statistici */}
          <Box sx={{ 
            display: 'flex', 
            gap: 4, 
            mt: 3,
            p: 3,
            borderRadius: 3,
            background: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
          }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold" color="white">
                {presentationData.locations.length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Locații {presentationData.type === 'disponibil' ? 'Disponibile' : 'în Ofertă'}
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold" color="white">
                {presentationData.locations.filter(l => l.status === 'disponibil').length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Disponibile Acum
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold" color="white">
                {presentationData.locations.filter(l => l.iluminare).length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Cu Iluminare
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold" color="white">
                {presentationData.locations.filter(l => l.esteMobila).length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Mobile
              </Typography>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Conținut principal */}
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
          gap: 3 
        }}>
          {presentationData.locations.map((location) => (
            <Box key={location.id}>
              <Card
                sx={{
                  borderRadius: 4,
                  overflow: 'hidden',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  cursor: 'pointer',
                  background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.9) 100%)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.08)',
                  position: 'relative',
                  '&:hover': {
                    transform: 'translate3d(0, -8px, 0) scale(1.02)',
                    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.2), 0 8px 24px rgba(0, 0, 0, 0.15)',
                    '& .location-image': {
                      transform: 'scale(1.05)',
                    },
                    '& .location-overlay': {
                      opacity: 1,
                    },
                  },
                }}
                onClick={() => handleLocationClick(location)}
              >
                {/* Status Badge */}
                <Chip
                  label={getStatusText(location.status)}
                  color={getStatusColor(location.status) as any}
                  size="small"
                  sx={{
                    position: 'absolute',
                    top: 16,
                    right: 16,
                    zIndex: 2,
                    fontWeight: 700,
                  }}
                />

                {/* Imaginea locației */}
                {location.linkFoto ? (
                  <Box
                    sx={{
                      height: 250,
                      position: 'relative',
                      overflow: 'hidden',
                      cursor: 'pointer',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      const fullImageUrl = location.linkFoto!.startsWith('http') 
                        ? location.linkFoto!
                        : `${process.env.NODE_ENV === 'production' 
                            ? 'https://excellencemediaproduction.ro/api' 
                            : 'http://localhost:8000'}/${location.linkFoto}`;
                      handleImageClick(fullImageUrl);
                    }}
                  >
                    <Box
                      className="location-image"
                      sx={{
                        height: '100%',
                        backgroundImage: `url(${location.linkFoto.startsWith('http') 
                          ? location.linkFoto
                          : `${process.env.NODE_ENV === 'production' 
                              ? 'https://excellencemediaproduction.ro/api' 
                              : 'http://localhost:8000'}/${location.linkFoto}`})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        transition: 'transform 0.3s ease',
                      }}
                    />
                    
                    {/* Overlay cu gradient și buton */}
                    <Box
                      className="location-overlay"
                      sx={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.4) 70%, rgba(0,0,0,0.7) 100%)',
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'space-between',
                        p: 2,
                        opacity: 0.8,
                        transition: 'opacity 0.3s ease',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Image sx={{ color: 'white', fontSize: 20 }} />
                        <Typography variant="body2" sx={{ color: 'white', fontWeight: 600 }}>
                          Vezi imaginea
                        </Typography>
                      </Box>
                      
                      <IconButton
                        sx={{
                          color: 'white',
                          background: 'rgba(255,255,255,0.2)',
                          backdropFilter: 'blur(10px)',
                          border: '1px solid rgba(255,255,255,0.3)',
                          '&:hover': {
                            background: 'rgba(255,255,255,0.3)',
                            transform: 'scale(1.1)',
                          },
                        }}
                      >
                        <Visibility />
                      </IconButton>
                    </Box>
                  </Box>
                ) : (
                  <Box
                    sx={{
                      height: 250,
                      background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    <Image sx={{ fontSize: 48, color: 'rgba(0,0,0,0.3)' }} />
                    <Typography variant="body2" color="text.secondary">
                      Fără imagine disponibilă
                    </Typography>
                  </Box>
                )}

                <CardContent sx={{ p: 3 }}>
                  {/* Header cu numele și status */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography variant="h6" fontWeight="bold" sx={{ flex: 1 }}>
                      {location.nume}
                    </Typography>
                    {location.cod && (
                      <Chip
                        label={location.cod}
                        size="small"
                        variant="outlined"
                        sx={{ ml: 1, fontSize: '0.75rem' }}
                      />
                    )}
                  </Box>
                  
                  {/* Adresa cu iconiță */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <LocationOn sx={{ color: 'text.secondary', fontSize: 18 }} />
                    <Typography variant="body2" color="text.secondary">
                      {location.adresa || 'Fără adresă'}
                      {location.oras && `, ${location.oras}`}
                      {location.judet && `, ${location.judet}`}
                    </Typography>
                  </Box>

                  {/* Informații tehnice */}
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                    {location.dimensiune && (
                      <Chip
                        icon={<AspectRatio />}
                        label={location.dimensiune}
                        size="small"
                        variant="outlined"
                        sx={{ 
                          background: 'rgba(102, 126, 234, 0.1)',
                          borderColor: 'rgba(102, 126, 234, 0.3)',
                          color: 'primary.main',
                          fontWeight: 600
                        }}
                      />
                    )}
                    {location.suprafata && (
                      <Chip
                        icon={<Category />}
                        label={`${location.suprafata} mp`}
                        size="small"
                        variant="outlined"
                        sx={{ 
                          background: 'rgba(33, 150, 243, 0.1)',
                          borderColor: 'rgba(33, 150, 243, 0.3)',
                          color: 'info.main',
                          fontWeight: 600
                        }}
                      />
                    )}
                    {(location.tipSuport || location.grup) && (
                      <Chip
                        icon={<Business />}
                        label={location.tipSuport || location.grup}
                        size="small"
                        variant="outlined"
                        sx={{ 
                          background: 'rgba(118, 75, 162, 0.1)',
                          borderColor: 'rgba(118, 75, 162, 0.3)',
                          color: 'secondary.main',
                          fontWeight: 600
                        }}
                      />
                    )}
                    {location.material && (
                      <Chip
                        icon={<Category />}
                        label={location.material}
                        size="small"
                        variant="outlined"
                        sx={{ 
                          background: 'rgba(156, 39, 176, 0.1)',
                          borderColor: 'rgba(156, 39, 176, 0.3)',
                          color: 'purple',
                          fontWeight: 600
                        }}
                      />
                    )}
                  </Box>

                  {/* Caracteristici speciale */}
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                    {location.esteMobila && (
                      <Chip
                        icon={<Directions />}
                        label="Mobilă"
                        size="small"
                        variant="outlined"
                        color="info"
                        sx={{ fontWeight: 600 }}
                      />
                    )}
                    {location.iluminare && (
                      <Chip
                        icon={<Lightbulb />}
                        label="Iluminată"
                        size="small"
                        variant="outlined"
                        color="warning"
                        sx={{ fontWeight: 600 }}
                      />
                    )}
                    {location.fata && (
                      <Chip
                        icon={<Public />}
                        label={`Față ${location.fata}`}
                        size="small"
                        variant="outlined"
                        sx={{ 
                          background: 'rgba(76, 175, 80, 0.1)',
                          borderColor: 'rgba(76, 175, 80, 0.3)',
                          color: 'success.main',
                          fontWeight: 600
                        }}
                      />
                    )}
                  </Box>

                  {/* Secțiunea de prețuri */}
                  {(location.pretRatecard || location.pretVanzare || location.pretFlotant) && (
                    <Box sx={{ 
                      p: 2, 
                      borderRadius: 2, 
                      background: 'linear-gradient(135deg, rgba(255, 193, 7, 0.1) 0%, rgba(255, 193, 7, 0.05) 100%)',
                      border: '1px solid rgba(255, 193, 7, 0.3)',
                      mb: 2
                    }}>
                      <Typography variant="body2" fontWeight="600" color="warning.main" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Euro sx={{ fontSize: 16 }} />
                        Informații Preț
                      </Typography>
                      
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        {location.pretRatecard && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="caption" color="text.secondary">
                              Preț Ratecard:
                            </Typography>
                            <Typography variant="body2" fontWeight="600" color="warning.main">
                              {location.pretRatecard} EUR
                            </Typography>
                          </Box>
                        )}
                        {location.pretVanzare && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="caption" color="text.secondary">
                              Preț Vânzare:
                            </Typography>
                            <Typography variant="body2" fontWeight="600" color="success.main">
                              {location.pretVanzare} EUR
                            </Typography>
                          </Box>
                        )}
                        {location.pretFlotant && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="caption" color="text.secondary">
                              Preț Flotant:
                            </Typography>
                            <Typography variant="body2" fontWeight="600" color="info.main">
                              {location.pretFlotant} EUR
                            </Typography>
                          </Box>
                        )}
                        {location.costuriDecorare && location.costuriDecorare > 0 && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="caption" color="text.secondary">
                              Costuri Asociate:
                            </Typography>
                            <Typography variant="body2" fontWeight="600" color="warning.main">
                              {location.costuriDecorare} EUR
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </Box>
                  )}

                  {/* Status și disponibilitate */}
                  <Box sx={{ 
                    p: 2, 
                    borderRadius: 2, 
                    background: location.status === 'disponibil' 
                      ? 'linear-gradient(135deg, rgba(76, 175, 80, 0.1) 0%, rgba(76, 175, 80, 0.05) 100%)'
                      : 'linear-gradient(135deg, rgba(255, 152, 0, 0.1) 0%, rgba(255, 152, 0, 0.05) 100%)',
                    border: `1px solid ${location.status === 'disponibil' ? 'rgba(76, 175, 80, 0.3)' : 'rgba(255, 152, 0, 0.3)'}`,
                    mb: 3
                  }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      {location.status === 'disponibil' ? (
                        <CheckCircle color="success" />
                      ) : (
                        <Schedule color="warning" />
                      )}
                      <Typography variant="body2" fontWeight="600" color={location.status === 'disponibil' ? 'success.main' : 'warning.main'}>
                        {getStatusText(location.status)}
                      </Typography>
                    </Box>
                    
                    {location.disponibilDin && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AccessTime sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="caption" color="text.secondary">
                          Disponibil din: {new Date(location.disponibilDin).toLocaleDateString('ro-RO')}
                        </Typography>
                      </Box>
                    )}
                  </Box>

                  {/* Buton pentru detalii */}
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<Info />}
                    sx={{
                      borderRadius: 3,
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
                      textTransform: 'none',
                      fontWeight: 600,
                      py: 1.5,
                      '&:hover': {
                        background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                        boxShadow: '0 6px 20px rgba(102, 126, 234, 0.6)',
                        transform: 'translateY(-2px)',
                      },
                    }}
                  >
                    Vezi Detalii Complete
                  </Button>
                </CardContent>
              </Card>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Dialog pentru detalii locație */}
      <Dialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 4 }
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5" fontWeight="bold">
            {selectedLocation?.nume}
          </Typography>
          <IconButton onClick={() => setDetailDialogOpen(false)}>
            <Close />
          </IconButton>
        </DialogTitle>
        
        <DialogContent>
          {selectedLocation && (
            <Box>
              {/* Imaginea principală și harta */}
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3, mb: 3 }}>
                {/* Imaginea locației */}
                {selectedLocation.linkFoto && (
                  <Box
                    sx={{
                      height: 300,
                      backgroundImage: `url(${selectedLocation.linkFoto.startsWith('http') 
                        ? selectedLocation.linkFoto
                        : `${process.env.NODE_ENV === 'production' 
                            ? 'https://excellencemediaproduction.ro/api' 
                            : 'http://localhost:8000'}/${selectedLocation.linkFoto}`})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      borderRadius: 3,
                      cursor: 'pointer',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        '& .image-overlay': {
                          opacity: 1,
                        },
                      },
                    }}
                    onClick={() => {
                      const fullImageUrl = selectedLocation.linkFoto!.startsWith('http') 
                        ? selectedLocation.linkFoto!
                        : `${process.env.NODE_ENV === 'production' 
                            ? 'https://excellencemediaproduction.ro/api' 
                            : 'http://localhost:8000'}/${selectedLocation.linkFoto}`;
                      handleImageClick(fullImageUrl);
                    }}
                  >
                    <Box
                      className="image-overlay"
                      sx={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0,0,0,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: 0,
                        transition: 'opacity 0.3s ease',
                      }}
                    >
                      <IconButton
                        sx={{
                          color: 'white',
                          background: 'rgba(255,255,255,0.2)',
                          backdropFilter: 'blur(10px)',
                          '&:hover': {
                            background: 'rgba(255,255,255,0.3)',
                          },
                        }}
                      >
                        <Visibility />
                      </IconButton>
                    </Box>
                  </Box>
                )}

                {/* Harta Google Maps */}
                <Box sx={{ position: 'relative' }}>
                  <GoogleMapEmbed location={selectedLocation} />
                  {selectedLocation.gps && (
                    <Button
                      variant="contained"
                      size="small"
                      startIcon={<Directions />}
                      onClick={() => {
                        const gpsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedLocation.gps!)}`;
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
              </Box>

              <Box sx={{ 
                display: 'grid', 
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                gap: 3 
              }}>
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Informații Generale
                  </Typography>
                  
                  <List>
                    <ListItem>
                      <ListItemIcon>
                        <LocationOn color="primary" />
                      </ListItemIcon>
                      <ListItemText
                        primary="Adresa"
                        secondary={selectedLocation.adresa}
                      />
                    </ListItem>
                    
                    {selectedLocation.oras && (
                      <ListItem>
                        <ListItemIcon>
                          <Business color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Oraș"
                          secondary={selectedLocation.oras}
                        />
                      </ListItem>
                    )}
                    
                    {selectedLocation.judet && (
                      <ListItem>
                        <ListItemIcon>
                          <Business color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Județ"
                          secondary={selectedLocation.judet}
                        />
                      </ListItem>
                    )}
                    
                    {selectedLocation.dimensiune && (
                      <ListItem>
                        <ListItemIcon>
                          <AspectRatio color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Dimensiuni"
                          secondary={selectedLocation.dimensiune}
                        />
                      </ListItem>
                    )}
                    
                    {(selectedLocation.tipSuport || selectedLocation.grup) && (
                      <ListItem>
                        <ListItemIcon>
                          <Category color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Tip Suport"
                          secondary={selectedLocation.tipSuport || selectedLocation.grup}
                        />
                      </ListItem>
                    )}

                    {selectedLocation.suprafata && (
                      <ListItem>
                        <ListItemIcon>
                          <AspectRatio color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Suprafață"
                          secondary={`${selectedLocation.suprafata} mp`}
                        />
                      </ListItem>
                    )}

                    {selectedLocation.material && (
                      <ListItem>
                        <ListItemIcon>
                          <Category color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Material"
                          secondary={selectedLocation.material}
                        />
                      </ListItem>
                    )}

                    {selectedLocation.gps && (
                      <ListItem>
                        <ListItemIcon>
                          <LocationOn color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Coordonate GPS"
                          secondary={
                            <Box>
                              <Typography variant="body2" component="span">
                                {selectedLocation.gps}
                              </Typography>
                              <br />
                              <Typography variant="caption" color="primary" sx={{ fontStyle: 'italic' }}>
                                ✓ Coordonate manuale verificate
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItem>
                    )}
                  </List>
                </Box>
                
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Caracteristici
                  </Typography>
                  
                  <List>
                    <ListItem>
                      <ListItemIcon>
                        <CheckCircle color={selectedLocation.esteMobila ? "success" : "error"} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Mobilă"
                        secondary={selectedLocation.esteMobila ? "Da" : "Nu"}
                      />
                    </ListItem>
                    
                    <ListItem>
                      <ListItemIcon>
                        <Lightbulb color={selectedLocation.iluminare ? "warning" : "disabled"} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Iluminare"
                        secondary={selectedLocation.iluminare ? "Da" : "Nu"}
                      />
                    </ListItem>
                    
                    {selectedLocation.fata && (
                      <ListItem>
                        <ListItemIcon>
                          <AspectRatio color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Față"
                          secondary={selectedLocation.fata}
                        />
                      </ListItem>
                    )}
                    
                    {selectedLocation.cod && (
                      <ListItem>
                        <ListItemIcon>
                          <Info color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Cod"
                          secondary={selectedLocation.cod}
                        />
                      </ListItem>
                    )}
                  </List>
                </Box>
              </Box>

              {/* Secțiunea de prețuri */}
              {(selectedLocation.pretRatecard || selectedLocation.pretVanzare || selectedLocation.pretFlotant) && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Euro color="warning" />
                    Informații Preț
                  </Typography>
                  
                  <Box sx={{ 
                    display: 'grid', 
                    gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
                    gap: 2 
                  }}>
                    {selectedLocation.pretRatecard && (
                      <Box sx={{ 
                        p: 2, 
                        borderRadius: 2, 
                        background: 'linear-gradient(135deg, rgba(255, 193, 7, 0.1) 0%, rgba(255, 193, 7, 0.05) 100%)',
                        border: '1px solid rgba(255, 193, 7, 0.3)',
                        textAlign: 'center'
                      }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Preț Ratecard
                        </Typography>
                        <Typography variant="h5" fontWeight="bold" color="warning.main">
                          {selectedLocation.pretRatecard} EUR
                        </Typography>
                      </Box>
                    )}
                    
                    {selectedLocation.pretVanzare && (
                      <Box sx={{ 
                        p: 2, 
                        borderRadius: 2, 
                        background: 'linear-gradient(135deg, rgba(76, 175, 80, 0.1) 0%, rgba(76, 175, 80, 0.05) 100%)',
                        border: '1px solid rgba(76, 175, 80, 0.3)',
                        textAlign: 'center'
                      }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Preț Vânzare
                        </Typography>
                        <Typography variant="h5" fontWeight="bold" color="success.main">
                          {selectedLocation.pretVanzare} EUR
                        </Typography>
                      </Box>
                    )}
                    
                    {selectedLocation.pretFlotant && (
                      <Box sx={{ 
                        p: 2, 
                        borderRadius: 2, 
                        background: 'linear-gradient(135deg, rgba(33, 150, 243, 0.1) 0%, rgba(33, 150, 243, 0.05) 100%)',
                        border: '1px solid rgba(33, 150, 243, 0.3)',
                        textAlign: 'center'
                      }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Preț Flotant
                        </Typography>
                        <Typography variant="h5" fontWeight="bold" color="info.main">
                          {selectedLocation.pretFlotant} EUR
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Box>
              )}

              {/* Disponibilitate */}
              <Box sx={{ mt: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Disponibilitate
                </Typography>
                
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <Chip
                    label={getStatusText(selectedLocation.status)}
                    color={getStatusColor(selectedLocation.status) as any}
                    size="medium"
                  />
                  
                  {selectedLocation.disponibilDin && (
                    <Typography variant="body2" color="text.secondary">
                      Disponibil din: {new Date(selectedLocation.disponibilDin).toLocaleDateString('ro-RO')}
                    </Typography>
                  )}
                  
                  {selectedLocation.disponibilPanaLa && (
                    <Typography variant="body2" color="text.secondary">
                      Până la: {new Date(selectedLocation.disponibilPanaLa).toLocaleDateString('ro-RO')}
                    </Typography>
                  )}
                </Box>
              </Box>

              {/* Observații */}
              {selectedLocation.descriere && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Observații
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedLocation.descriere}
                  </Typography>
                </Box>
              )}

              {/* Schița de producție */}
              {selectedLocation.schitaProductie && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Schiță Producție
                  </Typography>
                  <Box
                    sx={{
                      height: 200,
                      backgroundImage: `url(${selectedLocation.schitaProductie})`,
                      backgroundSize: 'contain',
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'center',
                      borderRadius: 3,
                      border: '1px solid rgba(0,0,0,0.1)',
                      cursor: 'pointer',
                    }}
                    onClick={() => handleImageClick(selectedLocation.schitaProductie!)}
                  />
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        
        <DialogActions sx={{ p: 3 }}>
          <Button
            onClick={() => setDetailDialogOpen(false)}
            variant="outlined"
            sx={{ borderRadius: 3 }}
          >
            Închide
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog pentru imagine */}
      <Dialog
        open={imageDialogOpen}
        onClose={() => setImageDialogOpen(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 4, background: 'transparent', boxShadow: 'none' }
        }}
      >
        <DialogContent sx={{ p: 0, position: 'relative' }}>
          <IconButton
            onClick={() => setImageDialogOpen(false)}
            sx={{
              position: 'absolute',
              top: 16,
              right: 16,
              zIndex: 1,
              background: 'rgba(0,0,0,0.5)',
              color: 'white',
              '&:hover': {
                background: 'rgba(0,0,0,0.7)',
              },
            }}
          >
            <Close />
          </IconButton>
          
          {selectedImage && (
            <img
              src={selectedImage}
              alt="Locație"
              style={{
                width: '100%',
                height: 'auto',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: 16,
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default LocationPresentation;
