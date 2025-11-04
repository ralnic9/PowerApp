import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Typography,
  Alert,
  Card,
  CardContent,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Divider,
  Grid,
  FormControlLabel,
  Checkbox,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Paper,
} from '@mui/material';
import {
  Warning,
  Add,
  Edit,
  Delete,
  Build,
  BrokenImage,
  Cloud,
  Engineering,
  MoreHoriz,
  ExpandMore,
  Schedule,
  CheckCircle,
  Euro,
  Notifications,
  History,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { LocationDowntime, locationDowntimeAPI } from '../../services/api';
import { format, differenceInDays } from 'date-fns';
import { ro } from 'date-fns/locale';

interface LocationDowntimeDialogProps {
  open: boolean;
  onClose: () => void;
  locationId: number;
  locationName: string;
  onDowntimeUpdate?: () => void;
}

interface DowntimeFormData {
  start_date: Date | null;
  end_date: Date | null;
  reason: 'maintenance' | 'material_broken' | 'technical_issue' | 'weather' | 'other';
  description: string;
  estimated_resolution_date: Date | null;
  cost_impact: number;
  client_notified: boolean;
}

const reasonIcons = {
  maintenance: <Engineering />,
  material_broken: <BrokenImage />,
  technical_issue: <Build />,
  weather: <Cloud />,
  other: <MoreHoriz />,
};

const reasonLabels = {
  maintenance: 'Mentenanță',
  material_broken: 'Material deteriorat',
  technical_issue: 'Problemă tehnică',
  weather: 'Condiții meteorologice',
  other: 'Altele',
};

const LocationDowntimeDialog: React.FC<LocationDowntimeDialogProps> = ({
  open,
  onClose,
  locationId,
  locationName,
  onDowntimeUpdate,
}) => {
  const [downtimes, setDowntimes] = useState<LocationDowntime[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDowntime, setEditingDowntime] = useState<LocationDowntime | null>(null);
  
  const [formData, setFormData] = useState<DowntimeFormData>({
    start_date: new Date(),
    end_date: null,
    reason: 'maintenance',
    description: '',
    estimated_resolution_date: null,
    cost_impact: 0,
    client_notified: false,
  });

  useEffect(() => {
    if (open && locationId) {
      loadDowntimes();
    }
  }, [open, locationId]);

  const loadDowntimes = async () => {
    try {
      setLoading(true);
      const data = await locationDowntimeAPI.getAll(locationId);
      setDowntimes(data);
    } catch (err) {
      setError('Eroare la încărcarea datelor de nefuncționare');
      console.error('Error loading downtimes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.start_date || !formData.description.trim()) {
      setError('Data de început și descrierea sunt obligatorii');
      return;
    }

    try {
      setLoading(true);
      
      const submissionData = {
        location_id: locationId,
        start_date: format(formData.start_date, 'yyyy-MM-dd'),
        end_date: formData.end_date ? format(formData.end_date, 'yyyy-MM-dd') : undefined,
        reason: formData.reason,
        description: formData.description,
        estimated_resolution_date: formData.estimated_resolution_date ? 
          format(formData.estimated_resolution_date, 'yyyy-MM-dd') : undefined,
        cost_impact: formData.cost_impact,
        client_notified: formData.client_notified,
      };

      if (editingDowntime) {
        await locationDowntimeAPI.update(editingDowntime.id, submissionData);
      } else {
        await locationDowntimeAPI.create(submissionData);
      }

      await loadDowntimes();
      resetForm();
      onDowntimeUpdate?.();
      setError('');
    } catch (err) {
      setError('Eroare la salvarea datelor');
      console.error('Error saving downtime:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (downtime: LocationDowntime) => {
    try {
      setLoading(true);
      await locationDowntimeAPI.update(downtime.id, {
        end_date: format(new Date(), 'yyyy-MM-dd'),
        status: 'resolved',
      });
      await loadDowntimes();
      onDowntimeUpdate?.();
    } catch (err) {
      setError('Eroare la marcarea ca rezolvată');
      console.error('Error resolving downtime:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (downtime: LocationDowntime) => {
    if (!window.confirm('Sigur vrei să ștergi această înregistrare?')) {
      return;
    }

    try {
      setLoading(true);
      await locationDowntimeAPI.delete(downtime.id);
      await loadDowntimes();
      onDowntimeUpdate?.();
    } catch (err) {
      setError('Eroare la ștergerea înregistrării');
      console.error('Error deleting downtime:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (downtime: LocationDowntime) => {
    setEditingDowntime(downtime);
    setFormData({
      start_date: new Date(downtime.start_date),
      end_date: downtime.end_date ? new Date(downtime.end_date) : null,
      reason: downtime.reason,
      description: downtime.description,
      estimated_resolution_date: downtime.estimated_resolution_date ? 
        new Date(downtime.estimated_resolution_date) : null,
      cost_impact: downtime.cost_impact,
      client_notified: downtime.client_notified,
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setFormData({
      start_date: new Date(),
      end_date: null,
      reason: 'maintenance',
      description: '',
      estimated_resolution_date: null,
      cost_impact: 0,
      client_notified: false,
    });
    setEditingDowntime(null);
    setShowAddForm(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'error';
      case 'resolved': return 'success';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <Schedule />;
      case 'resolved': return <CheckCircle />;
      default: return <Warning />;
    }
  };

  const calculateDuration = (startDate: string, endDate?: string) => {
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date();
    return differenceInDays(end, start);
  };

  const totalCostImpact = downtimes.reduce((sum, dt) => sum + dt.cost_impact, 0);
  const activeDowntimes = downtimes.filter(dt => dt.status === 'active');

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ro}>
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 4, maxHeight: '90vh' }
        }}
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          gap: 2,
        }}>
          <Warning />
          Managementul Nefuncționării - {locationName}
        </DialogTitle>

        <DialogContent sx={{ p: 3 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {/* Summary Cards */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'error.light', color: 'white' }}>
                <Typography variant="h4" fontWeight="bold">
                  {activeDowntimes.length}
                </Typography>
                <Typography variant="body2">
                  Probleme Active
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'warning.light', color: 'white' }}>
                <Typography variant="h4" fontWeight="bold">
                  {downtimes.length}
                </Typography>
                <Typography variant="body2">
                  Total Înregistrări
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'info.light', color: 'white' }}>
                <Typography variant="h4" fontWeight="bold">
                  {totalCostImpact.toFixed(0)} €
                </Typography>
                <Typography variant="body2">
                  Impact Cost Total
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* Add/Edit Form */}
          <Accordion expanded={showAddForm} onChange={() => setShowAddForm(!showAddForm)}>
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Add />
                <Typography variant="h6">
                  {editingDowntime ? 'Editează Nefuncționarea' : 'Raportează Nefuncționare'}
                </Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <DatePicker
                    label="Data început"
                    value={formData.start_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, start_date: date }))}
                    slotProps={{
                      textField: { fullWidth: true }
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <DatePicker
                    label="Data sfârșit (opțional)"
                    value={formData.end_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, end_date: date }))}
                    slotProps={{
                      textField: { fullWidth: true }
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Motiv</InputLabel>
                    <Select
                      value={formData.reason}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        reason: e.target.value as DowntimeFormData['reason']
                      }))}
                      label="Motiv"
                    >
                      {Object.entries(reasonLabels).map(([value, label]) => (
                        <MenuItem key={value} value={value}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {reasonIcons[value as keyof typeof reasonIcons]}
                            {label}
                          </Box>
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <DatePicker
                    label="Data estimată rezolvare"
                    value={formData.estimated_resolution_date}
                    onChange={(date) => setFormData(prev => ({ 
                      ...prev, 
                      estimated_resolution_date: date 
                    }))}
                    slotProps={{
                      textField: { fullWidth: true }
                    }}
                  />
                </Grid>
                <Grid size={12}>
                  <TextField
                    label="Descriere detaliată"
                    multiline
                    rows={3}
                    fullWidth
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      description: e.target.value 
                    }))}
                    placeholder="Descrie problema și pașii întreprinși..."
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Impact cost (EUR)"
                    type="number"
                    fullWidth
                    value={formData.cost_impact}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      cost_impact: Number(e.target.value) 
                    }))}
                    InputProps={{
                      startAdornment: <Euro sx={{ mr: 1, color: 'text.secondary' }} />,
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={formData.client_notified}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          client_notified: e.target.checked 
                        }))}
                      />
                    }
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Notifications />
                        Client notificat
                      </Box>
                    }
                  />
                </Grid>
                <Grid size={12}>
                  <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                    <Button onClick={resetForm} disabled={loading}>
                      Anulează
                    </Button>
                    <Button
                      variant="contained"
                      onClick={handleSubmit}
                      disabled={loading}
                      sx={{ 
                        background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%)',
                      }}
                    >
                      {editingDowntime ? 'Actualizează' : 'Raportează'}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>

          {/* Downtimes List */}
          <Box sx={{ mt: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <History />
              Istoric Nefuncționări
            </Typography>

            {downtimes.length === 0 ? (
              <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'grey.50' }}>
                <Typography variant="body1" color="text.secondary">
                  Nu sunt înregistrări de nefuncționare pentru această locație.
                </Typography>
              </Paper>
            ) : (
              <List>
                {downtimes.map((downtime, index) => (
                  <React.Fragment key={downtime.id}>
                    <ListItem alignItems="flex-start">
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                            {reasonIcons[downtime.reason]}
                            <Typography variant="subtitle1" fontWeight={600}>
                              {reasonLabels[downtime.reason]}
                            </Typography>
                            <Chip
                              icon={getStatusIcon(downtime.status)}
                              label={downtime.status === 'active' ? 'Activ' : 'Rezolvat'}
                              color={getStatusColor(downtime.status) as any}
                              size="small"
                            />
                            {downtime.client_notified && (
                              <Chip
                                icon={<Notifications />}
                                label="Client notificat"
                                size="small"
                                variant="outlined"
                              />
                            )}
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2" paragraph>
                              {downtime.description}
                            </Typography>
                            <Grid container spacing={2} sx={{ mt: 1 }}>
                              <Grid size={{ xs: 12, sm: 6 }}>
                                <Typography variant="caption" color="text.secondary">
                                  <strong>Început:</strong> {format(new Date(downtime.start_date), 'dd MMM yyyy', { locale: ro })}
                                </Typography>
                              </Grid>
                              {downtime.end_date && (
                                <Grid size={{ xs: 12, sm: 6 }}>
                                  <Typography variant="caption" color="text.secondary">
                                    <strong>Sfârșit:</strong> {format(new Date(downtime.end_date), 'dd MMM yyyy', { locale: ro })}
                                  </Typography>
                                </Grid>
                              )}
                              <Grid size={{ xs: 12, sm: 6 }}>
                                <Typography variant="caption" color="text.secondary">
                                  <strong>Durată:</strong> {calculateDuration(downtime.start_date, downtime.end_date)} zile
                                </Typography>
                              </Grid>
                              {downtime.cost_impact > 0 && (
                                <Grid size={{ xs: 12, sm: 6 }}>
                                  <Typography variant="caption" color="text.secondary">
                                    <strong>Impact cost:</strong> {downtime.cost_impact} EUR
                                  </Typography>
                                </Grid>
                              )}
                              {downtime.estimated_resolution_date && (
                                <Grid size={12}>
                                  <Typography variant="caption" color="text.secondary">
                                    <strong>Rezolvare estimată:</strong> {format(new Date(downtime.estimated_resolution_date), 'dd MMM yyyy', { locale: ro })}
                                  </Typography>
                                </Grid>
                              )}
                            </Grid>
                          </Box>
                        }
                      />
                      <ListItemSecondaryAction>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {downtime.status === 'active' && (
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              onClick={() => handleResolve(downtime)}
                              disabled={loading}
                            >
                              Marchează Rezolvat
                            </Button>
                          )}
                          <IconButton
                            onClick={() => handleEdit(downtime)}
                            disabled={loading}
                            size="small"
                          >
                            <Edit />
                          </IconButton>
                          <IconButton
                            onClick={() => handleDelete(downtime)}
                            disabled={loading}
                            size="small"
                            color="error"
                          >
                            <Delete />
                          </IconButton>
                        </Box>
                      </ListItemSecondaryAction>
                    </ListItem>
                    {index < downtimes.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            )}
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 3 }}>
          <Button onClick={onClose}>
            Închide
          </Button>
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
};

export default LocationDowntimeDialog;
