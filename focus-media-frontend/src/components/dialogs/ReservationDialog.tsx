import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Divider,
  Alert,
  Chip,
  Card,
  CardContent,
  Grid,
  RadioGroup,
  Radio,
} from '@mui/material';
import {
  BookmarkAdd,
  Euro,
  Business,
  Schedule,
  Info,
  CalendarToday,
  AccessTime,
} from '@mui/icons-material';
import { LocationWithDetails, reservationsAPI, clientsAPI } from '../../services/api';

// Using imported LocationWithDetails interface

interface Client {
  id: number;
  nume: string;
  nume_client?: string;
  nume_firma?: string;
  email?: string;
  telefon?: string;
}

interface BillingCompany {
  id: number;
  nume: string;
  cui?: string;
}

interface ReservationFormData {
  clientId: string;
  billingCompanyId: string;
  dataStart: string;
  dataEnd: string;
  tipRezervare: 'standard' | 'prioritar' | 'opțional';
  suma: number;
  observatii: string;
  campanie: string;
  contactPerson: string;
  emailContact: string;
  telefonContact: string;
  durataPrelungire: number; // days
  confirmarePanaLa: string;
  detaliiSpeciale: string;
}

interface ReservationDialogProps {
  open: boolean;
  onClose: () => void;
  location: LocationWithDetails | null;
  clients: Client[];
  billingCompanies: BillingCompany[];
  onSubmit: (formData: ReservationFormData) => void;
  loading?: boolean;
}

const ReservationDialog: React.FC<ReservationDialogProps> = ({
  open,
  onClose,
  location,
  clients,
  billingCompanies,
  onSubmit,
  loading = false,
}) => {
  const [formData, setFormData] = useState<ReservationFormData>({
    clientId: '',
    billingCompanyId: '',
    dataStart: '',
    dataEnd: '',
    tipRezervare: 'standard',
    suma: 0,
    observatii: '',
    campanie: '',
    contactPerson: '',
    emailContact: '',
    telefonContact: '',
    durataPrelungire: 7,
    confirmarePanaLa: '',
    detaliiSpeciale: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      const today = new Date();
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const confirmationDate = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);
      
      setFormData({
        clientId: '',
        billingCompanyId: '',
        dataStart: today.toISOString().split('T')[0],
        dataEnd: nextWeek.toISOString().split('T')[0],
        tipRezervare: 'standard',
        suma: location?.pretRatecard || location?.pret || 0,
        observatii: '',
        campanie: '',
        contactPerson: '',
        emailContact: '',
        telefonContact: '',
        durataPrelungire: 7,
        confirmarePanaLa: confirmationDate.toISOString().split('T')[0],
        detaliiSpeciale: '',
      });
      setErrors({});
      setSelectedClient(null);
    }
  }, [open, location]);

  // Update contact info when client changes
  useEffect(() => {
    if (formData.clientId) {
      const client = clients.find(c => c.id.toString() === formData.clientId);
      if (client) {
        setSelectedClient(client);
        setFormData(prev => ({
          ...prev,
          contactPerson: client.nume || client.nume_client || '',
          emailContact: client.email || '',
          telefonContact: client.telefon || '',
        }));
      }
    }
  }, [formData.clientId, clients]);

  const handleInputChange = (field: keyof ReservationFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.clientId) {
      newErrors.clientId = 'Clientul este obligatoriu';
    }
    if (!formData.dataStart) {
      newErrors.dataStart = 'Data de început este obligatorie';
    }
    if (!formData.dataEnd) {
      newErrors.dataEnd = 'Data de sfârșit este obligatorie';
    }
    if (formData.dataStart && formData.dataEnd && formData.dataStart >= formData.dataEnd) {
      newErrors.dataEnd = 'Data de sfârșit trebuie să fie după data de început';
    }
    if (!formData.confirmarePanaLa) {
      newErrors.confirmarePanaLa = 'Data limită de confirmare este obligatorie';
    }
    if (formData.suma <= 0) {
      newErrors.suma = 'Suma rezervării trebuie să fie mai mare ca 0';
    }
    if (!formData.campanie.trim()) {
      newErrors.campanie = 'Numele campaniei este obligatoriu';
    }
    if (!formData.contactPerson.trim()) {
      newErrors.contactPerson = 'Persoana de contact este obligatorie';
    }
    if (!formData.emailContact.trim()) {
      newErrors.emailContact = 'Email-ul de contact este obligatoriu';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.emailContact)) {
      newErrors.emailContact = 'Format email invalid';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  // Calculate reservation duration in days
  const calculateDuration = (start: string, end: string) => {
    if (!start || !end) return 0;
    const startDate = new Date(start);
    const endDate = new Date(end);
    return Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  };

  // Calculate total cost including reservation fee
  const duration = calculateDuration(formData.dataStart, formData.dataEnd);
  const reservationFeePercent = formData.tipRezervare === 'prioritar' ? 20 : formData.tipRezervare === 'opțional' ? 5 : 10;
  const reservationFee = (formData.suma * reservationFeePercent) / 100;
  const totalCost = formData.suma + reservationFee;

  const getReservationTypeInfo = (type: string) => {
    switch (type) {
      case 'prioritar':
        return {
          color: 'error' as const,
          description: 'Rezervare cu prioritate maximă - 20% taxă de rezervare',
          benefits: ['Prioritate la confirmare', 'Garanție locație', 'Suport dedicat']
        };
      case 'opțional':
        return {
          color: 'warning' as const,
          description: 'Rezervare opțională - 5% taxă de rezervare',
          benefits: ['Flexibilitate maximă', 'Posibilitate anulare', 'Taxă redusă']
        };
      default:
        return {
          color: 'info' as const,
          description: 'Rezervare standard - 10% taxă de rezervare',
          benefits: ['Rezervare sigură', 'Perioada garantată', 'Cost echilibrat']
        };
    }
  };

  const reservationTypeInfo = getReservationTypeInfo(formData.tipRezervare);

  if (!location) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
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
          <BookmarkAdd sx={{ color: 'warning.main' }} />
          <Typography variant="h5" fontWeight="bold">
            Rezervare Locație: {location.nume}
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 4 }}>
        {/* Location Info Card */}
        <Card sx={{ mb: 3, bgcolor: 'grey.50' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Detalii Locație
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="body2"><strong>Adresă:</strong> {location.adresa}</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="body2"><strong>Capacitate:</strong> {location.capacitate} mp</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="body2"><strong>Preț Ratecard:</strong> {location.pretRatecard || location.pret} EUR</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Chip 
                  label={location.status} 
                  color={location.status === 'disponibil' ? 'success' : 'warning'} 
                  size="small" 
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' }, gap: 4 }}>
          {/* Main Form */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
            {/* Client Selection */}
            <FormControl fullWidth error={!!errors.clientId}>
              <InputLabel>Client *</InputLabel>
              <Select
                value={formData.clientId}
                onChange={(e) => handleInputChange('clientId', e.target.value)}
                label="Client *"
              >
                {clients.map((client) => (
                  <MenuItem key={client.id} value={client.id}>
                    {client.nume || client.nume_client || client.nume_firma}
                  </MenuItem>
                ))}
              </Select>
              {errors.clientId && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
                  {errors.clientId}
                </Typography>
              )}
            </FormControl>

            {/* Billing Company */}
            <FormControl fullWidth>
              <InputLabel>Firmă de Facturare</InputLabel>
              <Select
                value={formData.billingCompanyId}
                onChange={(e) => handleInputChange('billingCompanyId', e.target.value)}
                label="Firmă de Facturare"
              >
                <MenuItem value="">Fără firmă</MenuItem>
                {billingCompanies.map((company) => (
                  <MenuItem key={company.id} value={company.id}>
                    {company.nume}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Campaign Name */}
            <TextField
              fullWidth
              label="Numele Campaniei *"
              value={formData.campanie}
              onChange={(e) => handleInputChange('campanie', e.target.value)}
              error={!!errors.campanie}
              helperText={errors.campanie}
              placeholder="Ex: Campanie Crăciun 2024"
              sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
            />

            {/* Dates */}
            <TextField
              fullWidth
              label="Data Început *"
              type="date"
              value={formData.dataStart}
              onChange={(e) => handleInputChange('dataStart', e.target.value)}
              InputLabelProps={{ shrink: true }}
              error={!!errors.dataStart}
              helperText={errors.dataStart}
            />

            <TextField
              fullWidth
              label="Data Sfârșit *"
              type="date"
              value={formData.dataEnd}
              onChange={(e) => handleInputChange('dataEnd', e.target.value)}
              InputLabelProps={{ shrink: true }}
              error={!!errors.dataEnd}
              helperText={errors.dataEnd}
            />

            {/* Confirmation Deadline */}
            <TextField
              fullWidth
              label="Confirmare până la *"
              type="date"
              value={formData.confirmarePanaLa}
              onChange={(e) => handleInputChange('confirmarePanaLa', e.target.value)}
              InputLabelProps={{ shrink: true }}
              error={!!errors.confirmarePanaLa}
              helperText={errors.confirmarePanaLa || 'Data limită pentru confirmarea rezervării'}
            />

            {/* Extension Duration */}
            <TextField
              fullWidth
              label="Durată Prelungire (zile)"
              type="number"
              value={formData.durataPrelungire}
              onChange={(e) => handleInputChange('durataPrelungire', Number(e.target.value))}
              helperText="Câte zile se poate prelungi automat rezervarea"
              InputProps={{
                inputProps: { min: 1, max: 30 }
              }}
            />

            {/* Reservation Amount */}
            <TextField
              fullWidth
              label="Suma Rezervării (EUR) *"
              type="number"
              value={formData.suma}
              onChange={(e) => handleInputChange('suma', Number(e.target.value))}
              error={!!errors.suma}
              helperText={errors.suma}
              InputProps={{
                startAdornment: <Euro sx={{ color: 'primary.main', mr: 1 }} />,
              }}
              sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
            />

            {/* Contact Information */}
            <Typography variant="h6" sx={{ gridColumn: '1 / -1', mt: 2, mb: 1 }}>
              Informații Contact
            </Typography>

            <TextField
              fullWidth
              label="Persoana de Contact *"
              value={formData.contactPerson}
              onChange={(e) => handleInputChange('contactPerson', e.target.value)}
              error={!!errors.contactPerson}
              helperText={errors.contactPerson}
            />

            <TextField
              fullWidth
              label="Telefon Contact"
              value={formData.telefonContact}
              onChange={(e) => handleInputChange('telefonContact', e.target.value)}
            />

            <TextField
              fullWidth
              label="Email Contact *"
              type="email"
              value={formData.emailContact}
              onChange={(e) => handleInputChange('emailContact', e.target.value)}
              error={!!errors.emailContact}
              helperText={errors.emailContact}
              sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
            />

            {/* Notes */}
            <TextField
              fullWidth
              label="Observații"
              multiline
              rows={2}
              value={formData.observatii}
              onChange={(e) => handleInputChange('observatii', e.target.value)}
              placeholder="Observații generale pentru rezervare..."
              sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
            />

            <TextField
              fullWidth
              label="Detalii Speciale"
              multiline
              rows={2}
              value={formData.detaliiSpeciale}
              onChange={(e) => handleInputChange('detaliiSpeciale', e.target.value)}
              placeholder="Cerințe speciale, condiții particulare..."
              sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
            />
          </Box>

          {/* Sidebar - Reservation Type & Summary */}
          <Box>
            {/* Reservation Type */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Tip Rezervare
                </Typography>
                <FormControl component="fieldset">
                  <RadioGroup
                    value={formData.tipRezervare}
                    onChange={(e) => handleInputChange('tipRezervare', e.target.value)}
                  >
                    <FormControlLabel 
                      value="standard" 
                      control={<Radio />} 
                      label="Standard (10%)" 
                    />
                    <FormControlLabel 
                      value="prioritar" 
                      control={<Radio />} 
                      label="Prioritar (20%)" 
                    />
                    <FormControlLabel 
                      value="opțional" 
                      control={<Radio />} 
                      label="Opțional (5%)" 
                    />
                  </RadioGroup>
                </FormControl>

                <Alert severity={reservationTypeInfo.color} sx={{ mt: 2 }}>
                  <Typography variant="body2" gutterBottom>
                    {reservationTypeInfo.description}
                  </Typography>
                  <Box component="ul" sx={{ mt: 1, pl: 2 }}>
                    {reservationTypeInfo.benefits.map((benefit, index) => (
                      <Typography component="li" variant="caption" key={index}>
                        {benefit}
                      </Typography>
                    ))}
                  </Box>
                </Alert>
              </CardContent>
            </Card>

            {/* Calculation Summary */}
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Rezumat Rezervare
                </Typography>
                
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Schedule />
                    <Typography variant="body2">
                      <strong>Durată:</strong> {duration} zile
                    </Typography>
                  </Box>
                  
                  <Typography variant="body2">
                    <strong>Suma de bază:</strong> {formData.suma.toFixed(2)} EUR
                  </Typography>
                  
                  <Typography variant="body2">
                    <strong>Taxă rezervare ({reservationFeePercent}%):</strong> {reservationFee.toFixed(2)} EUR
                  </Typography>
                  
                  <Divider sx={{ my: 1 }} />
                  
                  <Typography variant="h6" fontWeight="bold" color="primary.main">
                    Total: {totalCost.toFixed(2)} EUR
                  </Typography>
                </Box>

                <Alert severity="info" sx={{ mt: 2 }}>
                  <Typography variant="caption">
                    Rezervarea va fi activă până la data de confirmare. 
                    După confirmare, suma va fi dedusă din factura finală.
                  </Typography>
                </Alert>
              </CardContent>
            </Card>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose} disabled={loading}>
          Anulează
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading || totalCost <= 0}
          sx={{
            background: 'linear-gradient(45deg, #f39c12, #e67e22)',
          }}
        >
          {loading ? 'Se procesează...' : 'Confirmă Rezervarea'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ReservationDialog;
