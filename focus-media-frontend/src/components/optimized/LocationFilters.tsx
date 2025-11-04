import React from 'react';
import {
  Paper,
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  ToggleButton,
  ToggleButtonGroup,
  Button,
} from '@mui/material';
import {
  Search,
  ViewModule,
  ViewList,
  FileDownload,
  Slideshow,
  Group,
} from '@mui/icons-material';

interface LocationFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  categoryFilter: string;
  onCategoryChange: (value: string) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  dateFrom: Date | null;
  onDateFromChange: (date: Date | null) => void;
  dateTo: Date | null;
  onDateToChange: (date: Date | null) => void;
  availableCategories: string[]; // Now contains groups instead of categories
  selectedLocationsCount: number;
  onExportClick: (type: 'disponibil' | 'oferte') => void;
  onPresentationClick?: () => void;
  onGroupsClick?: () => void;
}

const LocationFilters: React.FC<LocationFiltersProps> = React.memo(({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  categoryFilter,
  onCategoryChange,
  viewMode,
  onViewModeChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  availableCategories,
  selectedLocationsCount,
  onExportClick,
  onPresentationClick,
  onGroupsClick,
}) => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 4,
        mb: 4,
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(20px)',
        borderRadius: 4,
        border: '1px solid rgba(255, 255, 255, 0.3)',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(3, 1fr)',
            lg: 'repeat(5, 1fr)',
          },
          gap: 3,
          alignItems: 'end',
        }}
      >
        {/* Search */}
        <Box>
          <TextField
            fullWidth
            placeholder="Caută după nume sau adresă..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            InputProps={{
              startAdornment: <Search sx={{ color: 'primary.main', mr: 1 }} />,
            }}
            sx={{ borderRadius: 3 }}
          />
        </Box>

        {/* Status Filter */}
        <Box>
          <FormControl fullWidth>
            <InputLabel>Status</InputLabel>
            <Select
              value={statusFilter}
              onChange={(e) => onStatusChange(e.target.value)}
              label="Status"
              sx={{ borderRadius: 3 }}
            >
              <MenuItem value="toate">Toate</MenuItem>
              <MenuItem value="disponibil">Disponibile</MenuItem>
              <MenuItem value="inchiriat">Închiriate</MenuItem>
              <MenuItem value="rezervat">Rezervate</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {/* Groups Filter */}
        <Box>
          <FormControl fullWidth>
            <InputLabel>Grupuri</InputLabel>
            <Select
              value={categoryFilter}
              onChange={(e) => onCategoryChange(e.target.value)}
              label="Grupuri"
              sx={{ borderRadius: 3 }}
            >
              <MenuItem value="toate">Toate</MenuItem>
              {availableCategories.map(cat => (
                <MenuItem key={cat} value={cat}>
                  {cat}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* Date From */}
        <Box>
          <TextField
            fullWidth
            label="De la"
            type="date"
            value={dateFrom ? dateFrom.toISOString().split('T')[0] : ''}
            onChange={(e) => onDateFromChange(e.target.value ? new Date(e.target.value) : null)}
            InputLabelProps={{ shrink: true }}
            sx={{ borderRadius: 3 }}
          />
        </Box>

        {/* Date To */}
        <Box>
          <TextField
            fullWidth
            label="Până la"
            type="date"
            value={dateTo ? dateTo.toISOString().split('T')[0] : ''}
            onChange={(e) => onDateToChange(e.target.value ? new Date(e.target.value) : null)}
            InputLabelProps={{ shrink: true }}
            sx={{ borderRadius: 3 }}
          />
        </Box>

        {/* Controls */}
        <Box sx={{ gridColumn: '1 / -1' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <ToggleButtonGroup
                value={viewMode}
                exclusive
                onChange={(e, newMode) => newMode && onViewModeChange(newMode)}
                size="small"
              >
                <ToggleButton value="grid">
                  <ViewModule />
                </ToggleButton>
                <ToggleButton value="list">
                  <ViewList />
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {onGroupsClick && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<Group />}
                  onClick={onGroupsClick}
                  sx={{ borderRadius: 3 }}
                >
                  Gestionează Grupurile
                </Button>
              )}
              {onPresentationClick && (
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<Slideshow />}
                  onClick={onPresentationClick}
                  sx={{ 
                    borderRadius: 3,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                    }
                  }}
                >
                  Prezentare ({selectedLocationsCount})
                </Button>
              )}
              <Button
                variant="outlined"
                startIcon={<FileDownload />}
                onClick={() => onExportClick('disponibil')}
                sx={{ borderRadius: 3 }}
              >
                Export Disponibil
              </Button>
              <Button
                variant="outlined"
                startIcon={<FileDownload />}
                onClick={() => onExportClick('oferte')}
                sx={{ borderRadius: 3 }}
              >
                Export Oferte ({selectedLocationsCount})
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>
    </Paper>
  );
});

LocationFilters.displayName = 'LocationFilters';

export default LocationFilters;
