import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  Divider,
  Button,
  Checkbox,
} from '@mui/material';
import {
  LocationOn,
  AspectRatio,
  Euro,
  Edit,
  EventAvailable,
  Visibility,
  Delete,
} from '@mui/icons-material';
import { LocationWithDetails } from '../../services/api';

interface LocationCardProps {
  location: LocationWithDetails;
  onClick: () => void;
  onEdit: () => void;
  onRent: () => void;
  onReserve: () => void;
  onDelete: () => void;
  isSelected: boolean;
  onToggleSelect: () => void;
}

const LocationCard: React.FC<LocationCardProps> = React.memo(({
  location,
  onClick,
  onEdit,
  onRent,
  onReserve,
  onDelete,
  isSelected,
  onToggleSelect,
}) => {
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
        return 'Unknown';
    }
  };

  return (
    <Card
      sx={{
        position: 'relative',
        borderRadius: 4,
        overflow: 'hidden',
        transition: 'transform 0.15s ease-out, box-shadow 0.15s ease-out',
        cursor: 'pointer',
        background: 'linear-gradient(145deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.7) 100%)',
        backdropFilter: 'blur(10px)',
        border: isSelected ? '2px solid #667eea' : '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
        willChange: 'transform',
        '&:hover': {
          transform: 'translate3d(0, -2px, 0)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)',
        },
      }}
      onClick={onClick}
    >
      {/* Selection Checkbox */}
      <Checkbox
        checked={isSelected}
        onChange={(e) => {
          e.stopPropagation();
          onToggleSelect();
        }}
        onClick={(e) => {
          e.stopPropagation();
        }}
        sx={{
          position: 'absolute',
          top: 16,
          left: 16,
          zIndex: 10,
          backgroundColor: 'white',
          borderRadius: 2,
          padding: 0.5,
          width: 32,
          height: 32,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
          border: '2px solid rgba(102, 126, 234, 0.3)',
          transition: 'all 0.2s ease-in-out',
          '&:hover': {
            backgroundColor: 'white',
            transform: 'scale(1.1)',
            border: '2px solid #667eea',
            boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
          },
          '&.Mui-checked': {
            backgroundColor: '#667eea',
            border: '2px solid #667eea',
            '& .MuiSvgIcon-root': {
              color: 'white',
            },
          },
          '& .MuiSvgIcon-root': {
            fontSize: 20,
            color: '#667eea',
          },
        }}
      />

      {/* Status Badge */}
      <Chip
        label={getStatusLabel(location.status)}
        color={getStatusColor(location.status) as any}
        size="small"
        sx={{
          position: 'absolute',
          top: 16,
          right: 16,
          zIndex: 2,
          fontWeight: 700,
          backdropFilter: 'blur(10px)',
        }}
      />

      {/* Image */}
      <Box sx={{ position: 'relative', overflow: 'hidden', height: 200 }}>
        {location.linkFoto ? (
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
              const parent = target.parentElement;
              if (parent) {
                parent.innerHTML = `
                  <div style="
                    width: 100%;
                    height: 100%;
                    background: linear-gradient(45deg, #667eea, #764ba2);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                  ">
                    <svg style="font-size: 60px; opacity: 0.7;" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                    </svg>
                  </div>
                `;
              }
            }}
          />
        ) : (
          <Box
            sx={{
              width: '100%',
              height: '100%',
              background: 'linear-gradient(45deg, #667eea, #764ba2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
            }}
          >
            <LocationOn sx={{ fontSize: 60, opacity: 0.7 }} />
          </Box>
        )}
      </Box>

      <CardContent sx={{ p: 3 }}>
        <Typography
          variant="h6"
          fontWeight="bold"
          color="text.primary"
          gutterBottom
          sx={{ 
            mb: 2,
            background: 'linear-gradient(45deg, #667eea, #764ba2)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {location.nume}
        </Typography>

        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
            <LocationOn sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              {location.adresa}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
            <AspectRatio sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              {location.capacitate || 'N/A'} m²
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
            <Euro sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
            <Typography 
              variant="body1" 
              sx={{ 
                fontWeight: 700,
                background: 'linear-gradient(45deg, #4caf50, #45a049)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {location.pret ? `${location.pret} EUR` : 'Preț la cerere'}
            </Typography>
          </Box>

          {location.costuriDecorare && location.costuriDecorare > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
              <Euro sx={{ fontSize: 18, color: 'warning.main', mr: 1 }} />
              <Typography 
                variant="body2" 
                sx={{ 
                  fontWeight: 600,
                  color: 'warning.main',
                }}
              >
                Costuri: {location.costuriDecorare} EUR
              </Typography>
            </Box>
          )}
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* Action Buttons */}
        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(2, 1fr)', 
          gap: 1,
        }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Visibility />}
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontSize: '0.75rem',
              padding: '4px 8px',
            }}
          >
            Detalii
          </Button>
          
          <Button
            variant="outlined"
            size="small"
            startIcon={<Edit />}
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontSize: '0.75rem',
              padding: '4px 8px',
            }}
          >
            Editează
          </Button>

          <Button
            variant="contained"
            size="small"
            startIcon={<EventAvailable />}
            onClick={(e) => {
              e.stopPropagation();
              onRent();
            }}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontSize: '0.75rem',
              padding: '4px 8px',
              background: 'linear-gradient(45deg, #667eea, #764ba2)',
            }}
          >
            Închiriază
          </Button>

          <Button
            variant="outlined"
            size="small"
            color="error"
            startIcon={<Delete />}
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontSize: '0.75rem',
              padding: '4px 8px',
              borderColor: 'error.main',
              color: 'error.main',
              '&:hover': {
                backgroundColor: 'error.main',
                color: 'white',
              }
            }}
          >
            Șterge
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
});

LocationCard.displayName = 'LocationCard';

export default LocationCard;
