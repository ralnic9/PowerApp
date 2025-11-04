import React, { useState, useEffect } from 'react';
import {
  Snackbar,
  Alert,
  AlertTitle,
  Button,
  Box,
  Typography,
  IconButton,
  Chip
} from '@mui/material';
import {
  Refresh,
  Close,
  CloudOff,
  CloudDone,
  Warning,
  Sync
} from '@mui/icons-material';
import { useSyncDetection } from '../hooks/useSyncDetection';

interface SyncNotificationProps {
  onRefresh?: () => void;
  dataTypes?: string[];
  position?: {
    vertical: 'top' | 'bottom';
    horizontal: 'left' | 'center' | 'right';
  };
}

const SyncNotification: React.FC<SyncNotificationProps> = ({
  onRefresh,
  dataTypes = [],
  position = { vertical: 'top', horizontal: 'right' }
}) => {
  const [showNotification, setShowNotification] = useState(false);
  const [lastChangeType, setLastChangeType] = useState<string>('');
  const [autoHideTimer, setAutoHideTimer] = useState<NodeJS.Timeout | null>(null);

  const { 
    hasChanges, 
    isOnline, 
    forceRefresh, 
    clearChanges 
  } = useSyncDetection({
    enabled: true,
    pollInterval: 15000, // Check every 15 seconds
    onDataChange: (dataType: string) => {
      // Only show notification for relevant data types
      if (dataTypes.length === 0 || dataTypes.includes(dataType)) {
        setLastChangeType(dataType);
        setShowNotification(true);
        
        // Clear any existing auto-hide timer
        if (autoHideTimer) {
          clearTimeout(autoHideTimer);
        }
        
        // Auto-hide after 10 seconds
        const timer = setTimeout(() => {
          setShowNotification(false);
        }, 10000);
        
        setAutoHideTimer(timer);
      }
    }
  });

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (autoHideTimer) {
        clearTimeout(autoHideTimer);
      }
    };
  }, [autoHideTimer]);

  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh();
    } else {
      forceRefresh();
    }
    clearChanges();
    setShowNotification(false);
    
    if (autoHideTimer) {
      clearTimeout(autoHideTimer);
      setAutoHideTimer(null);
    }
  };

  const handleClose = () => {
    setShowNotification(false);
    clearChanges();
    
    if (autoHideTimer) {
      clearTimeout(autoHideTimer);
      setAutoHideTimer(null);
    }
  };

  const getDataTypeLabel = (dataType: string) => {
    const labels: Record<string, string> = {
      'locations': 'Locații',
      'clients': 'Clienți',
      'reservations': 'Rezervări',
      'invoices': 'Facturi',
      'dashboard': 'Dashboard',
      'users': 'Utilizatori'
    };
    
    return labels[dataType] || dataType;
  };

  // Offline notification
  if (!isOnline) {
    return (
      <Snackbar
        open={true}
        anchorOrigin={position}
        sx={{ zIndex: 2000 }}
      >
        <Alert 
          severity="warning" 
          icon={<CloudOff />}
          sx={{ 
            minWidth: 300,
            '& .MuiAlert-action': { alignItems: 'flex-start' }
          }}
        >
          <AlertTitle>Conexiune întreruptă</AlertTitle>
          <Typography variant="body2">
            Aplicația funcționează offline. Datele pot fi neactualizate.
          </Typography>
        </Alert>
      </Snackbar>
    );
  }

  // Data change notification
  if (showNotification && hasChanges) {
    return (
      <Snackbar
        open={true}
        anchorOrigin={position}
        sx={{ zIndex: 2000 }}
      >
        <Alert
          severity="info"
          icon={<Sync />}
          sx={{ 
            minWidth: 350,
            '& .MuiAlert-action': { alignItems: 'flex-start' }
          }}
          action={
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Button
                color="inherit"
                size="small"
                onClick={handleRefresh}
                startIcon={<Refresh />}
                variant="outlined"
                sx={{ 
                  borderColor: 'currentColor',
                  '&:hover': { 
                    borderColor: 'currentColor',
                    backgroundColor: 'rgba(255,255,255,0.1)'
                  }
                }}
              >
                Actualizează
              </Button>
              <IconButton
                size="small"
                onClick={handleClose}
                sx={{ color: 'inherit' }}
              >
                <Close fontSize="small" />
              </IconButton>
            </Box>
          }
        >
          <AlertTitle>Date actualizate</AlertTitle>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant="body2">
              Un alt utilizator a modificat datele.
            </Typography>
            {lastChangeType && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Categoria:
                </Typography>
                <Chip 
                  label={getDataTypeLabel(lastChangeType)}
                  size="small"
                  variant="outlined"
                  sx={{ 
                    borderColor: 'currentColor',
                    color: 'inherit'
                  }}
                />
              </Box>
            )}
          </Box>
        </Alert>
      </Snackbar>
    );
  }

  return null;
};

export default SyncNotification;
