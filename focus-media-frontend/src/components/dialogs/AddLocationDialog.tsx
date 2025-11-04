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
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Add,
  Edit,
  CloudUpload,
  LocationOn,
  Euro,
} from '@mui/icons-material';
import { LocationWithDetails, locationGroupsAPI, LocationGroup } from '../../services/api';

interface AddLocationFormData {
  nume: string;
  oras: string;
  judet: string;
  adresa: string;
  gps: string;
  cod: string;
  dimensiune: string;
  linkFoto: string;
  iluminare: boolean;
  pretRatecard: number;
  pretVanzare: number;
  pretFlotant: number;
  suprafata: number;
  capacitate: number;
  fata: 'A' | 'B';
  esteMobila: boolean;
  grup: string;
  material: string;
  tipSuport: string;
  costuri: boolean;
  costuriAsociate: number;
  observatii: string;
  status: string;
  pret: number;
}

// Using imported LocationWithDetails interface from api.ts

interface AddLocationDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (formData: AddLocationFormData, isEditing: boolean) => void;
  onImageUpload: (file: File) => Promise<string>;
  editingLocation?: LocationWithDetails | null;
  loading?: boolean;
  uploadingImage?: boolean;
}

const AddLocationDialog: React.FC<AddLocationDialogProps> = ({
  open,
  onClose,
  onSubmit,
  onImageUpload,
  editingLocation,
  loading = false,
  uploadingImage = false,
}) => {
  const [formData, setFormData] = useState<AddLocationFormData>({
    nume: '',
    oras: '',
    judet: '',
    adresa: '',
    gps: '',
    cod: '',
    dimensiune: '',
    linkFoto: '',
    iluminare: false,
    pretRatecard: 0,
    pretVanzare: 0,
    pretFlotant: 0,
    suprafata: 0,
    capacitate: 0,
    fata: 'A',
    esteMobila: false,
    grup: '',
    material: 'Blockout',
    tipSuport: '',
    costuri: false,
    costuriAsociate: 0,
    observatii: '',
    status: 'disponibil',
    pret: 0,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [locationGroups, setLocationGroups] = useState<LocationGroup[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);

  const isEditing = !!editingLocation;

  // Load location groups when dialog opens
  useEffect(() => {
    if (open) {
      loadLocationGroups();
    }
  }, [open]);

  const loadLocationGroups = async () => {
    try {
      setLoadingGroups(true);
      console.log('🔄 Loading location groups for edit dialog...');
      const groups = await locationGroupsAPI.getAll();
      console.log('📊 Groups loaded for edit dialog:', groups, 'Type:', typeof groups, 'Is Array:', Array.isArray(groups));
      setLocationGroups(Array.isArray(groups) ? groups : []);
    } catch (error) {
      console.error('❌ Error loading location groups:', error);
      setLocationGroups([]);
    } finally {
      setLoadingGroups(false);
    }
  };

  // Reset form when dialog opens or editing location changes
  useEffect(() => {
    if (open) {
      if (editingLocation) {
        setFormData({
          nume: '', // Nu folosim numele existent pentru a evita propagarea valorilor corupte
          oras: editingLocation.oras || '',
          judet: editingLocation.judet || '',
          adresa: '', // Nu folosim adresa existentă pentru a evita propagarea valorilor corupte
          gps: editingLocation.gps || '',
          cod: editingLocation.cod || '',
          dimensiune: editingLocation.dimensiune || '',
          linkFoto: editingLocation.linkFoto || '',
          iluminare: editingLocation.iluminare || false,
          pretRatecard: editingLocation.pretRatecard || 0,
          pretVanzare: editingLocation.pretVanzare || 0,
          pretFlotant: editingLocation.pretFlotant || 0,
          suprafata: editingLocation.suprafata || 0,
          capacitate: editingLocation.capacitate || 0,
          fata: editingLocation.fata || 'A',
          esteMobila: editingLocation.esteMobila || false,
          grup: editingLocation.grup || '',
          material: editingLocation.material || 'Blockout',
          tipSuport: editingLocation.tipSuport || '',
          costuri: editingLocation.costuri || false,
          costuriAsociate: editingLocation.costuriDecorare || 0,
          observatii: editingLocation.observatii || editingLocation.descriere || '',
          status: editingLocation.status || 'disponibil',
          pret: editingLocation.pret || editingLocation.pretRatecard || 0,
        });
      } else {
        setFormData({
          nume: '',
          oras: '',
          judet: '',
          adresa: '',
          gps: '',
          cod: '',
          dimensiune: '',
          linkFoto: '',
          iluminare: false,
          pretRatecard: 0,
          pretVanzare: 0,
          pretFlotant: 0,
          suprafata: 0,
          capacitate: 0,
          fata: 'A',
          esteMobila: false,
          grup: '',
          material: 'Blockout',
          tipSuport: '',
          costuri: false,
          costuriAsociate: 0,
          observatii: '',
          status: 'disponibil',
          pret: 0,
        });
      }
      setErrors({});
      setSelectedFile(null);
    }
  }, [open, editingLocation]);

  const handleInputChange = (field: keyof AddLocationFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      try {
        const imageUrl = await onImageUpload(file);
        handleInputChange('linkFoto', imageUrl);
      } catch (error) {
        console.error('Error uploading image:', error);
        setErrors(prev => ({ ...prev, linkFoto: 'Eroare la încărcarea imaginii' }));
      }
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.nume.trim()) {
      newErrors.nume = 'Numele este obligatoriu';
    }
    if (!formData.adresa.trim()) {
      newErrors.adresa = 'Adresa este obligatorie';
    }
    if (!formData.oras.trim()) {
      newErrors.oras = 'Orașul este obligatoriu';
    }
    if (!formData.judet.trim()) {
      newErrors.judet = 'Județul este obligatoriu';
    }
    if (formData.suprafata <= 0) {
      newErrors.suprafata = 'Suprafața trebuie să fie mai mare ca 0';
    }
    if (formData.gps && !/^-?\d+\.?\d*,-?\d+\.?\d*$/.test(formData.gps)) {
      newErrors.gps = 'Coordonatele GPS trebuie să fie în format: lat,lng (ex: 44.4267,26.1025)';
    }
    if (formData.costuri && formData.costuriAsociate <= 0) {
      newErrors.costuriAsociate = 'Costurile asociate trebuie să fie mai mari ca 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      onSubmit(formData, isEditing);
    }
  };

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
          {isEditing ? <Edit sx={{ color: 'primary.main' }} /> : <Add sx={{ color: 'primary.main' }} />}
          <Typography variant="h5" fontWeight="bold">
            {isEditing ? 'Editează Locația' : 'Adaugă Locație Nouă'}
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 4 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {isEditing ? 'Modifică informațiile locației existente.' : 'Completează informațiile pentru noua locație.'}
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
          {/* Basic Information */}
          <TextField
            fullWidth
            label="Nume Locație *"
            value={formData.nume}
            onChange={(e) => handleInputChange('nume', e.target.value)}
            error={!!errors.nume}
            helperText={errors.nume}
            sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
          />

          <TextField
            fullWidth
            label="Oraș *"
            value={formData.oras}
            onChange={(e) => handleInputChange('oras', e.target.value)}
            error={!!errors.oras}
            helperText={errors.oras}
          />

          <TextField
            fullWidth
            label="Județ *"
            value={formData.judet}
            onChange={(e) => handleInputChange('judet', e.target.value)}
            error={!!errors.judet}
            helperText={errors.judet}
          />

          <TextField
            fullWidth
            label="Dimensiune"
            value={formData.dimensiune}
            onChange={(e) => handleInputChange('dimensiune', e.target.value)}
            placeholder="ex: 5x3m, 3x2m"
          />

          <TextField
            fullWidth
            label="Adresa *"
            value={formData.adresa}
            onChange={(e) => handleInputChange('adresa', e.target.value)}
            error={!!errors.adresa}
            helperText={errors.adresa}
            sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
          />

          <TextField
            fullWidth
            label="Coordonate GPS"
            value={formData.gps}
            onChange={(e) => handleInputChange('gps', e.target.value)}
            error={!!errors.gps}
            helperText={errors.gps || 'Format: latitudine,longitudine (ex: 44.4267,26.1025)'}
          />

          <TextField
            fullWidth
            label="Cod Locație"
            value={formData.cod}
            onChange={(e) => handleInputChange('cod', e.target.value)}
            placeholder="Cod intern pentru identificare"
          />

          {/* Technical Specifications */}
          <TextField
            fullWidth
            label="Suprafața (m²) *"
            type="number"
            value={formData.suprafata}
            onChange={(e) => handleInputChange('suprafata', Number(e.target.value))}
            error={!!errors.suprafata}
            helperText={errors.suprafata}
            InputProps={{
              inputProps: { min: 0, step: 0.1 }
            }}
          />

          <FormControl fullWidth>
            <InputLabel>Față</InputLabel>
            <Select
              value={formData.fata}
              onChange={(e) => handleInputChange('fata', e.target.value)}
              label="Față"
            >
              <MenuItem value="A">Fața A</MenuItem>
              <MenuItem value="B">Fața B</MenuItem>
            </Select>
          </FormControl>

          <TextField
            fullWidth
            label="Material"
            value={formData.material}
            onChange={(e) => handleInputChange('material', e.target.value)}
          />

          <TextField
            fullWidth
            label="Tip Suport"
            value={formData.tipSuport}
            onChange={(e) => handleInputChange('tipSuport', e.target.value)}
            placeholder="ex: Metalic, Beton, etc."
          />

          <FormControl fullWidth>
            <InputLabel>Grup</InputLabel>
            <Select
              value={formData.grup}
              onChange={(e) => handleInputChange('grup', e.target.value)}
              label="Grup"
              disabled={loadingGroups}
            >
              <MenuItem value="">
                <em>Fără grup</em>
              </MenuItem>
              {locationGroups.map((group) => (
                <MenuItem key={group.name} value={group.name}>
                  {group.name} ({group.location_count} locații)
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Status</InputLabel>
            <Select
              value={formData.status}
              onChange={(e) => handleInputChange('status', e.target.value)}
              label="Status"
            >
              <MenuItem value="disponibil">Disponibil</MenuItem>
              <MenuItem value="inchiriat">Închiriat</MenuItem>
              <MenuItem value="rezervat">Rezervat</MenuItem>
            </Select>
          </FormControl>

          {/* Pricing */}
          <TextField
            fullWidth
            label="Preț Ratecard (EUR)"
            type="number"
            value={formData.pretRatecard}
            onChange={(e) => handleInputChange('pretRatecard', Number(e.target.value))}
            InputProps={{
              startAdornment: <Euro sx={{ color: 'primary.main', mr: 1 }} />,
              inputProps: { min: 0, step: 0.01 }
            }}
          />

          <TextField
            fullWidth
            label="Preț Vânzare (EUR)"
            type="number"
            value={formData.pretVanzare}
            onChange={(e) => handleInputChange('pretVanzare', Number(e.target.value))}
            InputProps={{
              startAdornment: <Euro sx={{ color: 'primary.main', mr: 1 }} />,
              inputProps: { min: 0, step: 0.01 }
            }}
          />

          <TextField
            fullWidth
            label="Preț Flotant (EUR)"
            type="number"
            value={formData.pretFlotant}
            onChange={(e) => handleInputChange('pretFlotant', Number(e.target.value))}
            InputProps={{
              startAdornment: <Euro sx={{ color: 'primary.main', mr: 1 }} />,
              inputProps: { min: 0, step: 0.01 }
            }}
          />

          {/* Checkboxes */}
          <Box sx={{ gridColumn: { xs: '1', md: '1 / -1' }, display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.iluminare}
                  onChange={(e) => handleInputChange('iluminare', e.target.checked)}
                />
              }
              label="Iluminare"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.esteMobila}
                  onChange={(e) => handleInputChange('esteMobila', e.target.checked)}
                />
              }
              label="Este mobilă (primește publicitară)"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.costuri}
                  onChange={(e) => handleInputChange('costuri', e.target.checked)}
                />
              }
              label="Are costuri asociate"
            />
          </Box>

          {/* Costuri Asociate - apare doar dacă este bifată casuta */}
          {formData.costuri && (
            <TextField
              fullWidth
              label="Costuri Asociate (EUR) *"
              type="number"
              value={formData.costuriAsociate}
              onChange={(e) => handleInputChange('costuriAsociate', Number(e.target.value))}
              error={!!errors.costuriAsociate}
              helperText={errors.costuriAsociate || 'Introduceți costurile asociate (ex: chirie lunară)'}
              InputProps={{
                startAdornment: <Euro sx={{ color: 'primary.main', mr: 1 }} />,
                inputProps: { min: 0, step: 0.01 }
              }}
              sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
            />
          )}

          {/* Image Upload */}
          <Box sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}>
            <Typography variant="subtitle1" gutterBottom>
              Imagine Locație
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Button
                variant="outlined"
                component="label"
                startIcon={uploadingImage ? <CircularProgress size={20} /> : <CloudUpload />}
                disabled={uploadingImage}
              >
                {uploadingImage ? 'Se încarcă...' : 'Încarcă Imagine'}
                <input
                  type="file"
                  hidden
                  accept="image/*"
                  onChange={handleFileSelect}
                  disabled={uploadingImage}
                />
              </Button>
              {selectedFile && (
                <Typography variant="body2" color="text.secondary">
                  {selectedFile.name}
                </Typography>
              )}
            </Box>
            {formData.linkFoto && (
              <Box
                sx={{
                  width: 200,
                  height: 150,
                  borderRadius: 2,
                  overflow: 'hidden',
                  backgroundColor: 'grey.100',
                }}
              >
                <img
                  src={`${process.env.NODE_ENV === 'production' 
                    ? 'https://excellencemediaproduction.ro/api' 
                    : 'http://localhost:8000'}/${formData.linkFoto}`}
                  alt="Preview"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
              </Box>
            )}
            {errors.linkFoto && (
              <Alert severity="error" sx={{ mt: 1 }}>
                {errors.linkFoto}
              </Alert>
            )}
          </Box>

          {/* Notes */}
          <TextField
            fullWidth
            label="Observații"
            multiline
            rows={3}
            value={formData.observatii}
            onChange={(e) => handleInputChange('observatii', e.target.value)}
            placeholder="Observații suplimentare despre locație..."
            sx={{ gridColumn: { xs: '1', md: '1 / -1' } }}
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose} disabled={loading || uploadingImage}>
          Anulează
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading || uploadingImage}
          sx={{
            background: 'linear-gradient(45deg, #667eea, #764ba2)',
          }}
        >
          {loading ? 'Se salvează...' : (isEditing ? 'Salvează Modificările' : 'Creează Locația')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddLocationDialog;
