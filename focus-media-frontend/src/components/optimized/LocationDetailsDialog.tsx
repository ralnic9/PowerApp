import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
} from '@mui/material';
import { LocationOn } from '@mui/icons-material';

interface LocationWithDetails {
  id: number;
  nume: string;
  adresa: string;
  // Add other necessary properties
}

interface LocationDetailsDialogProps {
  open: boolean;
  onClose: () => void;
  location: LocationWithDetails | null;
}

const LocationDetailsDialog: React.FC<LocationDetailsDialogProps> = React.memo(({
  open,
  onClose,
  location
}) => {
  if (!location) return null;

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
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Typography variant="body1">
          {location.adresa}
        </Typography>
        {/* Add detailed location information here */}
      </DialogContent>
      
      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose} variant="outlined">
          Închide
        </Button>
      </DialogActions>
    </Dialog>
  );
});

LocationDetailsDialog.displayName = 'LocationDetailsDialog';

export default LocationDetailsDialog;
