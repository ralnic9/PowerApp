import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Fab,
  InputAdornment,
  Snackbar,
} from '@mui/material';
import {
  Add as AddIcon,
  Receipt as ReceiptIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Euro as EuroIcon,
} from '@mui/icons-material';
import { invoicesAPI, clientsAPI, Invoice, Client } from '../services/api';

const Invoices: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'warning' | 'info' });
  const [lastExchangeRate, setLastExchangeRate] = useState<number>(4.95);

  const showSnackbar = (message: string, severity: 'success' | 'error' | 'warning' | 'info' = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const [formData, setFormData] = useState({
    client_id: '',
    amount: '',
    currency: 'RON' as 'RON' | 'EUR',
    exchange_rate: 4.95, // Curs valutar implicit
    issue_date: new Date().toISOString().split('T')[0],
    due_date: '',
    type: 'rental' as 'rental' | 'received' | 'penalty',
    description: '',
    status: 'pending' as 'pending' | 'paid' | 'overdue' | 'cancelled'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [invoicesData, clientsData] = await Promise.all([
        invoicesAPI.getAll(),
        clientsAPI.getAll()
      ]);
      setInvoices(invoicesData);
      setClients(clientsData);
    } catch (err) {
      setError('Eroare la încărcarea datelor');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (invoice?: Invoice) => {
    if (invoice) {
      setEditingInvoice(invoice);
      setFormData({
        client_id: invoice.client_id.toString(),
        amount: invoice.amount.toString(),
        currency: (invoice as any).currency || 'RON',
        exchange_rate: (invoice as any).exchange_rate || lastExchangeRate,
        issue_date: invoice.issue_date,
        due_date: invoice.due_date,
        type: invoice.type,
        description: invoice.description || '',
        status: invoice.status
      });
    } else {
      setEditingInvoice(null);
      setFormData({
        client_id: '',
        amount: '',
        currency: 'RON',
        exchange_rate: lastExchangeRate,
        issue_date: new Date().toISOString().split('T')[0],
        due_date: '',
        type: 'rental',
        description: '',
        status: 'pending'
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingInvoice(null);
  };

  const handleSubmit = async () => {
    try {
      // Calculează suma finală în RON dacă este în EUR
      const finalAmount = getTotalInRon(
        parseFloat(formData.amount) || 0, 
        formData.currency, 
        formData.exchange_rate
      );

      // Pregătește datele pentru API (doar câmpurile suportate)
      const data = {
        client_id: parseInt(formData.client_id),
        amount: finalAmount, // Suma convertită în RON
        issue_date: formData.issue_date,
        due_date: formData.due_date,
        type: formData.type,
        description: formData.description,
        status: formData.status,
        // Câmpuri suplimentare pentru viitor (când API-ul le va suporta)
        currency: formData.currency,
        exchange_rate: formData.exchange_rate
      };

      // Salvează ultimul curs valutar
      setLastExchangeRate(parseFloat(formData.exchange_rate.toString()));

      if (editingInvoice) {
        await invoicesAPI.update(editingInvoice.id, data);
      } else {
        await invoicesAPI.create(data);
      }

      handleCloseDialog();
      fetchData();
    } catch (err) {
      setError('Eroare la salvarea facturii');
      console.error(err);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'success';
      case 'overdue': return 'error';
      case 'pending': return 'warning';
      case 'cancelled': return 'default';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return <CheckCircleIcon />;
      case 'overdue': return <WarningIcon />;
      default: return <ReceiptIcon />;
    }
  };

  const handleStatusChange = async (invoice: Invoice) => {
    try {
      let newStatus: string;
      
      // Ciclul statusurilor: pending -> paid -> overdue -> cancelled -> pending
      switch (invoice.status) {
        case 'pending':
          newStatus = 'paid';
          break;
        case 'paid':
          newStatus = 'overdue';
          break;
        case 'overdue':
          newStatus = 'cancelled';
          break;
        case 'cancelled':
          newStatus = 'pending';
          break;
        default:
          newStatus = 'pending';
      }

      await invoicesAPI.update(invoice.id, { status: newStatus as 'pending' | 'paid' | 'overdue' | 'cancelled' });
      await fetchData();
      
      const statusLabels = {
        'pending': 'În așteptare',
        'paid': 'Achitat',
        'overdue': 'Restanță',
        'cancelled': 'Anulat'
      };
      
      showSnackbar(`✅ Statusul facturii ${invoice.invoice_number} a fost schimbat în "${statusLabels[newStatus as keyof typeof statusLabels]}"`, 'success');
    } catch (error) {
      showSnackbar('❌ Eroare la schimbarea statusului facturii!', 'error');
      console.error('Error updating invoice status:', error);
    }
  };

  const formatCurrency = (amount: number, currency: string = 'RON') => {
    return new Intl.NumberFormat('ro-RO', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  // Funcție pentru conversia EUR la RON
  const convertEurToRon = (eurAmount: number, exchangeRate: number): number => {
    return eurAmount * exchangeRate;
  };

  // Funcție pentru calculul sumei totale în RON
  const getTotalInRon = (amount: number, currency: string, exchangeRate: number): number => {
    if (currency === 'EUR') {
      return convertEurToRon(amount, exchangeRate);
    }
    return amount;
  };

  // Calculate statistics with useMemo to prevent recalculation on every render
  const statistics = useMemo(() => {
    const overdueInvoices = invoices.filter(inv => inv.is_overdue && inv.status !== 'paid');
    const paidInvoices = invoices.filter(inv => inv.status === 'paid');
    const totalPenalties = overdueInvoices.reduce((sum, inv) => sum + inv.penalty_amount, 0);
    const totalOverdueAmount = overdueInvoices.reduce((sum, inv) => sum + inv.total_with_penalties, 0);
    const totalPaidAmount = paidInvoices.reduce((sum, inv) => sum + inv.amount, 0);
    
    const stats = {
      totalInvoices: invoices.length,
      overdueCount: overdueInvoices.length,
      paidCount: paidInvoices.length,
      totalPenalties,
      totalOverdueAmount,
      totalPaidAmount,
      overdueInvoices,
      paidInvoices,
      invoicesWithPenalties: invoices.filter(inv => inv.penalty_amount > 0).length
    };
    
    return stats;
  }, [invoices]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" fontWeight="bold">
          Facturi Clienți
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: 3,
          }}
        >
          Factură Nouă
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      <Box sx={{ 
        display: 'flex', 
        flexWrap: 'wrap', 
        gap: 3, 
        mb: 3,
        '& > *': { 
          flex: { xs: '1 1 100%', md: '1 1 calc(33.333% - 16px)' },
          minWidth: 0
        }
      }}>
        <Card sx={{ background: 'linear-gradient(135deg, #f56565 0%, #e53e3e 100%)', color: 'white' }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6">Restante</Typography>
                <Typography variant="h4">
                  {statistics.overdueCount}
                </Typography>
                <Typography variant="body2">
                  {formatCurrency(statistics.totalOverdueAmount)}
                </Typography>
              </Box>
              <WarningIcon sx={{ fontSize: 48, opacity: 0.8 }} />
            </Box>
          </CardContent>
        </Card>
        
        <Card sx={{ background: 'linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)', color: 'white' }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6">Penalități</Typography>
                <Typography variant="h4">
                  {formatCurrency(statistics.totalPenalties)}
                </Typography>
                <Typography variant="body2">
                  {statistics.invoicesWithPenalties} facturi cu penalități
                </Typography>
              </Box>
              <EuroIcon sx={{ fontSize: 48, opacity: 0.8 }} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)', color: 'white' }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6">Achitate</Typography>
                <Typography variant="h4">
                  {statistics.paidCount}
                </Typography>
                <Typography variant="body2">
                  {formatCurrency(statistics.totalPaidAmount)}
                </Typography>
                </Box>
                <CheckCircleIcon sx={{ fontSize: 48, opacity: 0.8 }} />
              </Box>
            </CardContent>
          </Card>
      </Box>

      {/* Invoices Table */}
      <Card>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Număr</TableCell>
                  <TableCell>Client</TableCell>
                  <TableCell>Sumă</TableCell>
                  <TableCell>Data Emisă</TableCell>
                  <TableCell>Scadență</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Penalități</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>Acțiuni</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.map((invoice) => (
                  <TableRow 
                    key={invoice.id}
                    sx={{ 
                      backgroundColor: invoice.is_overdue && invoice.status !== 'paid' 
                        ? 'rgba(245, 101, 101, 0.1)' 
                        : 'inherit' 
                    }}
                  >
                    <TableCell>{invoice.invoice_number}</TableCell>
                    <TableCell>{invoice.client_name}</TableCell>
                    <TableCell>
                      {formatCurrency(invoice.amount, (invoice as any).currency || 'RON')}
                      {(invoice as any).currency === 'EUR' && (
                        <>
                          <Typography variant="caption" color="text.secondary" display="block">
                            Curs: {(invoice as any).exchange_rate || 'N/A'} RON
                          </Typography>
                          <Typography variant="caption" color="success.main" fontWeight="bold" display="block">
                            = {formatCurrency(
                              getTotalInRon(
                                invoice.amount, 
                                (invoice as any).currency || 'RON', 
                                (invoice as any).exchange_rate || 1
                              ), 
                              'RON'
                            )}
                          </Typography>
                        </>
                      )}
                    </TableCell>
                    <TableCell>{new Date(invoice.issue_date).toLocaleDateString('ro-RO')}</TableCell>
                    <TableCell>
                      {new Date(invoice.due_date).toLocaleDateString('ro-RO')}
                      {invoice.is_overdue && invoice.status !== 'paid' && (
                        <Typography variant="caption" color="error" display="block">
                          ({invoice.days_overdue} zile restanță)
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={getStatusIcon(invoice.status)}
                        label={invoice.status === 'paid' ? 'Achitat' : 
                              invoice.status === 'pending' ? 'În așteptare' :
                              invoice.status === 'overdue' ? 'Restanță' : 'Anulat'}
                        color={getStatusColor(invoice.status) as any}
                        size="small"
                        onClick={() => handleStatusChange(invoice)}
                        sx={{ cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
                      />
                    </TableCell>
                    <TableCell>
                      {invoice.penalty_amount > 0 ? (
                        <Typography color="error" fontWeight="bold">
                          {formatCurrency(invoice.penalty_amount)}
                        </Typography>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography fontWeight="bold">
                        {formatCurrency(invoice.total_with_penalties)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        onClick={() => handleOpenDialog(invoice)}
                      >
                        Editează
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingInvoice ? 'Editează Factura' : 'Factură Nouă'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 2, 
            mt: 1 
          }}>
            <Box sx={{ 
              display: 'flex', 
              flexWrap: 'wrap', 
              gap: 2,
              '& > *': { 
                flex: { xs: '1 1 100%', md: '1 1 calc(50% - 8px)' },
                minWidth: 0
              }
            }}>
              <FormControl fullWidth>
                <InputLabel>Client</InputLabel>
                <Select
                  value={formData.client_id}
                  onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                  label="Client"
                >
                  {clients.map((client) => (
                    <MenuItem key={client.id} value={client.id}>
                      {client.nume}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
                <TextField
                  fullWidth
                  label="Sumă"
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">{formData.currency}</InputAdornment>,
                  }}
                />
                
                <FormControl sx={{ minWidth: 120 }}>
                  <InputLabel>Monedă</InputLabel>
                  <Select
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value as 'RON' | 'EUR' })}
                    label="Monedă"
                  >
                    <MenuItem value="RON">RON</MenuItem>
                    <MenuItem value="EUR">EUR</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              {formData.currency === 'EUR' && (
                <>
                  <TextField
                    fullWidth
                    label="Curs Valutar (1 EUR = ? RON)"
                    type="number"
                    value={formData.exchange_rate}
                    onChange={(e) => setFormData({ ...formData, exchange_rate: parseFloat(e.target.value) || 0 })}
                    helperText={`Ultimul curs salvat: ${lastExchangeRate} RON`}
                    inputProps={{ step: "0.01" }}
                    InputProps={{
                      endAdornment: <InputAdornment position="end">RON</InputAdornment>,
                    }}
                  />
                  
                  {/* Afișare sumă convertită */}
                  {formData.amount && formData.exchange_rate > 0 && (
                    <Box sx={{ 
                      p: 2, 
                      backgroundColor: 'success.50', 
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: 'success.200'
                    }}>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        Sumă convertită în RON:
                      </Typography>
                      <Typography variant="h6" color="success.main" fontWeight="bold">
                        {formatCurrency(
                          getTotalInRon(
                            parseFloat(formData.amount) || 0, 
                            formData.currency, 
                            formData.exchange_rate
                          ), 
                          'RON'
                        )}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formData.amount} EUR × {formData.exchange_rate} = {getTotalInRon(
                          parseFloat(formData.amount) || 0, 
                          formData.currency, 
                          formData.exchange_rate
                        ).toLocaleString()} RON
                      </Typography>
                    </Box>
                  )}
                </>
              )}

              <TextField
                fullWidth
                label="Data Emisă"
                type="date"
                value={formData.issue_date}
                onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                fullWidth
                label="Data Scadentă"
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />

              <FormControl fullWidth>
                <InputLabel>Tip</InputLabel>
                <Select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  label="Tip"
                >
                  <MenuItem value="rental">Închiriere</MenuItem>
                  <MenuItem value="penalty">Penalitate</MenuItem>
                  <MenuItem value="received">Primită</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  label="Status"
                >
                  <MenuItem value="pending">În așteptare</MenuItem>
                  <MenuItem value="paid">Achitat</MenuItem>
                  <MenuItem value="overdue">Restanță</MenuItem>
                  <MenuItem value="cancelled">Anulat</MenuItem>
                </Select>
              </FormControl>
            </Box>

            <TextField
              fullWidth
              label="Descriere"
              multiline
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>
            Anulează
          </Button>
          <Button onClick={handleSubmit} variant="contained">
            {editingInvoice ? 'Actualizează' : 'Creează'}
          </Button>
        </DialogActions>
      </Dialog>

      <Fab
        color="primary"
        sx={{
          position: 'fixed',
          bottom: 16,
          right: 16,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
        onClick={() => handleOpenDialog()}
      >
        <AddIcon />
      </Fab>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Invoices;
