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
  Slider,
  Chip,
  FormControlLabel,
  Checkbox,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Grid,
  Paper,
  Divider,
  Autocomplete,
  Switch,
  RadioGroup,
  Radio,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  FilterList,
  ExpandMore,
  LocationOn,
  Euro,
  Straighten,
  Category,
  DateRange,
  Clear,
  Save,
  Restore,
  MyLocation,
  Map,
  TrendingUp,
  Visibility,
  Schedule,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { ro } from 'date-fns/locale';

interface AdvancedFiltersDialogProps {
  open: boolean;
  onClose: () => void;
  locations: any[];
  onApplyFilters: (filters: AdvancedFilterConfig) => void;
  initialFilters?: AdvancedFilterConfig;
  savedFilters?: SavedFilter[];
  onSaveFilter?: (filter: SavedFilter) => void;
}

interface AdvancedFilterConfig {
  // Basic filters
  searchTerm: string;
  status: string[];
  categories: string[];
  
  // Location filters
  cities: string[];
  counties: string[];
  gpsRadius?: {
    lat: number;
    lng: number;
    radius: number; // km
  };
  
  // Price filters
  priceRange: {
    min: number;
    max: number;
    field: 'pretRatecard' | 'pretVanzare' | 'pretFlotant';
  };
  
  // Size filters
  sizeRange: {
    min: number;
    max: number;
  };
  
  // Features
  features: {
    iluminare?: boolean;
    esteMobila?: boolean;
    fata?: 'A' | 'B' | 'both';
  };
  
  // Date filters
  availableFrom?: Date;
  availableTo?: Date;
  
  // Custom criteria
  customCriteria: {
    field: string;
    operator: 'equals' | 'contains' | 'greater' | 'less' | 'between';
    value: any;
  }[];
  
  // Sorting
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  
  // Advanced options
  excludeUnavailable: boolean;
  includeArchived: boolean;
  groupResults: boolean;
}

interface SavedFilter {
  id: string;
  name: string;
  description?: string;
  filters: AdvancedFilterConfig;
  createdAt: Date;
}

const AdvancedFiltersDialog: React.FC<AdvancedFiltersDialogProps> = ({
  open,
  onClose,
  locations,
  onApplyFilters,
  initialFilters,
  savedFilters = [],
  onSaveFilter,
}) => {
  const [filters, setFilters] = useState<AdvancedFilterConfig>({
    searchTerm: '',
    status: [],
    categories: [],
    cities: [],
    counties: [],
    priceRange: { min: 0, max: 10000, field: 'pretRatecard' },
    sizeRange: { min: 0, max: 1000 },
    features: {},
    customCriteria: [],
    sortBy: 'nume',
    sortOrder: 'asc',
    excludeUnavailable: false,
    includeArchived: false,
    groupResults: false,
  });

  const [expandedSections, setExpandedSections] = useState<string[]>(['basic', 'location']);
  const [saveFilterName, setSaveFilterName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  // Extract unique values from locations for filter options
  const uniqueCities = Array.from(new Set(locations.map(loc => loc.oras || loc.city).filter(Boolean)));
  const uniqueCounties = Array.from(new Set(locations.map(loc => loc.judet || loc.county).filter(Boolean)));
  const uniqueCategories = Array.from(new Set(locations.map(loc => loc.tip || loc.grup).filter(Boolean)));
  const uniqueStatuses = Array.from(new Set(locations.map(loc => loc.status).filter(Boolean)));

  // Price and size ranges from data
  const priceValues = locations.map(loc => loc.pretRatecard || loc.pret || 0).filter(p => p > 0);
  const sizeValues = locations.map(loc => loc.suprafata || loc.capacitate || 0).filter(s => s > 0);
  
  const maxPrice = Math.max(...priceValues, 1000);
  const maxSize = Math.max(...sizeValues, 100);

  useEffect(() => {
    if (initialFilters) {
      setFilters(initialFilters);
    }
  }, [initialFilters]);

  const handleFilterChange = (section: keyof AdvancedFilterConfig, value: any) => {
    setFilters(prev => ({
      ...prev,
      [section]: value,
    }));
  };

  const handleNestedFilterChange = (section: keyof AdvancedFilterConfig, field: string, value: any) => {
    setFilters(prev => ({
      ...prev,
      [section]: {
        ...(prev[section] as any),
        [field]: value,
      },
    }));
  };

  const handleExpandSection = (section: string) => {
    setExpandedSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  const handleResetFilters = () => {
    setFilters({
      searchTerm: '',
      status: [],
      categories: [],
      cities: [],
      counties: [],
      priceRange: { min: 0, max: maxPrice, field: 'pretRatecard' },
      sizeRange: { min: 0, max: maxSize },
      features: {},
      customCriteria: [],
      sortBy: 'nume',
      sortOrder: 'asc',
      excludeUnavailable: false,
      includeArchived: false,
      groupResults: false,
    });
  };

  const handleSaveFilter = () => {
    if (!saveFilterName.trim() || !onSaveFilter) return;
    
    const savedFilter: SavedFilter = {
      id: Date.now().toString(),
      name: saveFilterName,
      filters: filters,
      createdAt: new Date(),
    };
    
    onSaveFilter(savedFilter);
    setSaveFilterName('');
    setShowSaveDialog(false);
  };

  const handleLoadSavedFilter = (savedFilter: SavedFilter) => {
    setFilters(savedFilter.filters);
  };

  const addCustomCriterion = () => {
    setFilters(prev => ({
      ...prev,
      customCriteria: [
        ...prev.customCriteria,
        { field: 'nume', operator: 'contains', value: '' }
      ]
    }));
  };

  const removeCustomCriterion = (index: number) => {
    setFilters(prev => ({
      ...prev,
      customCriteria: prev.customCriteria.filter((_, i) => i !== index)
    }));
  };

  const updateCustomCriterion = (index: number, field: string, value: any) => {
    setFilters(prev => ({
      ...prev,
      customCriteria: prev.customCriteria.map((criterion, i) => 
        i === index ? { ...criterion, [field]: value } : criterion
      )
    }));
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.searchTerm) count++;
    if (filters.status.length > 0) count++;
    if (filters.categories.length > 0) count++;
    if (filters.cities.length > 0) count++;
    if (filters.counties.length > 0) count++;
    if (filters.priceRange.min > 0 || filters.priceRange.max < maxPrice) count++;
    if (filters.sizeRange.min > 0 || filters.sizeRange.max < maxSize) count++;
    if (Object.keys(filters.features).length > 0) count++;
    if (filters.availableFrom || filters.availableTo) count++;
    if (filters.customCriteria.length > 0) count++;
    if (filters.gpsRadius) count++;
    return count;
  };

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
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <FilterList />
            Filtre Avansate
            {getActiveFiltersCount() > 0 && (
              <Chip 
                label={`${getActiveFiltersCount()} active`} 
                size="small" 
                sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }}
              />
            )}
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Resetează toate filtrele">
              <IconButton color="inherit" onClick={handleResetFilters} size="small">
                <Clear />
              </IconButton>
            </Tooltip>
            {onSaveFilter && (
              <Tooltip title="Salvează configurația curentă">
                <IconButton 
                  color="inherit" 
                  onClick={() => setShowSaveDialog(true)} 
                  size="small"
                >
                  <Save />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </DialogTitle>

        <DialogContent sx={{ p: 0 }}>
          {/* Saved Filters */}
          {savedFilters.length > 0 && (
            <Box sx={{ p: 3, bgcolor: 'grey.50', borderBottom: 1, borderColor: 'grey.200' }}>
              <Typography variant="subtitle2" gutterBottom>
                Filtre Salvate:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {savedFilters.map(filter => (
                  <Chip
                    key={filter.id}
                    label={filter.name}
                    variant="outlined"
                    onClick={() => handleLoadSavedFilter(filter)}
                    icon={<Restore />}
                  />
                ))}
              </Box>
            </Box>
          )}

          <Box sx={{ p: 3 }}>
            {/* Basic Filters */}
            <Accordion 
              expanded={expandedSections.includes('basic')}
              onChange={() => handleExpandSection('basic')}
            >
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <FilterList />
                  <Typography variant="h6">Filtre de Bază</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={3}>
                  <Grid size={12}>
                    <TextField
                      fullWidth
                      label="Căutare în nume/adresă"
                      value={filters.searchTerm}
                      onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
                      placeholder="Caută după nume sau adresă..."
                    />
                  </Grid>
                  
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Autocomplete
                      multiple
                      options={uniqueStatuses}
                      value={filters.status}
                      onChange={(_, value) => handleFilterChange('status', value)}
                      renderInput={(params) => (
                        <TextField {...params} label="Status" />
                      )}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => (
                          <Chip label={option} {...getTagProps({ index })} size="small" />
                        ))
                      }
                    />
                  </Grid>
                  
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Autocomplete
                      multiple
                      options={uniqueCategories}
                      value={filters.categories}
                      onChange={(_, value) => handleFilterChange('categories', value)}
                      renderInput={(params) => (
                        <TextField {...params} label="Categorii/Tipuri" />
                      )}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => (
                          <Chip label={option} {...getTagProps({ index })} size="small" />
                        ))
                      }
                    />
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>

            {/* Location Filters */}
            <Accordion 
              expanded={expandedSections.includes('location')}
              onChange={() => handleExpandSection('location')}
            >
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LocationOn />
                  <Typography variant="h6">Filtre Geografice</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Autocomplete
                      multiple
                      options={uniqueCities}
                      value={filters.cities}
                      onChange={(_, value) => handleFilterChange('cities', value)}
                      renderInput={(params) => (
                        <TextField {...params} label="Orașe" />
                      )}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => (
                          <Chip label={option} {...getTagProps({ index })} size="small" />
                        ))
                      }
                    />
                  </Grid>
                  
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Autocomplete
                      multiple
                      options={uniqueCounties}
                      value={filters.counties}
                      onChange={(_, value) => handleFilterChange('counties', value)}
                      renderInput={(params) => (
                        <TextField {...params} label="Județe" />
                      )}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => (
                          <Chip label={option} {...getTagProps({ index })} size="small" />
                        ))
                      }
                    />
                  </Grid>

                  {/* GPS Radius Filter */}
                  <Grid size={12}>
                    <Typography variant="subtitle2" gutterBottom>
                      Filtrare după Raza GPS
                    </Typography>
                    <Grid container spacing={2} alignItems="center">
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField
                          fullWidth
                          label="Latitudine"
                          type="number"
                          value={filters.gpsRadius?.lat || ''}
                          onChange={(e) => handleNestedFilterChange('gpsRadius', 'lat', Number(e.target.value))}
                          inputProps={{ step: 0.000001 }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField
                          fullWidth
                          label="Longitudine"
                          type="number"
                          value={filters.gpsRadius?.lng || ''}
                          onChange={(e) => handleNestedFilterChange('gpsRadius', 'lng', Number(e.target.value))}
                          inputProps={{ step: 0.000001 }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField
                          fullWidth
                          label="Raza (km)"
                          type="number"
                          value={filters.gpsRadius?.radius || ''}
                          onChange={(e) => handleNestedFilterChange('gpsRadius', 'radius', Number(e.target.value))}
                          inputProps={{ min: 1, max: 100 }}
                        />
                      </Grid>
                    </Grid>
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>

            {/* Price & Size Filters */}
            <Accordion 
              expanded={expandedSections.includes('price-size')}
              onChange={() => handleExpandSection('price-size')}
            >
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Euro />
                  <Typography variant="h6">Prețuri și Dimensiuni</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <FormControl fullWidth>
                      <InputLabel>Câmp preț</InputLabel>
                      <Select
                        value={filters.priceRange.field}
                        onChange={(e) => handleNestedFilterChange('priceRange', 'field', e.target.value)}
                        label="Câmp preț"
                      >
                        <MenuItem value="pretRatecard">Preț Ratecard</MenuItem>
                        <MenuItem value="pretVanzare">Preț Vânzare</MenuItem>
                        <MenuItem value="pretFlotant">Preț Flotant</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  
                  <Grid size={{ xs: 12, sm: 8 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Interval Preț (EUR): {filters.priceRange.min} - {filters.priceRange.max}
                    </Typography>
                    <Slider
                      value={[filters.priceRange.min, filters.priceRange.max]}
                      onChange={(_, value) => {
                        const [min, max] = value as number[];
                        handleNestedFilterChange('priceRange', 'min', min);
                        handleNestedFilterChange('priceRange', 'max', max);
                      }}
                      min={0}
                      max={maxPrice}
                      step={50}
                      valueLabelDisplay="auto"
                    />
                  </Grid>

                  <Grid size={12}>
                    <Typography variant="subtitle2" gutterBottom>
                      Interval Suprafață (mp): {filters.sizeRange.min} - {filters.sizeRange.max}
                    </Typography>
                    <Slider
                      value={[filters.sizeRange.min, filters.sizeRange.max]}
                      onChange={(_, value) => {
                        const [min, max] = value as number[];
                        handleNestedFilterChange('sizeRange', 'min', min);
                        handleNestedFilterChange('sizeRange', 'max', max);
                      }}
                      min={0}
                      max={maxSize}
                      step={5}
                      valueLabelDisplay="auto"
                    />
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>

            {/* Features */}
            <Accordion 
              expanded={expandedSections.includes('features')}
              onChange={() => handleExpandSection('features')}
            >
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Category />
                  <Typography variant="h6">Caracteristici</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={filters.features.iluminare === true}
                          indeterminate={filters.features.iluminare === undefined}
                          onChange={(e) => {
                            const value = e.target.checked ? true : undefined;
                            handleNestedFilterChange('features', 'iluminare', value);
                          }}
                        />
                      }
                      label="Iluminat"
                    />
                  </Grid>
                  
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={filters.features.esteMobila === true}
                          indeterminate={filters.features.esteMobila === undefined}
                          onChange={(e) => {
                            const value = e.target.checked ? true : undefined;
                            handleNestedFilterChange('features', 'esteMobila', value);
                          }}
                        />
                      }
                      label="Mobilă"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <FormControl fullWidth>
                      <InputLabel>Față</InputLabel>
                      <Select
                        value={filters.features.fata || 'both'}
                        onChange={(e) => handleNestedFilterChange('features', 'fata', e.target.value === 'both' ? undefined : e.target.value)}
                        label="Față"
                      >
                        <MenuItem value="both">Oricare</MenuItem>
                        <MenuItem value="A">Fața A</MenuItem>
                        <MenuItem value="B">Fața B</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>

            {/* Date Filters */}
            <Accordion 
              expanded={expandedSections.includes('dates')}
              onChange={() => handleExpandSection('dates')}
            >
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <DateRange />
                  <Typography variant="h6">Filtre de Dată</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <DatePicker
                      label="Disponibil din"
                      value={filters.availableFrom}
                      onChange={(date) => handleFilterChange('availableFrom', date)}
                      slotProps={{
                        textField: { fullWidth: true }
                      }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <DatePicker
                      label="Disponibil până la"
                      value={filters.availableTo}
                      onChange={(date) => handleFilterChange('availableTo', date)}
                      slotProps={{
                        textField: { fullWidth: true }
                      }}
                    />
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>

            {/* Advanced Options */}
            <Accordion 
              expanded={expandedSections.includes('advanced')}
              onChange={() => handleExpandSection('advanced')}
            >
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TrendingUp />
                  <Typography variant="h6">Opțiuni Avansate</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Sortare după</InputLabel>
                      <Select
                        value={filters.sortBy}
                        onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                        label="Sortare după"
                      >
                        <MenuItem value="nume">Nume</MenuItem>
                        <MenuItem value="pretRatecard">Preț Ratecard</MenuItem>
                        <MenuItem value="pretVanzare">Preț Vânzare</MenuItem>
                        <MenuItem value="suprafata">Suprafață</MenuItem>
                        <MenuItem value="oras">Oraș</MenuItem>
                        <MenuItem value="status">Status</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl component="fieldset">
                      <RadioGroup
                        row
                        value={filters.sortOrder}
                        onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
                      >
                        <FormControlLabel value="asc" control={<Radio />} label="Crescător" />
                        <FormControlLabel value="desc" control={<Radio />} label="Descrescător" />
                      </RadioGroup>
                    </FormControl>
                  </Grid>

                  <Grid size={12}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={filters.excludeUnavailable}
                            onChange={(e) => handleFilterChange('excludeUnavailable', e.target.checked)}
                          />
                        }
                        label="Exclude locațiile indisponibile"
                      />
                      
                      <FormControlLabel
                        control={
                          <Switch
                            checked={filters.includeArchived}
                            onChange={(e) => handleFilterChange('includeArchived', e.target.checked)}
                          />
                        }
                        label="Include locațiile arhivate"
                      />
                      
                      <FormControlLabel
                        control={
                          <Switch
                            checked={filters.groupResults}
                            onChange={(e) => handleFilterChange('groupResults', e.target.checked)}
                          />
                        }
                        label="Grupează rezultatele după categorie"
                      />
                    </Box>
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>
          </Box>
        </DialogContent>

        {/* Save Filter Dialog */}
        <Dialog open={showSaveDialog} onClose={() => setShowSaveDialog(false)}>
          <DialogTitle>Salvează Configurația de Filtrare</DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              label="Nume configurație"
              value={saveFilterName}
              onChange={(e) => setSaveFilterName(e.target.value)}
              placeholder="Ex: Locații Premium București"
              sx={{ mt: 2 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowSaveDialog(false)}>Anulează</Button>
            <Button 
              variant="contained" 
              onClick={handleSaveFilter}
              disabled={!saveFilterName.trim()}
            >
              Salvează
            </Button>
          </DialogActions>
        </Dialog>

        <DialogActions sx={{ p: 3 }}>
          <Button onClick={onClose}>
            Anulează
          </Button>
          <Button onClick={handleResetFilters} color="secondary">
            Resetează
          </Button>
          <Button
            variant="contained"
            onClick={() => onApplyFilters(filters)}
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            }}
          >
            Aplică Filtrele ({getActiveFiltersCount()})
          </Button>
        </DialogActions>
      </Dialog>
    </LocalizationProvider>
  );
};

export default AdvancedFiltersDialog;
export type { AdvancedFilterConfig };
