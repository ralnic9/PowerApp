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
} from '@mui/material';
import {
  EventAvailable,
  Euro,
} from '@mui/icons-material';
import { LocationWithDetails } from '../../services/api';

// Using imported LocationWithDetails interface

interface Client {
  id: number;
  nume: string;
  nume_client?: string;
  nume_firma?: string;
}

interface BillingCompany {
  id: number;
  nume: string;
}

interface RentalFormData {
  clientId: string;
  billingCompanyId: string;
  dataStart: string;
  dataEnd: string;
  chiriaLunara: number;
  pretDecorare: number;
  includeProduction: boolean;
  pretProductie: number;
  includeTLP: boolean;
  procentTLP: number;
  observatii: string;
}

interface RentalDialogProps {
  open: boolean;
  onClose: () => void;
  location: LocationWithDetails | null;
  clients: Client[];
  billingCompanies: BillingCompany[];
  onSubmit: (formData: RentalFormData) => void;
  loading?: boolean;
  onExportOptions?: (formData: RentalFormData) => void;
}

const RentalDialog: React.FC<RentalDialogProps> = ({
  open,
  onClose,
  location,
  clients,
  billingCompanies,
  onSubmit,
  loading = false,
  onExportOptions,
}) => {
  const [formData, setFormData] = useState<RentalFormData>({
    clientId: '',
    billingCompanyId: '',
    dataStart: '',
    dataEnd: '',
    chiriaLunara: 0,
    pretDecorare: 0,
    includeProduction: false,
    pretProductie: 0,
    includeTLP: false,
    procentTLP: 3,
    observatii: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setFormData({
        clientId: '',
        billingCompanyId: '',
        dataStart: '',
        dataEnd: '',
        chiriaLunara: location?.pret || 0,
        pretDecorare: 0,
        includeProduction: false,
        pretProductie: 0,
        includeTLP: false,
        procentTLP: 3,
        observatii: '',
      });
      setErrors({});
    }
  }, [open, location]);

  const handleInputChange = (field: keyof RentalFormData, value: any) => {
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
    if (formData.chiriaLunara <= 0) {
      newErrors.chiriaLunara = 'Chiria lunară trebuie să fie mai mare ca 0';
    }
    if (formData.includeProduction && formData.pretProductie <= 0) {
      newErrors.pretProductie = 'Prețul de producție trebuie să fie mai mare ca 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  const handleExportOptions = () => {
    if (onExportOptions) {
      onExportOptions(formData);
    }
  };

  // Calculate prorated rent
  const calculateProrate = (chiriaLunara: number, dataStart: string, dataEnd: string) => {
    if (!dataStart || !dataEnd || !Number.isFinite(chiriaLunara) || chiriaLunara <= 0) return 0;
    const start = new Date(dataStart);
    const end = new Date(dataEnd);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (!Number.isFinite(daysDiff) || daysDiff <= 0) return 0;
    const daysInMonth = 30; // Assume 30 days per month
    return (chiriaLunara * daysDiff) / daysInMonth;
  };

  // Calculate TLP
  const calculateTLP = (chiriaProrata: number, procentTLP: number) => {
    if (!Number.isFinite(chiriaProrata) || chiriaProrata <= 0) return 0;
    return (chiriaProrata * procentTLP) / 100;
  };

  const chiriaProrataRaw = calculateProrate(formData.chiriaLunara, formData.dataStart, formData.dataEnd);
  const chiriaProrata = Number.isFinite(chiriaProrataRaw) ? parseFloat(chiriaProrataRaw.toFixed(2)) : 0;
  const tlpAmountRaw = formData.includeTLP ? calculateTLP(chiriaProrata, formData.procentTLP) : 0;
  const tlpAmount = Number.isFinite(tlpAmountRaw) ? parseFloat(tlpAmountRaw.toFixed(2)) : 0;
  const decorCost = Number.isFinite(formData.pretDecorare) ? formData.pretDecorare : 0;
  const prodCost = formData.includeProduction && Number.isFinite(formData.pretProductie) ? formData.pretProductie : 0;
  const totalAmountRaw = chiriaProrata + decorCost + prodCost + tlpAmount;
  const totalAmount = Number.isFinite(totalAmountRaw) ? parseFloat(totalAmountRaw.toFixed(2)) : 0;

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
          <EventAvailable sx={{ color: 'primary.main' }} />
          <Typography variant="h5" fontWeight="bold">
            Închiriere Locație: {location.nume}
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 4 }}>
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

          {/* Start Date */}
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

          {/* End Date */}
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

          {/* Monthly Rent */}
          <TextField
            fullWidth
            label="Chiria Lunară (EUR) *"
            type="number"
            value={formData.chiriaLunara}
            onChange={(e) => handleInputChange('chiriaLunara', Number(e.target.value))}
            error={!!errors.chiriaLunara}
            helperText={errors.chiriaLunara}
            InputProps={{
              startAdornment: <Euro sx={{ color: 'primary.main', mr: 1 }} />,
            }}
          />

          {/* Decoration Cost */}
          <TextField
            fullWidth
            label="Preț Decorare (EUR)"
            type="number"
            value={formData.pretDecorare}
            onChange={(e) => handleInputChange('pretDecorare', Number(e.target.value))}
            InputProps={{
              startAdornment: <Euro sx={{ color: 'primary.main', mr: 1 }} />,
            }}
          />

          {/* Production Checkbox */}
          <Box sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.includeProduction}
                  onChange={(e) => handleInputChange('includeProduction', e.target.checked)}
                />
              }
              label="Include costuri de producție"
            />
          </Box>

          {/* Production Cost */}
          {formData.includeProduction && (
            <TextField
              fullWidth
              label="Preț Producție (EUR) *"
              type="number"
              value={formData.pretProductie}
              onChange={(e) => handleInputChange('pretProductie', Number(e.target.value))}
              error={!!errors.pretProductie}
              helperText={errors.pretProductie}
              InputProps={{
                startAdornment: <Euro sx={{ color: 'primary.main', mr: 1 }} />,
              }}
              sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
            />
          )}

          {/* TLP Checkbox */}
          <Box sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.includeTLP}
                  onChange={(e) => handleInputChange('includeTLP', e.target.checked)}
                />
              }
              label="Include TLP (Taxa pe Lucrări Publicitare)"
            />
          </Box>

          {/* TLP Percentage */}
          {formData.includeTLP && (
            <TextField
              fullWidth
              label="Procent TLP (%)"
              type="number"
              value={formData.procentTLP}
              onChange={(e) => handleInputChange('procentTLP', Number(e.target.value))}
              InputProps={{
                inputProps: { min: 0, max: 100, step: 0.1 }
              }}
              sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
            />
          )}

          {/* Notes */}
          <TextField
            fullWidth
            label="Observații"
            multiline
            rows={3}
            value={formData.observatii}
            onChange={(e) => handleInputChange('observatii', e.target.value)}
            placeholder="Observații suplimentare pentru închiriere..."
            sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
          />
        </Box>

        <Divider sx={{ my: 3 }} />

        {/* Calculation Summary */}
        <Box
          sx={{
            p: 3,
            backgroundColor: 'rgba(102, 126, 234, 0.05)',
            borderRadius: 3,
            border: '1px solid rgba(102, 126, 234, 0.2)',
          }}
        >
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            Rezumat Calcule
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
            <Typography variant="body1">
              <strong>Chiria pro-rata:</strong> {chiriaProrata.toFixed(2)} EUR
            </Typography>
            <Typography variant="body1">
              <strong>Decorare:</strong> {formData.pretDecorare.toFixed(2)} EUR
            </Typography>
            {formData.includeProduction && (
              <Typography variant="body1">
                <strong>Producție:</strong> {formData.pretProductie.toFixed(2)} EUR
              </Typography>
            )}
            {formData.includeTLP && (
              <Typography variant="body1">
                <strong>TLP ({formData.procentTLP}%):</strong> {tlpAmount.toFixed(2)} EUR
              </Typography>
            )}
            <Typography variant="h6" fontWeight="bold" sx={{ gridColumn: '1 / -1', mt: 1, pt: 1, borderTop: '1px solid rgba(0,0,0,0.1)' }}>
              Total: {totalAmount.toFixed(2)} EUR
            </Typography>
          </Box>
        </Box>

        <Alert severity={totalAmount > 0 ? 'info' : 'warning'} sx={{ mt: 2 }}>
          {totalAmount > 0
            ? `Închirierea va genera o factură de ${totalAmount.toFixed(2)} EUR pentru perioada selectată.`
            : 'Completează toate câmpurile obligatorii pentru a calcula totalul.'}
        </Alert>
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose} disabled={loading}>
          Anulează
        </Button>
        {onExportOptions && (
          <Button
            variant="outlined"
            onClick={handleExportOptions}
            disabled={loading}
          >
            Exportă Oferta
          </Button>
        )}
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading || totalAmount <= 0}
          sx={{
            background: 'linear-gradient(45deg, #667eea, #764ba2)',
          }}
        >
          {loading ? 'Se procesează...' : 'Confirmă Închirierea'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RentalDialog;
