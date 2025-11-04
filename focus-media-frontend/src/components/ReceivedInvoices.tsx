import React, { useState, useEffect } from 'react';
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
  Business as BusinessIcon,
  Download as DownloadIcon,
  Backup as BackupIcon,
  CloudUpload as CloudUploadIcon,
  PictureAsPdf as PdfIcon,
  AttachFile as AttachFileIcon,
} from '@mui/icons-material';
import { receivedInvoicesAPI, locationsAPI, invoicesAPI, ReceivedInvoice, Location } from '../services/api';

const ReceivedInvoices: React.FC = () => {
  const [invoices, setInvoices] = useState<ReceivedInvoice[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<ReceivedInvoice | null>(null);
  const [openBackupDialog, setOpenBackupDialog] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [lastExchangeRate, setLastExchangeRate] = useState<number>(4.95);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadedPdfUrl, setUploadedPdfUrl] = useState<string>('');
  const [vendors, setVendors] = useState<any[]>([]);
  const [openVendorDialog, setOpenVendorDialog] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'warning' | 'info' });
  
  const showSnackbar = (message: string, severity: 'success' | 'error' | 'warning' | 'info' = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const [vendorFormData, setVendorFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    tax_number: '',
    payment_terms: 30,
    penalty_rate: 0.1
  });

  const [formData, setFormData] = useState({
    invoice_name: '',
    vendor_name: '',
    amount: '',
    penalty_amount: 0,
    currency: 'RON' as 'RON' | 'EUR',
    exchange_rate: 4.95, // Curs valutar implicit
    issue_date: new Date().toISOString().split('T')[0],
    due_date: '',
    status: 'pending' as 'pending' | 'paid' | 'overdue',
    category: '',
    description: '',
    location_id: '',
    pdf_file: '' // URL către PDF-ul încărcat
  });

  const [backupFormData, setBackupFormData] = useState({
    start_date: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end_date: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0],
    format: 'excel' as 'json' | 'csv' | 'excel'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [invoicesData, locationsResponse] = await Promise.all([
        receivedInvoicesAPI.getAll(),
        locationsAPI.getAll()
      ]);
      
      // Extrage array-ul de locații din răspuns
      const locationsData = Array.isArray(locationsResponse) ? locationsResponse : locationsResponse.data;
      
      setInvoices(invoicesData);
      setLocations(locationsData);
    } catch (err) {
      setError('Eroare la încărcarea datelor');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (invoice?: ReceivedInvoice) => {
    if (invoice) {
      setEditingInvoice(invoice);
      setFormData({
        invoice_name: invoice.invoice_name,
        vendor_name: invoice.vendor_name,
        amount: invoice.amount.toString(),
        penalty_amount: invoice.penalty_amount || 0,
        currency: (invoice as any).currency || 'RON',
        exchange_rate: (invoice as any).exchange_rate || lastExchangeRate,
        issue_date: invoice.issue_date,
        due_date: invoice.due_date,
        status: invoice.status,
        category: invoice.category || '',
        description: invoice.description || '',
        location_id: invoice.location_id?.toString() || '',
        pdf_file: (invoice as any).pdf_file || ''
      });
    } else {
      setEditingInvoice(null);
      setFormData({
        invoice_name: '',
        vendor_name: '',
        amount: '',
        penalty_amount: 0,
        currency: 'RON',
        exchange_rate: lastExchangeRate,
        issue_date: new Date().toISOString().split('T')[0],
        due_date: '',
        status: 'pending',
        category: '',
        description: '',
        location_id: '',
        pdf_file: ''
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingInvoice(null);
    setUploadedPdfUrl('');
  };

  const handlePdfUpload = async (file: File) => {
    try {
      setUploadingPdf(true);
      // Simulare upload PDF - în realitate ar trebui să faci call către API
      const formData = new FormData();
      formData.append('pdf', file);
      
      // Simulare delay pentru upload
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simulare URL returnat
      const pdfUrl = `/uploads/invoices/${Date.now()}_${file.name}`;
      setUploadedPdfUrl(pdfUrl);
      setFormData(prev => ({ ...prev, pdf_file: pdfUrl }));
      
      // Aici ar trebui să faci extragerea automată a datelor din PDF
      // Pentru moment, doar salvăm URL-ul PDF-ului
      // Utilizatorul va completa manual datele facturii
      
      showSnackbar('✅ PDF încărcat cu succes! Completează manual datele facturii.', 'success');
      
    } catch (err) {
      setError('Eroare la încărcarea PDF-ului');
      console.error(err);
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleVendorSubmit = async () => {
    try {
      // Simulare salvare furnizor
      const newVendor = {
        id: Date.now(),
        ...vendorFormData
      };
      
      setVendors(prev => [...prev, newVendor]);
      setOpenVendorDialog(false);
      setVendorFormData({
        name: '',
        email: '',
        phone: '',
        address: '',
        tax_number: '',
        payment_terms: 30,
        penalty_rate: 0.1
      });
      
    } catch (err) {
      setError('Eroare la salvarea furnizorului');
      console.error(err);
    }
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
        invoice_name: formData.invoice_name,
        vendor_name: formData.vendor_name,
        amount: finalAmount, // Suma convertită în RON
        penalty_amount: formData.penalty_amount || 0,
        issue_date: formData.issue_date,
        due_date: formData.due_date,
        status: formData.status,
        category: formData.category,
        description: formData.description,
        location_id: formData.location_id ? parseInt(formData.location_id) : undefined,
        // Câmpuri suplimentare pentru viitor (când API-ul le va suporta)
        currency: formData.currency,
        exchange_rate: formData.exchange_rate,
        pdf_file: formData.pdf_file
      };

      // Salvează ultimul curs valutar
      setLastExchangeRate(parseFloat(formData.exchange_rate.toString()));

      if (editingInvoice) {
        await receivedInvoicesAPI.update(editingInvoice.id, data);
      } else {
        await receivedInvoicesAPI.create(data);
      }

      handleCloseDialog();
      fetchData();
    } catch (err) {
      setError('Eroare la salvarea facturii');
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Sigur doriți să ștergeți această factură?')) {
      try {
        await receivedInvoicesAPI.delete(id);
        fetchData();
      } catch (err) {
        setError('Eroare la ștergerea facturii');
        console.error(err);
      }
    }
  };

  const handleGenerateBackup = async () => {
    try {
      setBackupLoading(true);
      const data = await invoicesAPI.generateBackup(
        backupFormData.start_date,
        backupFormData.end_date,
        backupFormData.format
      );

      if (backupFormData.format === 'excel') {
        // Create download link for Excel
        const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `financial_backup_${backupFormData.start_date}_${backupFormData.end_date}.xlsx`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (backupFormData.format === 'csv') {
        // Create download link for CSV
        const blob = new Blob([data], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `financial_backup_${backupFormData.start_date}_${backupFormData.end_date}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Download JSON file
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `financial_backup_${backupFormData.start_date}_${backupFormData.end_date}.json`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      setOpenBackupDialog(false);
    } catch (err) {
      setError('Eroare la generarea backup-ului');
      console.error(err);
    } finally {
      setBackupLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'success';
      case 'overdue': return 'error';
      case 'pending': return 'warning';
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

  const handleStatusChange = async (invoice: ReceivedInvoice) => {
    try {
      let newStatus: string;
      
      // Ciclul statusurilor pentru facturi furnizori: pending -> paid -> overdue -> pending
      switch (invoice.status) {
        case 'pending':
          newStatus = 'paid';
          break;
        case 'paid':
          newStatus = 'overdue';
          break;
        case 'overdue':
          newStatus = 'pending';
          break;
        default:
          newStatus = 'pending';
      }

      await receivedInvoicesAPI.update(invoice.id, { status: newStatus as 'pending' | 'paid' | 'overdue' });
      await fetchData();
      
      const statusLabels = {
        'pending': 'În așteptare',
        'paid': 'Achitat',
        'overdue': 'Restanță'
      };
      
      showSnackbar(`✅ Statusul facturii ${invoice.invoice_name} a fost schimbat în "${statusLabels[newStatus as keyof typeof statusLabels]}"`, 'success');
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

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  const overdueInvoices = invoices.filter(inv => inv.is_overdue && inv.status !== 'paid');
  const pendingInvoices = invoices.filter(inv => inv.status === 'pending' && !inv.is_overdue);
  const paidInvoices = invoices.filter(inv => inv.status === 'paid');

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" fontWeight="bold">
          Facturi Furnizori
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<BackupIcon />}
            onClick={() => setOpenBackupDialog(true)}
            sx={{
              borderColor: 'primary.main',
              color: 'primary.main',
              borderRadius: 3,
              '&:hover': {
                borderColor: 'primary.dark',
                backgroundColor: 'primary.light',
                color: 'primary.dark',
              },
            }}
          >
            Backup Financiar
          </Button>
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
                  {overdueInvoices.length}
                </Typography>
                <Typography variant="body2">
                  {formatCurrency(
                    overdueInvoices.reduce((sum, inv) => sum + inv.amount, 0)
                  )}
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
                <Typography variant="h6">În Așteptare</Typography>
                <Typography variant="h4">
                  {pendingInvoices.length}
                </Typography>
                <Typography variant="body2">
                  {formatCurrency(
                    pendingInvoices.reduce((sum, inv) => sum + inv.amount, 0)
                  )}
                </Typography>
              </Box>
              <BusinessIcon sx={{ fontSize: 48, opacity: 0.8 }} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)', color: 'white' }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6">Achitate</Typography>
                <Typography variant="h4">
                  {paidInvoices.length}
                </Typography>
                <Typography variant="body2">
                  {formatCurrency(
                    paidInvoices.reduce((sum, inv) => sum + inv.amount, 0)
                  )}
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
                  <TableCell>Nume Factură</TableCell>
                  <TableCell>Furnizor</TableCell>
                  <TableCell>Categorie</TableCell>
                  <TableCell>Sumă</TableCell>
                  <TableCell>Penalități</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>Data Emisă</TableCell>
                  <TableCell>Scadență</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>PDF</TableCell>
                  <TableCell>Locație</TableCell>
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
                    <TableCell>
                      <Typography fontWeight="bold">
                        {invoice.invoice_name}
                      </Typography>
                    </TableCell>
                    <TableCell>{invoice.vendor_name}</TableCell>
                    <TableCell>
                      {invoice.category && (
                        <Chip label={invoice.category} size="small" variant="outlined" />
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography fontWeight="bold">
                        {formatCurrency(invoice.amount, (invoice as any).currency || 'RON')}
                      </Typography>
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
                    <TableCell>
                      {invoice.penalty_amount && invoice.penalty_amount > 0 ? (
                        <Typography color="error" fontWeight="bold">
                          {formatCurrency(invoice.penalty_amount, 'RON')}
                        </Typography>
                      ) : (
                        <Typography color="text.secondary">
                          -
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography fontWeight="bold" color="primary">
                        {formatCurrency(invoice.total_with_penalties || invoice.amount, 'RON')}
                      </Typography>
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
                              invoice.status === 'pending' ? 'În așteptare' : 'Restanță'}
                        color={getStatusColor(invoice.status) as any}
                        size="small"
                        onClick={() => handleStatusChange(invoice)}
                        sx={{ cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
                      />
                    </TableCell>
                    <TableCell>
                      {(invoice as any).pdf_file ? (
                        <Button
                          size="small"
                          startIcon={<PdfIcon />}
                          onClick={() => window.open((invoice as any).pdf_file, '_blank')}
                          sx={{ color: 'error.main' }}
                        >
                          Vezi PDF
                        </Button>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          Fără PDF
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {invoice.location_name && (
                        <Typography variant="caption">
                          {invoice.location_name}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                          size="small"
                          onClick={() => handleOpenDialog(invoice)}
                        >
                          Editează
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          onClick={() => handleDelete(invoice.id)}
                        >
                          Șterge
                        </Button>
                      </Box>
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
              <TextField
                fullWidth
                label="Nume Factură"
                value={formData.invoice_name}
                onChange={(e) => setFormData({ ...formData, invoice_name: e.target.value })}
                required
              />
              
              <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
                <TextField
                  fullWidth
                  label="Furnizor"
                  value={formData.vendor_name}
                  onChange={(e) => setFormData({ ...formData, vendor_name: e.target.value })}
                  required
                />
                <Button
                  variant="outlined"
                  startIcon={<BusinessIcon />}
                  onClick={() => setOpenVendorDialog(true)}
                  sx={{ minWidth: 140 }}
                >
                  Adaugă Furnizor
                </Button>
              </Box>

              {/* Upload PDF */}
              <Box sx={{ 
                border: '2px dashed', 
                borderColor: 'primary.main', 
                borderRadius: 2, 
                p: 3, 
                textAlign: 'center',
                backgroundColor: 'primary.50'
              }}>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handlePdfUpload(file);
                    }
                  }}
                  style={{ display: 'none' }}
                  id="pdf-upload"
                />
                
                {uploadedPdfUrl ? (
                  <Box>
                    <PdfIcon sx={{ fontSize: 48, color: 'error.main', mb: 2 }} />
                    <Typography variant="h6" color="success.main" gutterBottom>
                      ✅ PDF încărcat cu succes!
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {uploadedPdfUrl.split('/').pop()}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                      <Button
                        size="small"
                        startIcon={<DownloadIcon />}
                        onClick={() => window.open(uploadedPdfUrl, '_blank')}
                      >
                        Vezi PDF
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        onClick={() => {
                          setUploadedPdfUrl('');
                          setFormData(prev => ({ ...prev, pdf_file: '' }));
                        }}
                      >
                        Șterge
                      </Button>
                    </Box>
                  </Box>
                ) : uploadingPdf ? (
                  <Box>
                    <CircularProgress sx={{ mb: 2 }} />
                    <Typography variant="body1">
                      Se încarcă PDF-ul și se extrag datele...
                    </Typography>
                  </Box>
                ) : (
                  <Box>
                    <CloudUploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                    <Typography variant="h6" gutterBottom>
                      Încarcă Factura PDF
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Trage PDF-ul aici sau click pentru a selecta
                    </Typography>
                    <Button
                      variant="contained"
                      component="label"
                      htmlFor="pdf-upload"
                      startIcon={<AttachFileIcon />}
                    >
                      Selectează PDF
                    </Button>
                    <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                      Datele vor fi extrase automat din PDF
                    </Typography>
                  </Box>
                )}
              </Box>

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
                  required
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
                label="Categorie"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              />

              <TextField
                fullWidth
                label="Penalități (opțional)"
                type="number"
                value={formData.penalty_amount || ''}
                onChange={(e) => setFormData({ ...formData, penalty_amount: parseFloat(e.target.value) || 0 })}
                InputProps={{
                  startAdornment: <InputAdornment position="start">RON</InputAdornment>,
                }}
                inputProps={{ step: "0.01" }}
                helperText="Suma penalităților (dacă există)"
              />

              <TextField
                fullWidth
                label="Data Emisă"
                type="date"
                value={formData.issue_date}
                onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
                required
              />

              <TextField
                fullWidth
                label="Data Scadentă"
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
                required
              />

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
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Locație (opțional)</InputLabel>
                <Select
                  value={formData.location_id}
                  onChange={(e) => setFormData({ ...formData, location_id: e.target.value })}
                  label="Locație (opțional)"
                >
                  <MenuItem value="">Fără locație</MenuItem>
                  {locations.map((location) => (
                    <MenuItem key={location.id} value={location.id}>
                      {location.nume} - {location.adresa}
                    </MenuItem>
                  ))}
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

      {/* Backup Dialog */}
      <Dialog open={openBackupDialog} onClose={() => setOpenBackupDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          📊 Generare Backup Financiar
        </DialogTitle>
        <DialogContent>
          <Box sx={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 3, 
            mt: 1 
          }}>
            <Alert severity="info" sx={{ borderRadius: 2 }}>
              <Typography variant="body2">
                <strong>Ce include backup-ul:</strong><br/>
                • Toate facturile din perioada selectată<br/>
                • Rezervările nefacturate (ce trebuie facturat)<br/>
                • Statistici și sumare financiare<br/>
                • Informații despre clienți și firme
              </Typography>
            </Alert>
            
            <Box sx={{ 
              display: 'flex', 
              flexWrap: 'wrap', 
              gap: 2,
              '& > *': { 
                flex: { xs: '1 1 100%', md: '1 1 calc(50% - 8px)' },
                minWidth: 0
              }
            }}>
              <TextField
                fullWidth
                label="Data Început"
                type="date"
                value={backupFormData.start_date}
                onChange={(e) => setBackupFormData({ ...backupFormData, start_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />

              <TextField
                fullWidth
                label="Data Sfârșit"
                type="date"
                value={backupFormData.end_date}
                onChange={(e) => setBackupFormData({ ...backupFormData, end_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />

              <FormControl fullWidth>
                <InputLabel>Format Export</InputLabel>
                <Select
                  value={backupFormData.format}
                  onChange={(e) => setBackupFormData({ ...backupFormData, format: e.target.value as 'json' | 'csv' | 'excel' })}
                  label="Format Export"
                >
                  <MenuItem value="excel">Excel (Formatat ca factură)</MenuItem>
                  <MenuItem value="csv">CSV (Simplu)</MenuItem>
                  <MenuItem value="json">JSON (Detaliat)</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenBackupDialog(false)}>
            Anulează
          </Button>
          <Button 
            onClick={handleGenerateBackup} 
            variant="contained"
            disabled={backupLoading}
            startIcon={backupLoading ? <CircularProgress size={20} /> : <DownloadIcon />}
            sx={{
              background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)',
              borderRadius: 3,
            }}
          >
            {backupLoading ? 'Se generează...' : 'Generează Backup'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog pentru gestionarea furnizorilor */}
      <Dialog open={openVendorDialog} onClose={() => setOpenVendorDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <BusinessIcon sx={{ color: 'primary.main' }} />
            <Typography variant="h5" fontWeight="bold">
              Adaugă Furnizor Nou
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 3, 
            mt: 1 
          }}>
            <Box sx={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1fr', 
              gap: 3 
            }}>
              <TextField
                fullWidth
                label="Nume Furnizor *"
                value={vendorFormData.name}
                onChange={(e) => setVendorFormData({ ...vendorFormData, name: e.target.value })}
                required
              />
              
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={vendorFormData.email}
                onChange={(e) => setVendorFormData({ ...vendorFormData, email: e.target.value })}
              />

              <TextField
                fullWidth
                label="Telefon"
                value={vendorFormData.phone}
                onChange={(e) => setVendorFormData({ ...vendorFormData, phone: e.target.value })}
              />

              <TextField
                fullWidth
                label="CUI/CIF"
                value={vendorFormData.tax_number}
                onChange={(e) => setVendorFormData({ ...vendorFormData, tax_number: e.target.value })}
              />

              <TextField
                fullWidth
                label="Termeni de Plată (zile)"
                type="number"
                value={vendorFormData.payment_terms}
                onChange={(e) => setVendorFormData({ ...vendorFormData, payment_terms: parseInt(e.target.value) || 30 })}
                helperText="Numărul de zile pentru plata facturilor"
              />

              <TextField
                fullWidth
                label="Rată Penalitate (%/zi)"
                type="number"
                value={vendorFormData.penalty_rate}
                onChange={(e) => setVendorFormData({ ...vendorFormData, penalty_rate: parseFloat(e.target.value) || 0.1 })}
                helperText="Procentul de penalitate pentru zilele de întârziere"
                inputProps={{ step: "0.01" }}
              />
            </Box>

            <TextField
              fullWidth
              label="Adresă"
              multiline
              rows={3}
              value={vendorFormData.address}
              onChange={(e) => setVendorFormData({ ...vendorFormData, address: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenVendorDialog(false)}>
            Anulează
          </Button>
          <Button 
            onClick={handleVendorSubmit} 
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
              borderRadius: 3,
            }}
          >
            Salvează Furnizor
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

export default ReceivedInvoices;
