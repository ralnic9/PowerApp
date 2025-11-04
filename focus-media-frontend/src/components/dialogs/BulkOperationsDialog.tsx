import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Chip,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  FormControlLabel,
  Checkbox,
  Grid,
  Card,
  CardContent,
  LinearProgress,
} from '@mui/material';
import {
  DynamicFeed,
  ExpandMore,
  Edit,
  Delete,
  ContentCopy,
  Archive,
  Unarchive,
  PriceChange,
  LocationOn,
  Visibility,
  VisibilityOff,
  Assignment,
  CheckCircle,
  Error,
  Warning,
} from '@mui/icons-material';

interface BulkOperationsDialogProps {
  open: boolean;
  onClose: () => void;
  selectedLocationIds: number[];
  locations: any[];
  onExecute: (operation: BulkOperation) => Promise<BulkOperationResult>;
}

interface BulkOperation {
  type: 'status_change' | 'price_update' | 'category_change' | 'visibility_toggle' | 'duplicate' | 'delete' | 'export' | 'archive';
  data: any;
  locations: number[];
}

interface BulkOperationResult {
  success: boolean;
  message: string;
  processed: number;
  failed: number;
  details?: { locationId: number; status: 'success' | 'error'; message?: string; }[];
}

const BulkOperationsDialog: React.FC<BulkOperationsDialogProps> = ({
  open,
  onClose,
  selectedLocationIds,
  locations,
  onExecute,
}) => {
  const [operationType, setOperationType] = useState<BulkOperation['type']>('status_change');
  const [operationData, setOperationData] = useState<any>({});
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<BulkOperationResult | null>(null);
  const [confirmationRequired, setConfirmationRequired] = useState(false);

  const selectedLocations = locations.filter(loc => selectedLocationIds.includes(loc.id));

  const operationTypes = [
    { value: 'status_change', label: 'Schimbare Status', icon: <Edit />, destructive: false },
    { value: 'price_update', label: 'Actualizare Prețuri', icon: <PriceChange />, destructive: false },
    { value: 'category_change', label: 'Schimbare Categorie', icon: <Assignment />, destructive: false },
    { value: 'visibility_toggle', label: 'Schimbare Vizibilitate', icon: <Visibility />, destructive: false },
    { value: 'duplicate', label: 'Duplicare Locații', icon: <ContentCopy />, destructive: false },
    { value: 'archive', label: 'Arhivare/Dezarhivare', icon: <Archive />, destructive: false },
    { value: 'export', label: 'Export Avansat', icon: <Assignment />, destructive: false },
    { value: 'delete', label: 'Ștergere', icon: <Delete />, destructive: true },
  ];

  const handleOperationTypeChange = (type: BulkOperation['type']) => {
    setOperationType(type);
    setOperationData({});
    setConfirmationRequired(false);
    setResult(null);
    
    // Set default values for some operations
    switch (type) {
      case 'price_update':
        setOperationData({ method: 'percentage', value: 0, field: 'pretRatecard' });
        break;
      case 'status_change':
        setOperationData({ newStatus: 'disponibil' });
        break;
      case 'visibility_toggle':
        setOperationData({ visible: true });
        break;
      case 'archive':
        setOperationData({ archive: true });
        break;
      case 'duplicate':
        setOperationData({ prefix: 'Copie ', preserveStatus: false });
        break;
    }
  };

  const handleExecute = async () => {
    if (!operationType || selectedLocationIds.length === 0) return;

    // Require confirmation for destructive operations
    const operation = operationTypes.find(op => op.value === operationType);
    if (operation?.destructive && !confirmationRequired) {
      setConfirmationRequired(true);
      return;
    }

    setProcessing(true);
    setResult(null);

    try {
      const bulkOperation: BulkOperation = {
        type: operationType,
        data: operationData,
        locations: selectedLocationIds,
      };

      const operationResult = await onExecute(bulkOperation);
      setResult(operationResult);
      
      if (operationResult.success) {
        // Close dialog after successful operation (except for exports)
        if (operationType !== 'export') {
          setTimeout(() => {
            onClose();
          }, 2000);
        }
      }
    } catch (error) {
      setResult({
        success: false,
        message: 'Eroare la executarea operației',
        processed: 0,
        failed: selectedLocationIds.length,
      });
    } finally {
      setProcessing(false);
      setConfirmationRequired(false);
    }
  };

  const renderOperationForm = () => {
    switch (operationType) {
      case 'status_change':
        return (
          <FormControl fullWidth>
            <InputLabel>Noul Status</InputLabel>
            <Select
              value={operationData.newStatus || ''}
              onChange={(e) => setOperationData({ ...operationData, newStatus: e.target.value })}
              label="Noul Status"
            >
              <MenuItem value="disponibil">Disponibil</MenuItem>
              <MenuItem value="inchiriat">Închiriat</MenuItem>
              <MenuItem value="rezervat">Rezervat</MenuItem>
              <MenuItem value="maintenance">În mentenanță</MenuItem>
              <MenuItem value="inactive">Inactiv</MenuItem>
            </Select>
          </FormControl>
        );

      case 'price_update':
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Câmpul de preț</InputLabel>
              <Select
                value={operationData.field || 'pretRatecard'}
                onChange={(e) => setOperationData({ ...operationData, field: e.target.value })}
                label="Câmpul de preț"
              >
                <MenuItem value="pretRatecard">Preț Ratecard</MenuItem>
                <MenuItem value="pretVanzare">Preț Vânzare</MenuItem>
                <MenuItem value="pretFlotant">Preț Flotant</MenuItem>
              </Select>
            </FormControl>
            
            <FormControl fullWidth>
              <InputLabel>Metoda de actualizare</InputLabel>
              <Select
                value={operationData.method || 'percentage'}
                onChange={(e) => setOperationData({ ...operationData, method: e.target.value })}
                label="Metoda de actualizare"
              >
                <MenuItem value="percentage">Procent (+/-)</MenuItem>
                <MenuItem value="fixed">Sumă fixă (+/-)</MenuItem>
                <MenuItem value="set">Setare valoare absolută</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label={
                operationData.method === 'percentage' ? 'Procent (%)' :
                operationData.method === 'fixed' ? 'Sumă (EUR)' : 'Valoare nouă (EUR)'
              }
              type="number"
              value={operationData.value || 0}
              onChange={(e) => setOperationData({ ...operationData, value: Number(e.target.value) })}
              helperText={
                operationData.method === 'percentage' ? 'Ex: 10 pentru +10%, -5 pentru -5%' :
                operationData.method === 'fixed' ? 'Ex: 50 pentru +50 EUR, -20 pentru -20 EUR' :
                'Noua valoare pentru toate locațiile selectate'
              }
            />
          </Box>
        );

      case 'category_change':
        return (
          <TextField
            fullWidth
            label="Noua Categorie/Tip"
            value={operationData.category || ''}
            onChange={(e) => setOperationData({ ...operationData, category: e.target.value })}
            placeholder="Ex: Billboard, Panou LED, etc."
          />
        );

      case 'visibility_toggle':
        return (
          <FormControlLabel
            control={
              <Checkbox
                checked={operationData.visible || false}
                onChange={(e) => setOperationData({ ...operationData, visible: e.target.checked })}
              />
            }
            label="Vizibile în căutări și filtre"
          />
        );

      case 'duplicate':
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              fullWidth
              label="Prefix pentru copii"
              value={operationData.prefix || 'Copie '}
              onChange={(e) => setOperationData({ ...operationData, prefix: e.target.value })}
              helperText="Textul care va fi adăugat în fața numelui locațiilor duplicate"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={operationData.preserveStatus || false}
                  onChange={(e) => setOperationData({ ...operationData, preserveStatus: e.target.checked })}
                />
              }
              label="Păstrează statusul original (altfel va fi setat ca 'disponibil')"
            />
          </Box>
        );

      case 'archive':
        return (
          <FormControlLabel
            control={
              <Checkbox
                checked={operationData.archive || false}
                onChange={(e) => setOperationData({ ...operationData, archive: e.target.checked })}
              />
            }
            label="Arhivează locațiile (dacă nu sunt bifate, se vor dezarhiva)"
          />
        );

      case 'export':
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Format Export</InputLabel>
              <Select
                value={operationData.format || 'excel'}
                onChange={(e) => setOperationData({ ...operationData, format: e.target.value })}
                label="Format Export"
              >
                <MenuItem value="excel">Excel (.xlsx)</MenuItem>
                <MenuItem value="csv">CSV (.csv)</MenuItem>
                <MenuItem value="pdf">PDF (.pdf)</MenuItem>
                <MenuItem value="json">JSON (.json)</MenuItem>
              </Select>
            </FormControl>
            
            <FormControlLabel
              control={
                <Checkbox
                  checked={operationData.includeImages || false}
                  onChange={(e) => setOperationData({ ...operationData, includeImages: e.target.checked })}
                />
              }
              label="Include link-uri imagini"
            />
            
            <FormControlLabel
              control={
                <Checkbox
                  checked={operationData.includeStatistics || true}
                  onChange={(e) => setOperationData({ ...operationData, includeStatistics: e.target.checked })}
                />
              }
              label="Include statistici sumare"
            />
          </Box>
        );

      default:
        return null;
    }
  };

  const getOperationPreview = () => {
    switch (operationType) {
      case 'status_change':
        return `Schimbă statusul la "${operationData.newStatus}" pentru ${selectedLocationIds.length} locații`;
      
      case 'price_update':
        const method = operationData.method === 'percentage' ? `${operationData.value}%` :
                     operationData.method === 'fixed' ? `${operationData.value} EUR` :
                     `${operationData.value} EUR (absolut)`;
        return `Actualizează ${operationData.field} cu ${method} pentru ${selectedLocationIds.length} locații`;
      
      case 'category_change':
        return `Schimbă categoria la "${operationData.category}" pentru ${selectedLocationIds.length} locații`;
      
      case 'duplicate':
        return `Creează ${selectedLocationIds.length} copii cu prefixul "${operationData.prefix}"`;
      
      case 'delete':
        return `ȘTERGERE PERMANENTĂ a ${selectedLocationIds.length} locații`;
      
      default:
        return `Execută operația "${operationTypes.find(op => op.value === operationType)?.label}" pentru ${selectedLocationIds.length} locații`;
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 4, maxHeight: '90vh' }
      }}
    >
      <DialogTitle sx={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        gap: 2,
      }}>
        <DynamicFeed />
        Operații în Masă ({selectedLocationIds.length} locații)
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        {/* Selected Locations Preview */}
        <Card sx={{ mb: 3, bgcolor: 'grey.50' }}>
          <CardContent>
            <Typography variant="subtitle1" gutterBottom>
              Locații Selectate:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, maxHeight: 100, overflow: 'auto' }}>
              {selectedLocations.slice(0, 10).map(location => (
                <Chip
                  key={location.id}
                  label={location.nume}
                  size="small"
                  variant="outlined"
                />
              ))}
              {selectedLocations.length > 10 && (
                <Chip
                  label={`+${selectedLocations.length - 10} mai multe`}
                  size="small"
                  color="primary"
                />
              )}
            </Box>
          </CardContent>
        </Card>

        {/* Operation Type Selection */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Selectează Operația
          </Typography>
          <Grid container spacing={2}>
            {operationTypes.map((operation) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={operation.value}>
                <Card
                  sx={{
                    cursor: 'pointer',
                    border: operationType === operation.value ? 2 : 1,
                    borderColor: operationType === operation.value ? 'primary.main' : 'grey.300',
                    bgcolor: operationType === operation.value ? 'primary.50' : 'white',
                    '&:hover': { borderColor: 'primary.main' },
                    ...(operation.destructive && { 
                      borderColor: operationType === operation.value ? 'error.main' : 'grey.300',
                      bgcolor: operationType === operation.value ? 'error.50' : 'white',
                      '&:hover': { borderColor: 'error.main' }
                    })
                  }}
                  onClick={() => handleOperationTypeChange(operation.value as BulkOperation['type'])}
                >
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {operation.icon}
                      <Typography variant="body2" fontWeight={600}>
                        {operation.label}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Operation Configuration */}
        {operationType && (
          <Accordion expanded={true}>
            <AccordionSummary>
              <Typography variant="h6">
                Configurare Operație
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              {renderOperationForm()}
              
              {/* Preview */}
              <Alert 
                severity={operationTypes.find(op => op.value === operationType)?.destructive ? 'error' : 'info'} 
                sx={{ mt: 2 }}
              >
                <Typography variant="body2">
                  <strong>Previzualizare:</strong> {getOperationPreview()}
                </Typography>
              </Alert>
            </AccordionDetails>
          </Accordion>
        )}

        {/* Processing Indicator */}
        {processing && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="body2" gutterBottom>
              Se procesează operația...
            </Typography>
            <LinearProgress />
          </Box>
        )}

        {/* Results */}
        {result && (
          <Box sx={{ mt: 3 }}>
            <Alert severity={result.success ? 'success' : 'error'}>
              <Typography variant="body1" gutterBottom>
                {result.message}
              </Typography>
              <Typography variant="body2">
                Procesate cu succes: {result.processed} | Eșuate: {result.failed}
              </Typography>
            </Alert>

            {result.details && result.details.length > 0 && (
              <Box sx={{ mt: 2, maxHeight: 200, overflow: 'auto' }}>
                <Typography variant="subtitle2" gutterBottom>
                  Detalii Procesare:
                </Typography>
                <List dense>
                  {result.details.map((detail, index) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        {detail.status === 'success' ? 
                          <CheckCircle color="success" /> : 
                          <Error color="error" />
                        }
                      </ListItemIcon>
                      <ListItemText
                        primary={`Locația ${detail.locationId}`}
                        secondary={detail.message}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}
          </Box>
        )}

        {/* Confirmation Required */}
        {confirmationRequired && (
          <Alert severity="warning" sx={{ mt: 3 }}>
            <Typography variant="body1" gutterBottom>
              <strong>Confirmare necesară!</strong>
            </Typography>
            <Typography variant="body2">
              Această operație este ireversibilă. Sigur vrei să continui?
            </Typography>
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose} disabled={processing}>
          {result && result.success ? 'Închide' : 'Anulează'}
        </Button>
        <Button
          variant="contained"
          onClick={handleExecute}
          disabled={processing || !operationType || selectedLocationIds.length === 0}
          color={confirmationRequired ? 'error' : 'primary'}
          sx={{
            background: confirmationRequired ? 
              'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)' :
              'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          }}
        >
          {processing ? 'Se procesează...' : 
           confirmationRequired ? 'Confirmă Ștergerea' : 
           'Execută Operația'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default BulkOperationsDialog;
