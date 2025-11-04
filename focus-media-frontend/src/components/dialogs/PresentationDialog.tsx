import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Card,
  CardMedia,
  CardContent,
  IconButton,
  Chip,
  Paper,
  LinearProgress,
  Fade,
  Backdrop,
  AppBar,
  Toolbar,
  Grid,
  Divider,
} from '@mui/material';
import {
  Slideshow,
  Close,
  NavigateBefore,
  NavigateNext,
  PlayArrow,
  Pause,
  Fullscreen,
  FullscreenExit,
  Share,
  Download,
  LocationOn,
  AspectRatio,
  Euro,
  Lightbulb,
  DirectionsCar,
} from '@mui/icons-material';

interface PresentationDialogProps {
  open: boolean;
  onClose: () => void;
  locations: any[];
  selectedLocationIds: number[];
}

interface PresentationSettings {
  autoPlay: boolean;
  duration: number; // seconds per slide
  showDetails: boolean;
  showMap: boolean;
  fullscreen: boolean;
}

const PresentationDialog: React.FC<PresentationDialogProps> = ({
  open,
  onClose,
  locations,
  selectedLocationIds,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [settings, setSettings] = useState<PresentationSettings>({
    autoPlay: false,
    duration: 5,
    showDetails: true,
    showMap: false,
    fullscreen: false,
  });
  const [progress, setProgress] = useState(0);

  // Filter selected locations
  const presentationLocations = locations.filter(loc => 
    selectedLocationIds.includes(loc.id)
  );

  // Auto-play functionality
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isPlaying && settings.autoPlay) {
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            setCurrentSlide(current => 
              current >= presentationLocations.length - 1 ? 0 : current + 1
            );
            return 0;
          }
          return prev + (100 / (settings.duration * 10));
        });
      }, 100);
    } else {
      setProgress(0);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isPlaying, settings.autoPlay, settings.duration, presentationLocations.length]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (!open) return;
      
      switch (event.key) {
        case 'ArrowLeft':
          handlePrevSlide();
          break;
        case 'ArrowRight':
          handleNextSlide();
          break;
        case ' ':
          event.preventDefault();
          handlePlayPause();
          break;
        case 'Escape':
          if (settings.fullscreen) {
            setSettings(prev => ({ ...prev, fullscreen: false }));
          } else {
            onClose();
          }
          break;
        case 'f':
        case 'F':
          handleFullscreen();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [open, settings.fullscreen]);

  const handleNextSlide = useCallback(() => {
    setCurrentSlide(current => 
      current >= presentationLocations.length - 1 ? 0 : current + 1
    );
    setProgress(0);
  }, [presentationLocations.length]);

  const handlePrevSlide = useCallback(() => {
    setCurrentSlide(current => 
      current <= 0 ? presentationLocations.length - 1 : current - 1
    );
    setProgress(0);
  }, [presentationLocations.length]);

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
    if (!settings.autoPlay) {
      setSettings(prev => ({ ...prev, autoPlay: true }));
    }
  };

  const handleFullscreen = () => {
    setSettings(prev => ({ ...prev, fullscreen: !prev.fullscreen }));
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Focus Media - Prezentare Locații',
          text: `Prezentare cu ${presentationLocations.length} locații publicitare`,
          url: window.location.href,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback to clipboard
      await navigator.clipboard.writeText(window.location.href);
      alert('Link-ul prezentării a fost copiat în clipboard!');
    }
  };

  const handleDownload = () => {
    // Generate a simple HTML presentation for download
    const currentLocation = presentationLocations[currentSlide];
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Focus Media - ${currentLocation?.nume}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .location { margin-bottom: 30px; border: 1px solid #ddd; padding: 20px; }
            img { max-width: 100%; height: auto; }
          </style>
        </head>
        <body>
          <h1>Focus Media - Prezentare Locații</h1>
          ${presentationLocations.map(loc => `
            <div class="location">
              <h2>${loc.nume}</h2>
              <p><strong>Adresă:</strong> ${loc.adresa}</p>
              <p><strong>Dimensiuni:</strong> ${loc.dimensiune || 'N/A'}</p>
              <p><strong>Preț:</strong> ${loc.pretRatecard || loc.pret} EUR</p>
              ${loc.linkFoto ? `<img src="${loc.linkFoto}" alt="${loc.nume}">` : ''}
            </div>
          `).join('')}
        </body>
      </html>
    `;
    
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prezentare-locatii.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const currentLocation = presentationLocations[currentSlide];

  if (!currentLocation) {
    return null;
  }

  const dialogProps = settings.fullscreen 
    ? { 
        open, 
        sx: { zIndex: 9999, bgcolor: 'black' },
        onClick: (e: React.MouseEvent) => {
          if (e.target === e.currentTarget) {
            setSettings(prev => ({ ...prev, fullscreen: false }));
          }
        }
      }
    : {
        open,
        onClose,
        maxWidth: 'xl' as const,
        fullWidth: true,
        PaperProps: {
          sx: {
            height: '90vh',
            borderRadius: settings.fullscreen ? 0 : 4,
          }
        }
      };

  return (
    <>    
      {settings.fullscreen ? (
        <Backdrop {...dialogProps}>
        {/* Fullscreen mode */}
        <Box sx={{ 
          width: '100vw', 
          height: '100vh', 
          display: 'flex', 
          flexDirection: 'column',
          bgcolor: 'black',
          color: 'white',
        }}>
          {/* Fullscreen Header */}
          <AppBar position="static" sx={{ bgcolor: 'rgba(0,0,0,0.8)' }}>
            <Toolbar>
              <Typography variant="h6" sx={{ flexGrow: 1 }}>
                {currentLocation.nume} ({currentSlide + 1}/{presentationLocations.length})
              </Typography>
              <IconButton color="inherit" onClick={handlePlayPause}>
                {isPlaying ? <Pause /> : <PlayArrow />}
              </IconButton>
              <IconButton color="inherit" onClick={handleFullscreen}>
                <FullscreenExit />
              </IconButton>
              <IconButton color="inherit" onClick={onClose}>
                <Close />
              </IconButton>
            </Toolbar>
            {isPlaying && (
              <LinearProgress 
                variant="determinate" 
                value={progress} 
                sx={{ bgcolor: 'rgba(255,255,255,0.1)' }}
              />
            )}
          </AppBar>

          {/* Fullscreen Content */}
          <Box sx={{ 
            flex: 1, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            position: 'relative',
            p: 2,
          }}>
            <Fade in key={currentSlide}>
              <Box sx={{ 
                display: 'flex', 
                height: '100%', 
                width: '100%', 
                maxWidth: '1400px',
                gap: 3,
              }}>
                {/* Image */}
                <Box sx={{ 
                  flex: 2, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center' 
                }}>
                  {currentLocation.linkFoto || currentLocation.imagine ? (
                    <img
                      src={currentLocation.linkFoto || currentLocation.imagine}
                      alt={currentLocation.nume}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                        borderRadius: '8px',
                      }}
                    />
                  ) : (
                    <Box sx={{ 
                      width: '100%', 
                      height: '60%', 
                      bgcolor: 'rgba(255,255,255,0.1)',
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <Typography variant="h4" color="rgba(255,255,255,0.5)">
                        Fără imagine
                      </Typography>
                    </Box>
                  )}
                </Box>

                {/* Details */}
                {settings.showDetails && (
                  <Box sx={{ flex: 1, color: 'white' }}>
                    <Paper sx={{ 
                      p: 3, 
                      bgcolor: 'rgba(255,255,255,0.1)', 
                      color: 'white',
                      height: '100%',
                      overflow: 'auto',
                    }}>
                      <Typography variant="h4" gutterBottom>
                        {currentLocation.nume}
                      </Typography>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <LocationOn sx={{ mr: 1 }} />
                        <Typography variant="h6">
                          {currentLocation.adresa}
                        </Typography>
                      </Box>

                      <Grid container spacing={2} sx={{ mb: 3 }}>
                        <Grid size={6}>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <AspectRatio sx={{ mr: 1, fontSize: 20 }} />
                            <Typography variant="body1">
                              {currentLocation.dimensiune || 'N/A'}
                            </Typography>
                          </Box>
                        </Grid>
                        <Grid size={6}>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <Euro sx={{ mr: 1, fontSize: 20 }} />
                            <Typography variant="body1">
                              {currentLocation.pretRatecard || currentLocation.pret} EUR
                            </Typography>
                          </Box>
                        </Grid>
                        {currentLocation.iluminare && (
                          <Grid size={6}>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                              <Lightbulb sx={{ mr: 1, fontSize: 20 }} />
                              <Typography variant="body1">Iluminat</Typography>
                            </Box>
                          </Grid>
                        )}
                        {currentLocation.esteMobila && (
                          <Grid size={6}>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                              <DirectionsCar sx={{ mr: 1, fontSize: 20 }} />
                              <Typography variant="body1">Mobilă</Typography>
                            </Box>
                          </Grid>
                        )}
                      </Grid>

                      <Chip 
                        label={currentLocation.status || 'disponibil'} 
                        color={currentLocation.status === 'disponibil' ? 'success' : 'warning'}
                        sx={{ mb: 2 }}
                      />

                      {currentLocation.descriere && (
                        <Typography variant="body2" sx={{ mt: 2, opacity: 0.8 }}>
                          {currentLocation.descriere}
                        </Typography>
                      )}
                    </Paper>
                  </Box>
                )}
              </Box>
            </Fade>

            {/* Navigation Arrows */}
            <IconButton
              onClick={handlePrevSlide}
              sx={{
                position: 'absolute',
                left: 20,
                top: '50%',
                transform: 'translateY(-50%)',
                bgcolor: 'rgba(0,0,0,0.5)',
                color: 'white',
                '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
              }}
            >
              <NavigateBefore fontSize="large" />
            </IconButton>
            
            <IconButton
              onClick={handleNextSlide}
              sx={{
                position: 'absolute',
                right: 20,
                top: '50%',
                transform: 'translateY(-50%)',
                bgcolor: 'rgba(0,0,0,0.5)',
                color: 'white',
                '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
              }}
            >
              <NavigateNext fontSize="large" />
            </IconButton>
          </Box>
        </Box>
        </Backdrop>
      ) : (
        <Dialog {...dialogProps}>
          {/* Normal dialog mode */}
          <DialogTitle sx={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Slideshow />
              Prezentare Locații ({currentSlide + 1}/{presentationLocations.length})
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <IconButton color="inherit" onClick={handleShare} size="small">
                <Share />
              </IconButton>
              <IconButton color="inherit" onClick={handleDownload} size="small">
                <Download />
              </IconButton>
              <IconButton color="inherit" onClick={handleFullscreen} size="small">
                <Fullscreen />
              </IconButton>
            </Box>
          </DialogTitle>

          {isPlaying && (
            <LinearProgress variant="determinate" value={progress} />
          )}

          <DialogContent sx={{ p: 0, overflow: 'hidden' }}>
            <Fade in key={currentSlide}>
              <Box sx={{ p: 3 }}>
                <Grid container spacing={3}>
                  {/* Image Section */}
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Card elevation={3}>
                      {currentLocation.linkFoto || currentLocation.imagine ? (
                        <CardMedia
                          component="img"
                          height="400"
                          image={currentLocation.linkFoto || currentLocation.imagine}
                          alt={currentLocation.nume}
                          sx={{ objectFit: 'contain', bgcolor: 'grey.100' }}
                        />
                      ) : (
                        <Box sx={{ 
                          height: 400, 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          bgcolor: 'grey.100',
                        }}>
                          <Typography variant="h6" color="text.secondary">
                            Fără imagine disponibilă
                          </Typography>
                        </Box>
                      )}
                    </Card>
                  </Grid>

                  {/* Details Section */}
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Card elevation={3} sx={{ height: '100%' }}>
                      <CardContent sx={{ height: '100%', overflow: 'auto' }}>
                        <Typography variant="h5" gutterBottom>
                          {currentLocation.nume}
                        </Typography>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                          <LocationOn color="primary" sx={{ mr: 1 }} />
                          <Typography variant="body1">
                            {currentLocation.adresa}
                          </Typography>
                        </Box>

                        <Divider sx={{ my: 2 }} />

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          <Typography variant="body2">
                            <strong>Dimensiuni:</strong> {currentLocation.dimensiune || 'N/A'}
                          </Typography>
                          <Typography variant="body2">
                            <strong>Suprafață:</strong> {currentLocation.suprafata || 'N/A'} mp
                          </Typography>
                          <Typography variant="body2">
                            <strong>Preț:</strong> {currentLocation.pretRatecard || currentLocation.pret} EUR
                          </Typography>
                          {currentLocation.costuriDecorare && currentLocation.costuriDecorare > 0 && (
                            <Typography variant="body2">
                              <strong>Costuri Asociate:</strong> {currentLocation.costuriDecorare} EUR
                            </Typography>
                          )}
                          <Typography variant="body2">
                            <strong>Material:</strong> {currentLocation.material || 'Blockout'}
                          </Typography>
                        </Box>

                        <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                          <Chip 
                            label={currentLocation.status || 'disponibil'} 
                            color={currentLocation.status === 'disponibil' ? 'success' : 'warning'}
                            size="small"
                          />
                          {currentLocation.iluminare && (
                            <Chip label="Iluminat" size="small" variant="outlined" />
                          )}
                          {currentLocation.esteMobila && (
                            <Chip label="Mobilă" size="small" variant="outlined" />
                          )}
                        </Box>

                        {currentLocation.descriere && (
                          <>
                            <Divider sx={{ my: 2 }} />
                            <Typography variant="body2" color="text.secondary">
                              {currentLocation.descriere}
                            </Typography>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
              </Box>
            </Fade>
          </DialogContent>

          <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                onClick={handlePrevSlide}
                startIcon={<NavigateBefore />}
                disabled={presentationLocations.length <= 1}
              >
                Anterioară
              </Button>
              <Button
                onClick={handlePlayPause}
                startIcon={isPlaying ? <Pause /> : <PlayArrow />}
                variant={isPlaying ? "contained" : "outlined"}
              >
                {isPlaying ? 'Pauză' : 'Pornește'}
              </Button>
              <Button
                onClick={handleNextSlide}
                endIcon={<NavigateNext />}
                disabled={presentationLocations.length <= 1}
              >
                Următoarea
              </Button>
            </Box>
            
            <Button onClick={onClose}>
              Închide
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
};

export default PresentationDialog;
