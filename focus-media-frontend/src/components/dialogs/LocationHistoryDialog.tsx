import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Chip,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Divider,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  Badge,
} from '@mui/material';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
} from '@mui/lab';
import {
  History,
  ExpandMore,
  Edit,
  Add,
  Delete,
  Visibility,
  Money,
  Assignment,
  Person,
  Schedule,
  Info,
  Warning,
  Error,
  CheckCircle,
  PhotoCamera,
  FileDownload,
  FilterList,
  Refresh,
  Search,
} from '@mui/icons-material';
import { format, isValid, parseISO } from 'date-fns';
import { ro } from 'date-fns/locale';

interface LocationHistoryDialogProps {
  open: boolean;
  onClose: () => void;
  locationId: number;
  locationName: string;
}

interface HistoryEntry {
  id: string;
  timestamp: string;
  action: 'create' | 'update' | 'delete' | 'rental' | 'reservation' | 'status_change' | 'price_change' | 'image_upload' | 'view';
  user: {
    id: number;
    name: string;
    role: string;
    avatar?: string;
  };
  details: {
    field?: string;
    oldValue?: any;
    newValue?: any;
    description?: string;
    metadata?: any;
  };
  category: 'system' | 'user' | 'automated' | 'external';
  severity: 'low' | 'medium' | 'high' | 'critical';
  ipAddress?: string;
  userAgent?: string;
}

const actionIcons = {
  create: <Add />,
  update: <Edit />,
  delete: <Delete />,
  rental: <Money />,
  reservation: <Assignment />,
  status_change: <Schedule />,
  price_change: <Money />,
  image_upload: <PhotoCamera />,
  view: <Visibility />,
};

const actionLabels = {
  create: 'Creare',
  update: 'Modificare',
  delete: 'Ștergere',
  rental: 'Închiriere',
  reservation: 'Rezervare',
  status_change: 'Schimbare Status',
  price_change: 'Modificare Preț',
  image_upload: 'Încărcare Imagine',
  view: 'Vizualizare',
};

const severityColors = {
  low: '#4CAF50',
  medium: '#FF9800',
  high: '#FF5722',
  critical: '#F44336',
};

const categoryLabels = {
  system: 'Sistem',
  user: 'Utilizator',
  automated: 'Automatizat',
  external: 'Extern',
};

const LocationHistoryDialog: React.FC<LocationHistoryDialogProps> = ({
  open,
  onClose,
  locationId,
  locationName,
}) => {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Filters
  const [actionFilter, setActionFilter] = useState<string>('');
  const [userFilter, setUserFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selectedEntry, setSelectedEntry] = useState<HistoryEntry | null>(null);
  const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');

  useEffect(() => {
    if (open && locationId) {
      loadHistory();
    }
  }, [open, locationId]);

  useEffect(() => {
    filterHistory();
  }, [history, actionFilter, userFilter, categoryFilter, severityFilter, searchTerm, dateFrom, dateTo]);

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Mock history data - in real implementation, this would be an API call
      const mockHistory: HistoryEntry[] = [
        {
          id: '1',
          timestamp: '2024-01-15T10:30:00Z',
          action: 'create',
          user: { id: 1, name: 'Admin User', role: 'admin' },
          details: { description: 'Locația a fost creată în sistem' },
          category: 'user',
          severity: 'medium',
          ipAddress: '192.168.1.100',
        },
        {
          id: '2',
          timestamp: '2024-01-16T14:22:00Z',
          action: 'update',
          user: { id: 2, name: 'Manager Marketing', role: 'manager' },
          details: {
            field: 'pretRatecard',
            oldValue: 1500,
            newValue: 1800,
            description: 'Prețul ratecard a fost actualizat'
          },
          category: 'user',
          severity: 'medium',
        },
        {
          id: '3',
          timestamp: '2024-01-17T09:15:00Z',
          action: 'status_change',
          user: { id: 3, name: 'Vânzător Ion', role: 'vanzator' },
          details: {
            field: 'status',
            oldValue: 'disponibil',
            newValue: 'rezervat',
            description: 'Statusul a fost schimbat în rezervat pentru campania "Primăvara 2024"'
          },
          category: 'user',
          severity: 'high',
        },
        {
          id: '4',
          timestamp: '2024-01-18T16:45:00Z',
          action: 'rental',
          user: { id: 3, name: 'Vânzător Ion', role: 'vanzator' },
          details: {
            description: 'Locația a fost închiriată pentru perioada 01.02.2024 - 28.02.2024',
            metadata: {
              clientId: 15,
              clientName: 'SC Marketing Pro SRL',
              suma: 1800,
              durata: 28
            }
          },
          category: 'user',
          severity: 'high',
        },
        {
          id: '5',
          timestamp: '2024-01-19T11:30:00Z',
          action: 'image_upload',
          user: { id: 4, name: 'Fotograf Studio', role: 'colaborator' },
          details: {
            description: 'Au fost încărcate fotografii noi ale locației',
            metadata: {
              imageCount: 5,
              totalSize: '12.4 MB'
            }
          },
          category: 'user',
          severity: 'low',
        },
        {
          id: '6',
          timestamp: '2024-01-20T08:00:00Z',
          action: 'view',
          user: { id: 5, name: 'Client Potențial', role: 'client' },
          details: { description: 'Locația a fost vizualizată în prezentare' },
          category: 'external',
          severity: 'low',
        },
      ];

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setHistory(mockHistory);
    } catch (err) {
      setError('Eroare la încărcarea istoricului');
      console.error('Error loading history:', err);
    } finally {
      setLoading(false);
    }
  };

  const filterHistory = () => {
    let filtered = [...history];

    if (actionFilter) {
      filtered = filtered.filter(entry => entry.action === actionFilter);
    }

    if (userFilter) {
      filtered = filtered.filter(entry => 
        entry.user.name.toLowerCase().includes(userFilter.toLowerCase())
      );
    }

    if (categoryFilter) {
      filtered = filtered.filter(entry => entry.category === categoryFilter);
    }

    if (severityFilter) {
      filtered = filtered.filter(entry => entry.severity === severityFilter);
    }

    if (searchTerm) {
      filtered = filtered.filter(entry =>
        entry.details.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        entry.user.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (dateFrom) {
      filtered = filtered.filter(entry => 
        new Date(entry.timestamp) >= new Date(dateFrom)
      );
    }

    if (dateTo) {
      filtered = filtered.filter(entry => 
        new Date(entry.timestamp) <= new Date(dateTo)
      );
    }

    setFilteredHistory(filtered);
  };

  const handleClearFilters = () => {
    setActionFilter('');
    setUserFilter('');
    setCategoryFilter('');
    setSeverityFilter('');
    setSearchTerm('');
    setDateFrom('');
    setDateTo('');
  };

  const handleExportHistory = () => {
    const csvContent = [
      ['Timestamp', 'Action', 'User', 'Description', 'Category', 'Severity'],
      ...filteredHistory.map(entry => [
        format(new Date(entry.timestamp), 'dd/MM/yyyy HH:mm'),
        actionLabels[entry.action],
        entry.user.name,
        entry.details.description || '',
        categoryLabels[entry.category],
        entry.severity,
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `istoric_locatie_${locationId}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTimestamp = (timestamp: string) => {
    const date = parseISO(timestamp);
    return isValid(date) ? format(date, 'dd MMM yyyy, HH:mm', { locale: ro }) : 'Data invalidă';
  };

  const renderTimelineView = () => (
    <Timeline>
      {filteredHistory.map((entry, index) => (
        <TimelineItem key={entry.id}>
          <TimelineSeparator>
            <TimelineDot 
              sx={{ 
                bgcolor: severityColors[entry.severity],
                color: 'white',
              }}
            >
              {actionIcons[entry.action]}
            </TimelineDot>
            {index < filteredHistory.length - 1 && <TimelineConnector />}
          </TimelineSeparator>
          <TimelineContent>
            <Card 
              sx={{ 
                mb: 2,
                cursor: 'pointer',
                '&:hover': { boxShadow: 3 }
              }}
              onClick={() => setSelectedEntry(entry)}
            >
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                  <Typography variant="h6" component="div">
                    {actionLabels[entry.action]}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Chip 
                      label={categoryLabels[entry.category]} 
                      size="small" 
                      variant="outlined" 
                    />
                    <Chip 
                      label={entry.severity} 
                      size="small" 
                      sx={{ 
                        bgcolor: severityColors[entry.severity], 
                        color: 'white' 
                      }}
                    />
                  </Box>
                </Box>

                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {formatTimestamp(entry.timestamp)}
                </Typography>

                <Typography variant="body1" paragraph>
                  {entry.details.description}
                </Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
                    {entry.user.name.charAt(0)}
                  </Avatar>
                  <Typography variant="caption">
                    {entry.user.name} ({entry.user.role})
                  </Typography>
                </Box>

                {entry.details.field && (
                  <Box sx={{ mt: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                    <Typography variant="caption" display="block">
                      <strong>{entry.details.field}:</strong> 
                      {entry.details.oldValue && (
                        <span> {entry.details.oldValue} → </span>
                      )}
                      <span style={{ color: severityColors.medium }}>
                        {entry.details.newValue}
                      </span>
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  );

  const renderTableView = () => (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Timestamp</TableCell>
            <TableCell>Acțiune</TableCell>
            <TableCell>Utilizator</TableCell>
            <TableCell>Descriere</TableCell>
            <TableCell>Categorie</TableCell>
            <TableCell>Severitate</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {filteredHistory.map((entry) => (
            <TableRow 
              key={entry.id}
              hover
              onClick={() => setSelectedEntry(entry)}
              sx={{ cursor: 'pointer' }}
            >
              <TableCell>
                <Typography variant="body2">
                  {formatTimestamp(entry.timestamp)}
                </Typography>
              </TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {actionIcons[entry.action]}
                  {actionLabels[entry.action]}
                </Box>
              </TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
                    {entry.user.name.charAt(0)}
                  </Avatar>
                  {entry.user.name}
                </Box>
              </TableCell>
              <TableCell>{entry.details.description}</TableCell>
              <TableCell>
                <Chip 
                  label={categoryLabels[entry.category]} 
                  size="small" 
                  variant="outlined" 
                />
              </TableCell>
              <TableCell>
                <Chip 
                  label={entry.severity} 
                  size="small" 
                  sx={{ 
                    bgcolor: severityColors[entry.severity], 
                    color: 'white' 
                  }}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  const getHistoryStats = () => {
    const stats = {
      total: history.length,
      byAction: {} as Record<string, number>,
      byUser: {} as Record<string, number>,
      bySeverity: {} as Record<string, number>,
    };

    history.forEach(entry => {
      stats.byAction[entry.action] = (stats.byAction[entry.action] || 0) + 1;
      stats.byUser[entry.user.name] = (stats.byUser[entry.user.name] || 0) + 1;
      stats.bySeverity[entry.severity] = (stats.bySeverity[entry.severity] || 0) + 1;
    });

    return stats;
  };

  const stats = getHistoryStats();

  return (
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
        gap: 2,
      }}>
        <History />
        Istoric Locație: {locationName}
        <Badge badgeContent={filteredHistory.length} color="secondary" sx={{ ml: 'auto' }}>
          <Chip label={`${history.length} total`} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }} />
        </Badge>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        {error && (
          <Alert severity="error" sx={{ m: 2 }}>
            {error}
          </Alert>
        )}

        {/* Filters */}
        <Accordion>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <FilterList />
              <Typography variant="h6">
                Filtre și Opțiuni ({filteredHistory.length} din {history.length})
              </Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  fullWidth
                  label="Căutare"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Căutare în descrieri..."
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Acțiune</InputLabel>
                  <Select
                    value={actionFilter}
                    onChange={(e) => setActionFilter(e.target.value)}
                    label="Acțiune"
                  >
                    <MenuItem value="">Toate</MenuItem>
                    {Object.entries(actionLabels).map(([value, label]) => (
                      <MenuItem key={value} value={value}>{label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Categorie</InputLabel>
                  <Select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    label="Categorie"
                  >
                    <MenuItem value="">Toate</MenuItem>
                    {Object.entries(categoryLabels).map(([value, label]) => (
                      <MenuItem key={value} value={value}>{label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Severitate</InputLabel>
                  <Select
                    value={severityFilter}
                    onChange={(e) => setSeverityFilter(e.target.value)}
                    label="Severitate"
                  >
                    <MenuItem value="">Toate</MenuItem>
                    <MenuItem value="low">Low</MenuItem>
                    <MenuItem value="medium">Medium</MenuItem>
                    <MenuItem value="high">High</MenuItem>
                    <MenuItem value="critical">Critical</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  type="date"
                  label="De la data"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  type="date"
                  label="Până la data"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>

            <Box sx={{ mt: 2, display: 'flex', gap: 2, justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button onClick={handleClearFilters} variant="outlined" size="small">
                  Resetează Filtrele
                </Button>
                <Button 
                  onClick={loadHistory} 
                  variant="outlined" 
                  size="small"
                  startIcon={<Refresh />}
                  disabled={loading}
                >
                  Reîncarcă
                </Button>
              </Box>
              
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  onClick={() => setViewMode(viewMode === 'timeline' ? 'table' : 'timeline')}
                  variant="outlined"
                  size="small"
                >
                  {viewMode === 'timeline' ? 'Vedere Tabel' : 'Vedere Timeline'}
                </Button>
                <Button
                  onClick={handleExportHistory}
                  variant="outlined"
                  size="small"
                  startIcon={<FileDownload />}
                >
                  Export CSV
                </Button>
              </Box>
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Statistics Summary */}
        <Box sx={{ p: 2, bgcolor: 'grey.50', borderBottom: 1, borderColor: 'grey.200' }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography variant="subtitle2" gutterBottom>
                Acțiuni Populare:
              </Typography>
              {Object.entries(stats.byAction).slice(0, 3).map(([action, count]) => (
                <Chip 
                  key={action} 
                  label={`${actionLabels[action as keyof typeof actionLabels]}: ${count}`} 
                  size="small" 
                  sx={{ mr: 1, mb: 0.5 }}
                />
              ))}
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography variant="subtitle2" gutterBottom>
                Utilizatori Activi:
              </Typography>
              {Object.entries(stats.byUser).slice(0, 2).map(([user, count]) => (
                <Chip 
                  key={user} 
                  label={`${user}: ${count}`} 
                  size="small" 
                  sx={{ mr: 1, mb: 0.5 }}
                />
              ))}
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Typography variant="subtitle2" gutterBottom>
                Severitate:
              </Typography>
              {Object.entries(stats.bySeverity).map(([severity, count]) => (
                <Chip 
                  key={severity} 
                  label={`${severity}: ${count}`} 
                  size="small" 
                  sx={{ 
                    mr: 1, 
                    mb: 0.5,
                    bgcolor: severityColors[severity as keyof typeof severityColors],
                    color: 'white'
                  }}
                />
              ))}
            </Grid>
          </Grid>
        </Box>

        {/* History Content */}
        <Box sx={{ p: 2 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <Alert severity="info">Se încarcă istoricul...</Alert>
            </Box>
          ) : filteredHistory.length === 0 ? (
            <Alert severity="info">
              Nu s-au găsit înregistrări în istoric cu criteriile selectate.
            </Alert>
          ) : (
            viewMode === 'timeline' ? renderTimelineView() : renderTableView()
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button onClick={onClose}>
          Închide
        </Button>
      </DialogActions>

      {/* Selected Entry Details Dialog */}
      <Dialog
        open={!!selectedEntry}
        onClose={() => setSelectedEntry(null)}
        maxWidth="sm"
        fullWidth
      >
        {selectedEntry && (
          <>
            <DialogTitle>
              Detalii Înregistrare Istoric
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box>
                  <Typography variant="h6" gutterBottom>
                    {actionLabels[selectedEntry.action]}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formatTimestamp(selectedEntry.timestamp)}
                  </Typography>
                </Box>

                <Divider />

                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    Utilizator:
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ width: 32, height: 32 }}>
                      {selectedEntry.user.name.charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography variant="body2">{selectedEntry.user.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {selectedEntry.user.role}
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                {selectedEntry.details.description && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Descriere:
                    </Typography>
                    <Typography variant="body2">
                      {selectedEntry.details.description}
                    </Typography>
                  </Box>
                )}

                {selectedEntry.details.field && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Modificări:
                    </Typography>
                    <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                      <Typography variant="body2">
                        <strong>Câmp:</strong> {selectedEntry.details.field}
                      </Typography>
                      {selectedEntry.details.oldValue && (
                        <Typography variant="body2">
                          <strong>Valoare anterioară:</strong> {selectedEntry.details.oldValue}
                        </Typography>
                      )}
                      <Typography variant="body2">
                        <strong>Valoare nouă:</strong> {selectedEntry.details.newValue}
                      </Typography>
                    </Paper>
                  </Box>
                )}

                {selectedEntry.details.metadata && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Metadata:
                    </Typography>
                    <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                      <pre style={{ margin: 0, fontSize: '0.75rem' }}>
                        {JSON.stringify(selectedEntry.details.metadata, null, 2)}
                      </pre>
                    </Paper>
                  </Box>
                )}

                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Chip 
                    label={categoryLabels[selectedEntry.category]} 
                    size="small" 
                    variant="outlined" 
                  />
                  <Chip 
                    label={selectedEntry.severity} 
                    size="small" 
                    sx={{ 
                      bgcolor: severityColors[selectedEntry.severity], 
                      color: 'white' 
                    }}
                  />
                </Box>

                {selectedEntry.ipAddress && (
                  <Typography variant="caption" color="text.secondary">
                    IP: {selectedEntry.ipAddress}
                  </Typography>
                )}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedEntry(null)}>
                Închide
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Dialog>
  );
};

export default LocationHistoryDialog;
