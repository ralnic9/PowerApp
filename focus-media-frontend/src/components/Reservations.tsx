import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Avatar,
  Fab,
  CircularProgress,
  Alert,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Snackbar,
  Slide,
  Checkbox,
} from '@mui/material';
import {
  EventNote,
  Add,
  Edit,
  Delete,
  CalendarToday,
  Person,
  LocationOn,
  Euro,
  TrendingUp,
  Event,
  CheckCircle,
  Schedule,
  Cancel,
  ArrowBack,
  Business,
} from '@mui/icons-material';
import { Reservation, reservationsAPI, locationsAPI, clientsAPI, firmsAPI } from '../services/api';

const Reservations: React.FC = () => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [firms, setFirms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info',
  });
  const [selectedReservations, setSelectedReservations] = useState<number[]>([]);
  const [reservationForm, setReservationForm] = useState({
    client_id: '',
    loc_id: '',
    data_start: '',
    data_end: '',
    suma: '',
    campaign: '',
    observatii: '',
    firma_id: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reservationsData, locationsResponse, clientsData, firmsData] = await Promise.all([
        reservationsAPI.getAll(),
        locationsAPI.getAll(),
        clientsAPI.getAll(),
        firmsAPI.getAll()
      ]);
      
      // Extrage array-ul de locații din răspuns
      const locationsData = Array.isArray(locationsResponse) ? locationsResponse : locationsResponse.data;
      
      setReservations(reservationsData);
      setLocations(locationsData);
      setClients(clientsData);
      setFirms(firmsData);
    } catch (err) {
      setError('Eroare la încărcarea rezervărilor');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'confirmat':
        return 'success';
      case 'anulat':
        return 'error';
      case 'in_asteptare':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'confirmat':
        return <CheckCircle />;
      case 'anulat':
        return <Cancel />;
      case 'in_asteptare':
        return <Schedule />;
      default:
        return <Event />;
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('ro-RO');
  };

  const getLocationName = (locationId: number) => {
    const location = locations.find(l => l.id === locationId);
    return location ? location.nume : `Locația ${locationId}`;
  };

  const getClientName = (clientId: number) => {
    const client = clients.find(c => c.id === clientId);
    return client ? client.nume : 'Client necunoscut';
  };

  const getFirmName = (firmId?: number) => {
    if (!firmId) return 'N/A';
    const firm = firms.find(f => f.id === firmId);
    return firm ? firm.nume : 'Firmă necunoscută';
  };

  const getTotalRevenue = () => {
    return reservations
      .filter(r => r.status?.toLowerCase() === 'confirmat')
      .reduce((total, r) => total + (r.pret || 0), 0);
  };

  const handleCreateReservation = async () => {
    try {
      // Validate required fields
      if (!reservationForm.client_id || !reservationForm.loc_id) {
        setError('Client și locația sunt obligatorii');
        return;
      }

      if (!reservationForm.data_start || !reservationForm.data_end) {
        setError('Data de început și data de sfârșit sunt obligatorii');
        return;
      }

      // Validate date logic
      const startDate = new Date(reservationForm.data_start);
      const endDate = new Date(reservationForm.data_end);
      
      if (startDate >= endDate) {
        setError('Data de început trebuie să fie înainte de data de sfârșit');
        return;
      }

      const reservationData = {
        client_id: parseInt(reservationForm.client_id),
        loc_id: parseInt(reservationForm.loc_id),
        data_start: reservationForm.data_start,
        data_end: reservationForm.data_end,
        suma: parseFloat(reservationForm.suma) || 0,
        campaign: reservationForm.campaign,
        observatii: reservationForm.observatii,
        firma_id: reservationForm.firma_id ? parseInt(reservationForm.firma_id) : undefined,
      };

      const response = await reservationsAPI.create(reservationData);
      
      if (response.success) {
        // Update location status to 'rezervat' when reservation is created
        try {
          await locationsAPI.update(parseInt(reservationForm.loc_id), { status: 'rezervat' });
          console.log(`✅ Location ${reservationForm.loc_id} status updated to 'rezervat'`);
        } catch (locationError) {
          console.error('❌ Error updating location status:', locationError);
          // Don't fail the reservation creation if location update fails
        }
        
        setOpenDialog(false);
        resetForm();
        loadData();
        
        if (response.requires_approval) {
          showSnackbar('✅ Rezervarea a fost creată și trimisă pentru aprobare', 'warning');
        } else {
          showSnackbar('🎉 Rezervarea a fost creată cu succes!', 'success');
        }
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || 'Eroare la crearea rezervării';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const resetForm = () => {
    setReservationForm({
      client_id: '',
      loc_id: '',
      data_start: '',
      data_end: '',
      suma: '',
      campaign: '',
      observatii: '',
      firma_id: '',
    });
  };

  const handleOpenDialog = () => {
    setOpenDialog(true);
    resetForm();
    setError(''); // Clear any previous errors
  };

  const showSnackbar = (message: string, severity: 'success' | 'error' | 'warning' | 'info') => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  const handleDeleteReservation = async (reservationId: number) => {
    try {
      if (window.confirm('Sigur vrei să ștergi această rezervare?')) {
        // Find the reservation to get the location ID before deleting
        const reservation = reservations.find(r => r.id === reservationId);
        
        await reservationsAPI.delete(reservationId);
        
        // Update location status back to 'disponibil' when reservation is deleted
        if (reservation && reservation.locatie_id) {
          try {
            await locationsAPI.update(reservation.locatie_id, { status: 'disponibil' });
            console.log(`✅ Location ${reservation.locatie_id} status updated to 'disponibil'`);
          } catch (locationError) {
            console.error('❌ Error updating location status:', locationError);
            // Don't fail the deletion if location update fails
          }
        }
        
        loadData(); // Reload data after deletion
        showSnackbar('✅ Rezervarea a fost ștearsă cu succes!', 'success');
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || 'Eroare la ștergerea rezervării';
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  const handleToggleReservationSelection = (reservationId: number) => {
    setSelectedReservations(prev => 
      prev.includes(reservationId) 
        ? prev.filter(id => id !== reservationId)
        : [...prev, reservationId]
    );
  };

  const handleSelectAllReservations = () => {
    setSelectedReservations(
      selectedReservations.length === reservations.length 
        ? [] 
        : reservations.map(r => r.id)
    );
  };

  const handleBulkDeleteReservations = async () => {
    if (selectedReservations.length === 0) {
      showSnackbar('❌ Selectează cel puțin o rezervare pentru ștergere', 'warning');
      return;
    }

    try {
      if (window.confirm(`Sigur vrei să ștergi ${selectedReservations.length} rezervări?`)) {
        // Get reservations to update location statuses
        const reservationsToDelete = reservations.filter(r => selectedReservations.includes(r.id));
        
        // Delete all selected reservations
        await Promise.all(selectedReservations.map(id => reservationsAPI.delete(id)));
        
        // Update location statuses back to 'disponibil' for all affected locations
        const uniqueLocationIds = Array.from(new Set(reservationsToDelete.map(r => r.locatie_id)));
        await Promise.all(
          uniqueLocationIds.map(locationId => 
            locationsAPI.update(locationId, { status: 'disponibil' })
          )
        );
        
        setSelectedReservations([]);
        loadData();
        showSnackbar(`✅ ${selectedReservations.length} rezervări au fost șterse cu succes!`, 'success');
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || 'Eroare la ștergerea rezervărilor';
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '400px',
          background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
          borderRadius: 4,
        }}
      >
        <CircularProgress size={60} sx={{ color: 'primary.main', mb: 2 }} />
        <Typography variant="h6" color="text.secondary">
          Se încarcă rezervările...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      {/* Stats Header */}
      <Paper
        elevation={0}
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          p: 4,
          mb: 4,
          borderRadius: 4,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: '300px',
            height: '300px',
            background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
            transform: 'translate(100px, -100px)',
          }}
        />
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <EventNote sx={{ fontSize: 40, mr: 2 }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="h3" fontWeight="bold" gutterBottom>
                Rezervări Active
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.9 }}>
                Gestionează toate rezervările și contractele
              </Typography>
            </Box>
            <Button
              variant="outlined"
              startIcon={<ArrowBack />}
              onClick={() => window.history.back()}
              sx={{
                color: 'white',
                borderColor: 'rgba(255, 255, 255, 0.5)',
                '&:hover': {
                  borderColor: 'white',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                },
                borderRadius: 3,
                textTransform: 'none',
                fontWeight: 600,
                px: 3,
                py: 1,
              }}
            >
              Înapoi
            </Button>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 4, mt: 2, flexWrap: 'wrap' }}>
            <Box sx={{ textAlign: 'center', minWidth: '120px' }}>
              <Typography variant="h4" fontWeight="bold">
                {reservations.length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Total Rezervări
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center', minWidth: '120px' }}>
              <Typography variant="h4" fontWeight="bold">
                {reservations.filter(r => r.status?.toLowerCase() === 'confirmat').length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Confirmate
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center', minWidth: '120px' }}>
              <Typography variant="h4" fontWeight="bold">
                {reservations.filter(r => r.status?.toLowerCase() === 'in_asteptare').length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                În Așteptare
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center', minWidth: '120px' }}>
              <Typography variant="h4" fontWeight="bold">
                {getTotalRevenue().toLocaleString()} RON
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Venit Total
              </Typography>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Bulk Actions */}
      {selectedReservations.length > 0 && (
        <Paper
          sx={{
            p: 2,
            mb: 2,
            borderRadius: 3,
            background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
            border: '1px solid rgba(102, 126, 234, 0.2)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body1" fontWeight="600">
              {selectedReservations.length} rezervări selectate
            </Typography>
            <Button
              variant="contained"
              color="error"
              startIcon={<Delete />}
              onClick={handleBulkDeleteReservations}
              sx={{
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Șterge Selectate
            </Button>
            <Button
              variant="outlined"
              onClick={() => setSelectedReservations([])}
              sx={{
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Anulează Selecția
            </Button>
          </Box>
        </Paper>
      )}

      {/* Reservations Table */}
      <TableContainer 
        component={Paper} 
        sx={{ 
          borderRadius: 4,
          overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
        }}
      >
        <Table>
          <TableHead>
            <TableRow sx={{ background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)' }}>
              <TableCell sx={{ fontWeight: 700, color: 'text.primary', width: 50 }}>
                <Checkbox
                  checked={selectedReservations.length === reservations.length && reservations.length > 0}
                  indeterminate={selectedReservations.length > 0 && selectedReservations.length < reservations.length}
                  onChange={handleSelectAllReservations}
                  sx={{ p: 0 }}
                />
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'text.primary' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <LocationOn sx={{ mr: 1, fontSize: 18 }} />
                  Locație
                </Box>
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'text.primary' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Person sx={{ mr: 1, fontSize: 18 }} />
                  Client
                </Box>
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'text.primary' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Business sx={{ mr: 1, fontSize: 18 }} />
                  Firma
                </Box>
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'text.primary' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <CalendarToday sx={{ mr: 1, fontSize: 18 }} />
                  Perioada
                </Box>
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'text.primary' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <CheckCircle sx={{ mr: 1, fontSize: 18 }} />
                  Status
                </Box>
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'text.primary' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Euro sx={{ mr: 1, fontSize: 18 }} />
                  Preț
                </Box>
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'text.primary' }}>
                Acțiuni
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {reservations.map((reservation, index) => (
              <TableRow 
                key={reservation.id}
                sx={{
                  '&:hover': {
                    background: 'linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%)',
                    transform: 'scale(1.01)',
                  },
                  transition: 'all 0.3s ease',
                  animation: `slideInUp 0.6s ease-out ${index * 0.05}s both`,
                  '@keyframes slideInUp': {
                    '0%': {
                      opacity: 0,
                      transform: 'translateY(20px)',
                    },
                    '100%': {
                      opacity: 1,
                      transform: 'translateY(0)',
                    },
                  },
                }}
              >
                <TableCell>
                  <Checkbox
                    checked={selectedReservations.includes(reservation.id)}
                    onChange={() => handleToggleReservationSelection(reservation.id)}
                    sx={{ p: 0 }}
                  />
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Avatar 
                      sx={{ 
                        mr: 2, 
                        background: 'linear-gradient(45deg, #667eea, #764ba2)',
                        width: 32,
                        height: 32,
                        fontSize: '0.8rem'
                      }}
                    >
                      {reservation.locatie_id}
                    </Avatar>
                    <Box>
                      <Typography variant="body1" fontWeight="600">
                        {getLocationName(reservation.locatie_id)}
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Avatar 
                      sx={{ 
                        mr: 2, 
                        background: 'linear-gradient(45deg, #4facfe, #00f2fe)',
                        width: 32,
                        height: 32,
                        fontSize: '0.8rem'
                      }}
                    >
                      {(reservation.client_name || getClientName(reservation.client_id)).charAt(0)}
                    </Avatar>
                    <Typography variant="body1" fontWeight="500">
                      {reservation.client_name || getClientName(reservation.client_id)}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {reservation.firma_name || getFirmName(reservation.firma_id) || 'N/A'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Box>
                    <Typography variant="body2" fontWeight="600" color="primary.main">
                      {formatDate(reservation.data_start)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      → {formatDate(reservation.data_end)}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Chip
                    icon={getStatusIcon(reservation.status)}
                    label={reservation.status || 'confirmat'}
                    color={getStatusColor(reservation.status) as any}
                    size="small"
                    sx={{
                      fontWeight: 600,
                      textTransform: 'capitalize',
                    }}
                  />
                </TableCell>
                <TableCell>
                  <Typography 
                    variant="body1" 
                    fontWeight="700"
                    sx={{
                      background: 'linear-gradient(45deg, #4caf50, #45a049)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {reservation.pret ? `${reservation.pret.toLocaleString()} RON` : 'Preț la cerere'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <IconButton
                      size="small"
                      sx={{
                        color: 'primary.main',
                        '&:hover': {
                          background: 'primary.light',
                          transform: 'scale(1.1)',
                        },
                      }}
                    >
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDeleteReservation(reservation.id)}
                      sx={{
                        color: 'error.main',
                        '&:hover': {
                          background: 'error.light',
                          transform: 'scale(1.1)',
                        },
                      }}
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Reservation FAB */}
      <Fab
        color="primary"
        aria-label="add reservation"
        onClick={handleOpenDialog}
        sx={{
          position: 'fixed',
          bottom: 32,
          right: 32,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          boxShadow: '0 12px 40px rgba(102, 126, 234, 0.4)',
          '&:hover': {
            background: 'linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)',
            transform: 'scale(1.15) rotate(180deg)',
            boxShadow: '0 16px 50px rgba(102, 126, 234, 0.5)',
          },
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <Add />
      </Fab>

      {/* Create Reservation Dialog */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Creează Rezervare Nouă
        </DialogTitle>
        <DialogContent>
          {error && (
            <Alert 
              severity="error" 
              sx={{ 
                mb: 2,
                borderRadius: 3,
                '& .MuiAlert-icon': {
                  fontSize: '1.5rem',
                },
                '& .MuiAlert-message': {
                  fontSize: '1rem',
                  fontWeight: 500,
                },
              }}
            >
              {error}
            </Alert>
          )}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
              gap: 3,
              mt: 1,
            }}
          >
            <Box>
              <FormControl fullWidth required>
                <InputLabel>Client *</InputLabel>
                <Select
                  value={reservationForm.client_id}
                  onChange={(e) => {
                    setReservationForm({ ...reservationForm, client_id: e.target.value });
                    if (error) setError(''); // Clear error when user starts typing
                  }}
                  label="Client *"
                  required
                >
                  {clients.map((client) => (
                    <MenuItem key={client.id} value={client.id}>
                      {client.nume_client || client.nume_firma || client.nume}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box>
              <FormControl fullWidth required>
                <InputLabel>Locație *</InputLabel>
                <Select
                  value={reservationForm.loc_id}
                  onChange={(e) => {
                    setReservationForm({ ...reservationForm, loc_id: e.target.value });
                    if (error) setError('');
                  }}
                  label="Locație *"
                  required
                >
                  {locations.map((location) => (
                    <MenuItem key={location.id} value={location.id}>
                      {location.nume}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box>
              <FormControl fullWidth>
                <InputLabel>Firma Care Facturează</InputLabel>
                <Select
                  value={reservationForm.firma_id}
                  onChange={(e) => {
                    setReservationForm({ ...reservationForm, firma_id: e.target.value });
                    if (error) setError('');
                  }}
                  label="Firma Care Facturează"
                >
                  {firms.map((firm) => (
                    <MenuItem key={firm.id} value={firm.id}>
                      {firm.nume}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Data Început *"
                type="date"
                value={reservationForm.data_start}
                onChange={(e) => {
                  setReservationForm({ ...reservationForm, data_start: e.target.value });
                  if (error) setError('');
                }}
                InputLabelProps={{ shrink: true }}
                required
                inputProps={{ min: new Date().toISOString().split('T')[0] }}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Data Sfârșit *"
                type="date"
                value={reservationForm.data_end}
                onChange={(e) => {
                  setReservationForm({ ...reservationForm, data_end: e.target.value });
                  if (error) setError('');
                }}
                InputLabelProps={{ shrink: true }}
                required
                inputProps={{ min: reservationForm.data_start || new Date().toISOString().split('T')[0] }}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Suma (RON)"
                type="number"
                value={reservationForm.suma}
                onChange={(e) => setReservationForm({ ...reservationForm, suma: e.target.value })}
                placeholder="0.00"
                inputProps={{ min: 0, step: 0.01 }}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Campanie"
                value={reservationForm.campaign}
                onChange={(e) => setReservationForm({ ...reservationForm, campaign: e.target.value })}
                placeholder="Numele campaniei"
              />
            </Box>
            <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / -1' } }}>
              <TextField
                fullWidth
                label="Observații"
                value={reservationForm.observatii}
                onChange={(e) => setReservationForm({ ...reservationForm, observatii: e.target.value })}
                multiline
                rows={3}
                placeholder="Observații suplimentare despre rezervare"
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDialog(false)}>Anulează</Button>
          <Button
            onClick={handleCreateReservation}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
            }}
          >
            Creează Rezervare
          </Button>
        </DialogActions>
      </Dialog>

      {/* Success/Error Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        TransitionComponent={Slide}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          variant="filled"
          sx={{
            borderRadius: 3,
            fontSize: '1rem',
            fontWeight: 500,
            minWidth: '300px',
            '& .MuiAlert-icon': {
              fontSize: '1.5rem',
            },
            '& .MuiAlert-action': {
              paddingLeft: 2,
            },
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Empty State */}
      {reservations.length === 0 && (
        <Paper
          sx={{
            textAlign: 'center',
            py: 8,
            background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
            borderRadius: 4,
            mt: 4,
          }}
        >
          <EventNote sx={{ fontSize: 120, color: 'primary.light', mb: 3, opacity: 0.5 }} />
          <Typography variant="h4" color="text.primary" fontWeight="bold" gutterBottom>
            Nu sunt rezervări disponibile
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 400, mx: 'auto' }}>
            Adaugă prima rezervare pentru a începe să gestionezi contractele și să vezi veniturile în timp real
          </Typography>
          <Button
            variant="contained"
            size="large"
            startIcon={<Add />}
            onClick={handleOpenDialog}
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: 3,
              textTransform: 'none',
              px: 6,
              py: 1.5,
              fontSize: '1.1rem',
              fontWeight: 600,
              '&:hover': {
                background: 'linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)',
                transform: 'translateY(-2px)',
                boxShadow: '0 8px 25px rgba(102, 126, 234, 0.4)',
              },
            }}
          >
            Adaugă Prima Rezervare
          </Button>
        </Paper>
      )}
    </Box>
  );
};

export default Reservations; 