import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  TextField,
  Box,
  Typography,
  Chip,
  Alert,
  FormGroup,
  Checkbox,
  Divider,
  Paper,
  Grid,
} from '@mui/material';
import {
  FileDownload,
  Description,
  TableChart,
  PictureAsPdf,
  Assessment,
} from '@mui/icons-material';

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  selectedLocations: number[];
  locations: any[];
  onExport: (config: ExportConfig) => void;
  loading?: boolean;
}

export interface ExportConfig {
  format: 'csv' | 'excel' | 'pdf' | 'json';
  type: 'disponibil' | 'oferte' | 'complete' | 'analytics';
  columns: string[];
  includeImages: boolean;
  includeStatistics: boolean;
  includeMap: boolean;
  customFileName?: string;
  dateRange?: {
    from: string;
    to: string;
  };
  groupBy?: 'status' | 'city' | 'type' | 'none';
}

const availableColumns = [
  { key: 'nume', label: 'Nume Locație', required: true },
  { key: 'adresa', label: 'Adresă Completă', required: true },
  { key: 'oras', label: 'Oraș' },
  { key: 'judet', label: 'Județ' },
  { key: 'dimensiune', label: 'Dimensiuni' },
  { key: 'suprafata', label: 'Suprafață (mp)' },
  { key: 'tipSuport', label: 'Tip Suport' },
  { key: 'material', label: 'Material' },
  { key: 'iluminare', label: 'Iluminare' },
  { key: 'esteMobila', label: 'Mobilă' },
  { key: 'fata', label: 'Față' },
  { key: 'pretRatecard', label: 'Preț Ratecard (EUR)' },
  { key: 'pretVanzare', label: 'Preț Vânzare (EUR)' },
  { key: 'pretFlotant', label: 'Preț Flotant (EUR)' },
  { key: 'status', label: 'Status' },
  { key: 'disponibilDin', label: 'Disponibil din' },
  { key: 'disponibilPanaLa', label: 'Disponibil până la' },
  { key: 'gps', label: 'Coordonate GPS' },
  { key: 'descriere', label: 'Observații' },
  { key: 'cod', label: 'Cod Locație' },
  { key: 'grup', label: 'Grup' },
];

const ExportDialog: React.FC<ExportDialogProps> = ({
  open,
  onClose,
  selectedLocations,
  locations,
  onExport,
  loading = false,
}) => {
  const [exportConfig, setExportConfig] = useState<ExportConfig>({
    format: 'excel',
    type: 'disponibil',
    columns: ['nume', 'adresa', 'oras', 'dimensiune', 'pretRatecard', 'status'],
    includeImages: false,
    includeStatistics: true,
    includeMap: false,
    groupBy: 'none',
  });

  const handleFormatChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setExportConfig(prev => ({
      ...prev,
      format: event.target.value as ExportConfig['format']
    }));
  };

  const handleTypeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const type = event.target.value as ExportConfig['type'];
    setExportConfig(prev => ({
      ...prev,
      type,
      // Auto-select appropriate columns based on type
      columns: type === 'oferte' 
        ? ['nume', 'adresa', 'dimensiune', 'pretRatecard', 'pretVanzare', 'pretFlotant', 'material', 'iluminare']
        : type === 'analytics'
        ? ['nume', 'oras', 'status', 'pretRatecard', 'suprafata', 'disponibilDin', 'disponibilPanaLa']
        : prev.columns
    }));
  };

  const handleColumnToggle = (columnKey: string) => {
    const column = availableColumns.find(col => col.key === columnKey);
    if (column?.required) return; // Don't allow removing required columns

    setExportConfig(prev => ({
      ...prev,
      columns: prev.columns.includes(columnKey)
        ? prev.columns.filter(col => col !== columnKey)
        : [...prev.columns, columnKey]
    }));
  };

  const handleExport = () => {
    onExport(exportConfig);
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'csv': return <TableChart />;
      case 'excel': return <Assessment />;
      case 'pdf': return <PictureAsPdf />;
      case 'json': return <Description />;
      default: return <FileDownload />;
    }
  };

  const selectedLocationsList = locations.filter(loc => 
    selectedLocations.includes(loc.id)
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 4,
          maxHeight: '90vh',
        }
      }}
    >
      <DialogTitle sx={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        gap: 2,
      }}>
        <FileDownload />
        Export Locații ({selectedLocations.length} selectate)
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          
          {/* Selected Locations Preview */}
          <Paper sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              Locații selectate pentru export:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
              {selectedLocationsList.slice(0, 5).map(location => (
                <Chip
                  key={location.id}
                  label={location.nume}
                  size="small"
                  variant="outlined"
                />
              ))}
              {selectedLocationsList.length > 5 && (
                <Chip
                  label={`+${selectedLocationsList.length - 5} mai multe`}
                  size="small"
                  color="primary"
                />
              )}
            </Box>
          </Paper>

          {/* Export Format */}
          <FormControl component="fieldset">
            <FormLabel component="legend" sx={{ fontWeight: 600 }}>
              Format Export
            </FormLabel>
            <RadioGroup
              row
              value={exportConfig.format}
              onChange={handleFormatChange}
              sx={{ mt: 1 }}
            >
              <FormControlLabel
                value="excel"
                control={<Radio />}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getFormatIcon('excel')}
                    Excel (.xlsx)
                  </Box>
                }
              />
              <FormControlLabel
                value="csv"
                control={<Radio />}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getFormatIcon('csv')}
                    CSV (.csv)
                  </Box>
                }
              />
              <FormControlLabel
                value="pdf"
                control={<Radio />}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getFormatIcon('pdf')}
                    PDF (.pdf)
                  </Box>
                }
              />
              <FormControlLabel
                value="json"
                control={<Radio />}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getFormatIcon('json')}
                    JSON (.json)
                  </Box>
                }
              />
            </RadioGroup>
          </FormControl>

          {/* Export Type */}
          <FormControl component="fieldset">
            <FormLabel component="legend" sx={{ fontWeight: 600 }}>
              Tip Export
            </FormLabel>
            <RadioGroup
              value={exportConfig.type}
              onChange={handleTypeChange}
              sx={{ mt: 1 }}
            >
              <FormControlLabel
                value="disponibil"
                control={<Radio />}
                label="Export Disponibil (locații libere pentru închiriere)"
              />
              <FormControlLabel
                value="oferte"
                control={<Radio />}
                label="Export Oferte (format pentru clienți)"
              />
              <FormControlLabel
                value="complete"
                control={<Radio />}
                label="Export Complet (toate datele)"
              />
              <FormControlLabel
                value="analytics"
                control={<Radio />}
                label="Export Analytics (pentru rapoarte)"
              />
            </RadioGroup>
          </FormControl>

          <Divider />

          {/* Column Selection */}
          <Box>
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Coloane de Export
            </Typography>
            <Grid container spacing={1}>
              {availableColumns.map((column) => (
                <Grid size={{ xs: 6, sm: 4 }} key={column.key}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={exportConfig.columns.includes(column.key)}
                        onChange={() => handleColumnToggle(column.key)}
                        disabled={column.required}
                      />
                    }
                    label={
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          fontSize: '0.875rem',
                          color: column.required ? 'text.disabled' : 'text.primary'
                        }}
                      >
                        {column.label}
                        {column.required && ' *'}
                      </Typography>
                    }
                  />
                </Grid>
              ))}
            </Grid>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              * Coloanele marcate sunt obligatorii
            </Typography>
          </Box>

          <Divider />

          {/* Additional Options */}
          <Box>
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Opțiuni Adiționale
            </Typography>
            <FormGroup>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={exportConfig.includeStatistics}
                    onChange={(e) => setExportConfig(prev => ({
                      ...prev,
                      includeStatistics: e.target.checked
                    }))}
                  />
                }
                label="Include statistici sumare"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={exportConfig.includeImages}
                    onChange={(e) => setExportConfig(prev => ({
                      ...prev,
                      includeImages: e.target.checked
                    }))}
                    disabled={exportConfig.format === 'csv' || exportConfig.format === 'json'}
                  />
                }
                label="Include link-uri imagini (doar PDF/Excel)"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={exportConfig.includeMap}
                    onChange={(e) => setExportConfig(prev => ({
                      ...prev,
                      includeMap: e.target.checked
                    }))}
                    disabled={exportConfig.format !== 'pdf'}
                  />
                }
                label="Include hartă cu locații (doar PDF)"
              />
            </FormGroup>
          </Box>

          {/* Grouping Options */}
          <FormControl>
            <FormLabel component="legend" sx={{ fontWeight: 600 }}>
              Grupare Date
            </FormLabel>
            <RadioGroup
              row
              value={exportConfig.groupBy}
              onChange={(e) => setExportConfig(prev => ({
                ...prev,
                groupBy: e.target.value as ExportConfig['groupBy']
              }))}
              sx={{ mt: 1 }}
            >
              <FormControlLabel value="none" control={<Radio />} label="Fără grupare" />
              <FormControlLabel value="status" control={<Radio />} label="După status" />
              <FormControlLabel value="city" control={<Radio />} label="După oraș" />
              <FormControlLabel value="type" control={<Radio />} label="După tip" />
            </RadioGroup>
          </FormControl>

          {/* Custom Filename */}
          <TextField
            label="Nume fișier personalizat (opțional)"
            value={exportConfig.customFileName || ''}
            onChange={(e) => setExportConfig(prev => ({
              ...prev,
              customFileName: e.target.value
            }))}
            placeholder={`locatii_export_${new Date().toISOString().split('T')[0]}`}
            helperText="Dacă nu este specificat, se va genera automat"
            fullWidth
          />

          {/* Warning for large exports */}
          {selectedLocations.length > 100 && (
            <Alert severity="warning">
              Exportul conține {selectedLocations.length} locații. 
              Procesarea poate dura câteva momente.
            </Alert>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 0 }}>
        <Button onClick={onClose} disabled={loading}>
          Anulează
        </Button>
        <Button
          variant="contained"
          onClick={handleExport}
          disabled={loading || selectedLocations.length === 0}
          startIcon={loading ? undefined : <FileDownload />}
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: 3,
            minWidth: 120,
          }}
        >
          {loading ? 'Exportă...' : 'Exportă'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ExportDialog;
