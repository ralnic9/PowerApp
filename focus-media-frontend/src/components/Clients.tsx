import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Paper,
  Avatar,
  CircularProgress,
  Alert,
  IconButton,
  Divider,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tabs,
  Tab,
  Tooltip,
  Switch,
  FormControlLabel,
  Collapse,
  Snackbar,
  Slide,
} from '@mui/material';
import {
  Person,
  Add,
  Edit,
  Delete,
  Email,
  Phone,
  LocationOn,
  AccountBox,
  Search,
  ExpandMore,
  ExpandLess,
  ContentCopy,
  Description,
  Assignment,
  ArrowBack,
  Upload,
  AttachFile,
  PictureAsPdf,
  Download,
} from '@mui/icons-material';
import { Client, ClientContact, ClientContract, clientsAPI, documentsAPI, ClientDocument } from '../services/api';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`client-tabpanel-${index}`}
      aria-labelledby={`client-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const Clients: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info',
  });
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [openContactDialog, setOpenContactDialog] = useState(false);
  const [openContractDialog, setOpenContractDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [expandedClient, setExpandedClient] = useState<number | null>(null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deletingClient, setDeletingClient] = useState<Client | null>(null);
  const [clientContacts, setClientContacts] = useState<{ [clientId: number]: ClientContact[] }>({});
  const [editingContact, setEditingContact] = useState<ClientContact | null>(null);
  const [openEditContactDialog, setOpenEditContactDialog] = useState(false);
  const [openDocumentDialog, setOpenDocumentDialog] = useState(false);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [clientDocuments, setClientDocuments] = useState<{ [clientId: number]: ClientDocument[] }>({});

  // Form states
  const [clientForm, setClientForm] = useState({
    nume_client: '',
    nume_firma: '',
    cui: '',
    adresa: '',
    tip_client: 'client_direct' as 'agentie_media' | 'client_direct',
    email: '',
    telefon: '',
    observatii: '',
    payment_terms: 30,
    billing_type: 'end_of_month' as 'end_of_month' | 'beginning_of_month' | 'on_montage' | 'one_time',
    penalty_rate: 0.1,
    vat_payer: true,
  });

  const [contactForm, setContactForm] = useState({
    nume: '',
    rol: '',
    email: '',
    phone: '',
  });

  const [contractForm, setContractForm] = useState({
    contract_number: '',
    contract_date: '',
    payment_terms: 30,
    billing_day: 28,
    billing_type: 'end_of_month' as 'end_of_month' | 'beginning_of_month',
    vat_payer: true,
  });

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredClients(clients);
    } else {
      const filtered = clients.filter(client =>
        client.nume_client?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.nume_firma?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.cui?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.email?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredClients(filtered);
    }
  }, [searchQuery, clients]);

  const loadClients = async () => {
    try {
      setLoading(true);
      const data = await clientsAPI.getAll();
      setClients(data);
      setFilteredClients(data);
    } catch (err) {
      setError('Eroare la încărcarea clienților');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClient = async () => {
    try {
      const newClient = await clientsAPI.create(clientForm);
      setClients([...clients, newClient]);
      setOpenDialog(false);
      resetForms();
      loadClients();
      showSnackbar('🎉 Clientul a fost creat cu succes!', 'success');
    } catch (err) {
      const errorMessage = 'Eroare la crearea clientului';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const loadClientContacts = async (clientId: number) => {
    try {
      const contacts = await clientsAPI.getContacts(clientId);
      setClientContacts(prev => ({ ...prev, [clientId]: contacts }));
    } catch (err) {
      console.error('Error loading contacts:', err);
    }
  };

  const handleAddContact = async () => {
    if (!selectedClient) return;
    try {
      await clientsAPI.addContact(selectedClient.id, contactForm);
      setOpenContactDialog(false);
      resetContactForm();
      // Reload contacts for this client
      loadClientContacts(selectedClient.id);
      showSnackbar('✅ Persoana de contact a fost adăugată cu succes!', 'success');
    } catch (err) {
      setError('Eroare la adăugarea contactului');
      showSnackbar('❌ Eroare la adăugarea contactului', 'error');
    }
  };

  const handleEditContact = async () => {
    if (!editingContact || !selectedClient) return;
    try {
      await clientsAPI.updateContact(selectedClient.id, editingContact.id, contactForm);
      setOpenEditContactDialog(false);
      setEditingContact(null);
      resetContactForm();
      // Reload contacts for this client
      loadClientContacts(selectedClient.id);
      showSnackbar('✅ Persoana de contact a fost actualizată cu succes!', 'success');
    } catch (err) {
      setError('Eroare la actualizarea contactului');
      showSnackbar('❌ Eroare la actualizarea contactului', 'error');
    }
  };

  const handleDeleteContact = async (contact: ClientContact) => {
    if (!selectedClient) return;
    try {
      await clientsAPI.deleteContact(selectedClient.id, contact.id);
      // Reload contacts for this client
      loadClientContacts(selectedClient.id);
      showSnackbar('🗑️ Persoana de contact a fost ștearsă cu succes!', 'success');
    } catch (err) {
      setError('Eroare la ștergerea contactului');
      showSnackbar('❌ Eroare la ștergerea contactului', 'error');
    }
  };

  const handleCreateContract = async () => {
    if (!selectedClient) return;
    try {
      await clientsAPI.createContract(selectedClient.id, contractForm);
      setOpenContractDialog(false);
      resetContractForm();
      loadClients();
    } catch (err) {
      setError('Eroare la crearea contractului');
    }
  };

  const handleEditClient = async () => {
    if (!editingClient) return;
    try {
      await clientsAPI.update(editingClient.id, clientForm);
      setOpenEditDialog(false);
      setEditingClient(null);
      resetForms();
      loadClients();
      showSnackbar('✅ Clientul a fost actualizat cu succes!', 'success');
    } catch (err) {
      const errorMessage = 'Eroare la actualizarea clientului';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const handleDeleteClient = async () => {
    if (!deletingClient) return;
    try {
      await clientsAPI.delete(deletingClient.id);
      setOpenDeleteDialog(false);
      setDeletingClient(null);
      loadClients();
      showSnackbar('🗑️ Clientul a fost șters cu succes!', 'success');
    } catch (err) {
      const errorMessage = 'Eroare la ștergerea clientului';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const handleOpenEditDialog = (client: Client) => {
    setEditingClient(client);
    setClientForm({
      nume_client: client.nume_client || '',
      nume_firma: client.nume_firma || '',
      cui: client.cui || '',
      adresa: client.adresa || '',
      tip_client: client.tip_client || 'client_direct',
      email: client.email || '',
      telefon: client.telefon || '',
      observatii: client.observatii || '',
      payment_terms: client.payment_terms || 30,
      billing_type: client.billing_type || 'end_of_month',
      penalty_rate: client.penalty_rate || 0.1,
      vat_payer: client.vat_payer !== undefined ? client.vat_payer : true,
    });
    setOpenEditDialog(true);
  };

  const handleOpenDeleteDialog = (client: Client) => {
    setDeletingClient(client);
    setOpenDeleteDialog(true);
  };

  const handleOpenEditContactDialog = (contact: ClientContact) => {
    setEditingContact(contact);
    setContactForm({
      nume: contact.nume,
      rol: contact.rol,
      email: contact.email,
      phone: contact.phone,
    });
    setOpenEditContactDialog(true);
  };

  const showSnackbar = (message: string, severity: 'success' | 'error' | 'warning' | 'info') => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  const resetForms = () => {
    setClientForm({
      nume_client: '',
      nume_firma: '',
      cui: '',
      adresa: '',
      tip_client: 'client_direct',
      email: '',
      telefon: '',
      observatii: '',
      payment_terms: 30,
      billing_type: 'end_of_month',
      penalty_rate: 0.1,
      vat_payer: true,
    });
  };

  const resetContactForm = () => {
    setContactForm({
      nume: '',
      rol: '',
      email: '',
      phone: '',
    });
  };

  const resetContractForm = () => {
    setContractForm({
      contract_number: '',
      contract_date: '',
      payment_terms: 30,
      billing_day: 28,
      billing_type: 'end_of_month',
      vat_payer: true,
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showSnackbar('✅ Text copiat în clipboard!', 'success');
  };

  const handleDocumentUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedClient || !event.target.files?.[0]) return;
    
    const file = event.target.files[0];
    if (file.type !== 'application/pdf') {
      showSnackbar('❌ Doar fișierele PDF sunt acceptate!', 'error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      showSnackbar('❌ Fișierul este prea mare! Maxim 10MB.', 'error');
      return;
    }

    setUploadingDocument(true);
    try {
      const response = await documentsAPI.uploadDocument(selectedClient.id, file, 'contract');
      
      if (response.success) {
        // Reload documents for this client
        await loadClientDocuments(selectedClient.id);
        showSnackbar('✅ Document încărcat cu succes!', 'success');
        setOpenDocumentDialog(false);
      } else {
        showSnackbar('❌ Eroare la încărcarea documentului!', 'error');
      }
    } catch (err) {
      showSnackbar('❌ Eroare la încărcarea documentului!', 'error');
      console.error('Upload error:', err);
    } finally {
      setUploadingDocument(false);
    }
  };

  const loadClientDocuments = async (clientId: number) => {
    try {
      // Validate clientId before making API call
      if (!clientId || clientId <= 0) {
        console.error('Invalid client ID:', clientId);
        return;
      }
      
      const documents = await documentsAPI.getClientDocuments(clientId);
      setClientDocuments(prev => ({ ...prev, [clientId]: documents }));
    } catch (err) {
      console.error('Error loading documents:', err);
      // Show user-friendly error message
      showSnackbar('❌ Eroare la încărcarea documentelor', 'error');
    }
  };

  const handleDocumentDownload = async (document: ClientDocument) => {
    try {
      await documentsAPI.downloadDocument(document.id);
      showSnackbar('✅ Document descărcat cu succes!', 'success');
    } catch (err) {
      showSnackbar('❌ Eroare la descărcarea documentului!', 'error');
      console.error('Download error:', err);
    }
  };

  const getClientTypeLabel = (type: string) => {
    return type === 'agentie_media' ? 'Agenție Media' : 'Client Direct';
  };

  const getClientTypeColor = (type: string) => {
    return type === 'agentie_media' ? 'primary' : 'success';
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '400px',
          background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
          borderRadius: 4,
        }}
      >
        <CircularProgress size={60} sx={{ color: 'primary.main', mb: 2 }} />
        <Typography variant="h6" color="text.secondary">
          Se încarcă clienții...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Paper
        elevation={0}
        className="glassmorphism-strong"
        sx={{
          background: 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.7) 100%)',
          p: 4,
          mb: 4,
          borderRadius: 4,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <Person sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="h3" fontWeight="bold" gutterBottom>
                Clienți Focus Media
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.9 }}>
                Gestionează baza de clienți, contacte și contracte
              </Typography>
            </Box>
            <Button
              variant="outlined"
              startIcon={<ArrowBack />}
              onClick={() => window.history.back()}
              sx={{
                color: 'primary.main',
                borderColor: 'primary.main',
                '&:hover': {
                  borderColor: 'primary.dark',
                  backgroundColor: 'primary.light',
                  color: 'primary.dark',
                },
                borderRadius: 3,
                textTransform: 'none',
                fontWeight: 600,
                px: 3,
                py: 1,
              }}
            >
              Înapoi
            </Button>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 4, mt: 3 }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold">
                {clients.length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Total Clienți
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold">
                {clients.filter(c => c.tip_client === 'agentie_media').length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Agenții Media
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold">
                {clients.filter(c => c.tip_client === 'client_direct').length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Clienți Direcți
              </Typography>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Search and Actions */}
      <Paper
        elevation={0}
        className="glassmorphism-strong"
        sx={{
          background: 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.7) 100%)',
          p: 3,
          mb: 4,
          borderRadius: 4,
        }}
      >
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            placeholder="Caută clienți..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: <Search />,
            }}
            sx={{ flex: 1, minWidth: 300 }}
          />
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setOpenDialog(true)}
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: 3,
              textTransform: 'none',
              px: 4,
              py: 1.5,
              fontWeight: 600,
            }}
          >
            Adaugă Client
          </Button>
        </Box>
      </Paper>

      {/* Clients Grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(2, 1fr)',
            xl: 'repeat(3, 1fr)',
          },
          gap: 3,
        }}
      >
        {filteredClients.map((client, index) => (
          <Card
            key={client.id}
            className="glassmorphism-strong"
            sx={{
              position: 'relative',
              borderRadius: 4,
              overflow: 'hidden',
              transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
              cursor: 'pointer',
              animation: `slideInUp 0.6s ease-out ${index * 0.1}s both`,
              '@keyframes slideInUp': {
                '0%': {
                  opacity: 0,
                  transform: 'translateY(40px) scale(0.9)',
                },
                '100%': {
                  opacity: 1,
                  transform: 'translateY(0) scale(1)',
                },
              },
              '&:hover': {
                transform: 'translateY(-8px) scale(1.02)',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
              },
            }}
          >
            <CardContent sx={{ p: 3 }}>
              {/* Client Header */}
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Avatar
                  sx={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    width: 56,
                    height: 56,
                    mr: 2,
                    fontSize: '1.5rem',
                    fontWeight: 700,
                  }}
                >
                  {(client.nume_client || client.nume_firma || 'C').charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography
                    variant="h6"
                    fontWeight="bold"
                    sx={{
                      background: 'linear-gradient(45deg, #667eea, #764ba2)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {client.nume_client || client.nume_firma || 'Client'}
                  </Typography>
                  {client.nume_firma && client.nume_firma !== client.nume_client && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                      {client.nume_firma}
                    </Typography>
                  )}
                  <Chip
                    label={getClientTypeLabel(client.tip_client || 'client_direct')}
                    size="small"
                    color={getClientTypeColor(client.tip_client || 'client_direct')}
                    sx={{ mt: 0.5 }}
                  />
                </Box>
                <IconButton
                  size="small"
                  onClick={() => {
                    const newExpanded = expandedClient === client.id ? null : client.id;
                    setExpandedClient(newExpanded);
                    // Load contacts and documents when expanding
                    if (newExpanded) {
                      if (!clientContacts[client.id]) {
                        loadClientContacts(client.id);
                      }
                      if (!clientDocuments[client.id]) {
                        loadClientDocuments(client.id);
                      }
                    }
                  }}
                >
                  {expandedClient === client.id ? <ExpandLess /> : <ExpandMore />}
                </IconButton>
              </Box>

              {/* Basic Info */}
              <Box sx={{ mb: 3 }}>
                {client.email && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <Email sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, flex: 1 }}>
                      {client.email}
                    </Typography>
                    <Tooltip title="Copiază email">
                      <IconButton
                        size="small"
                        onClick={() => copyToClipboard(client.email!)}
                      >
                        <ContentCopy fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                )}

                {client.telefon && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <Phone sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, flex: 1 }}>
                      {client.telefon}
                    </Typography>
                    <Tooltip title="Copiază telefon">
                      <IconButton
                        size="small"
                        onClick={() => copyToClipboard(client.telefon!)}
                      >
                        <ContentCopy fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                )}

                {client.adresa && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <LocationOn sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, flex: 1 }}>
                      {client.adresa}
                    </Typography>
                    <Tooltip title="Copiază adresa">
                      <IconButton
                        size="small"
                        onClick={() => copyToClipboard(client.adresa!)}
                      >
                        <ContentCopy fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                )}

                {client.cui && (
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <AccountBox sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                      CUI: {client.cui}
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* Expanded Content */}
              <Collapse in={expandedClient === client.id}>
                <Box sx={{ mb: 3 }}>
                  <Tabs
                    value={tabValue}
                    onChange={(e, newValue) => setTabValue(newValue)}
                    sx={{ mb: 2 }}
                  >
                    <Tab label="Contacte" icon={<Person />} />
                    <Tab label="Contract" icon={<Assignment />} />
                    <Tab label="Documente" icon={<AttachFile />} />
                    <Tab label="Detalii" icon={<Description />} />
                  </Tabs>

                  <TabPanel value={tabValue} index={0}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="h6">Persoane de Contact</Typography>
                      <Button
                        size="small"
                        startIcon={<Add />}
                        onClick={() => {
                          setSelectedClient(client);
                          setOpenContactDialog(true);
                        }}
                      >
                        Adaugă Contact
                      </Button>
                    </Box>
                    
                    {clientContacts[client.id] && clientContacts[client.id].length > 0 ? (
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {clientContacts[client.id].map((contact) => (
                          <Card
                            key={contact.id}
                            sx={{
                              p: 2,
                              backgroundColor: 'rgba(102, 126, 234, 0.05)',
                              border: '1px solid rgba(102, 126, 234, 0.1)',
                              borderRadius: 2,
                            }}
                          >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <Box sx={{ flex: 1 }}>
                                <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1 }}>
                                  {contact.nume}
                                </Typography>
                                <Typography variant="body2" color="primary.main" sx={{ mb: 1, fontWeight: 500 }}>
                                  {contact.rol}
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                                  <Email sx={{ fontSize: 16, color: 'text.secondary', mr: 1 }} />
                                  <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                                    {contact.email}
                                  </Typography>
                                  <Tooltip title="Copiază email">
                                    <IconButton
                                      size="small"
                                      onClick={() => copyToClipboard(contact.email)}
                                      sx={{ ml: 1 }}
                                    >
                                      <ContentCopy fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                  <Phone sx={{ fontSize: 16, color: 'text.secondary', mr: 1 }} />
                                  <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                                    {contact.phone}
                                  </Typography>
                                  <Tooltip title="Copiază telefon">
                                    <IconButton
                                      size="small"
                                      onClick={() => copyToClipboard(contact.phone)}
                                      sx={{ ml: 1 }}
                                    >
                                      <ContentCopy fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                              </Box>
                              <Box sx={{ display: 'flex', gap: 1 }}>
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    setSelectedClient(client);
                                    handleOpenEditContactDialog(contact);
                                  }}
                                  sx={{
                                    color: 'primary.main',
                                    '&:hover': {
                                      background: 'primary.light',
                                      transform: 'scale(1.1)',
                                    },
                                  }}
                                >
                                  <Edit fontSize="small" />
                                </IconButton>
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    setSelectedClient(client);
                                    handleDeleteContact(contact);
                                  }}
                                  sx={{
                                    color: 'error.main',
                                    '&:hover': {
                                      background: 'error.light',
                                      transform: 'scale(1.1)',
                                    },
                                  }}
                                >
                                  <Delete fontSize="small" />
                                </IconButton>
                              </Box>
                            </Box>
                          </Card>
                        ))}
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Nu există contacte înregistrate. Adaugă primul contact.
                      </Typography>
                    )}
                  </TabPanel>

                  <TabPanel value={tabValue} index={1}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="h6">Contract</Typography>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                          size="small"
                          startIcon={<Add />}
                          onClick={() => {
                            setSelectedClient(client);
                            setOpenContractDialog(true);
                          }}
                        >
                          Creează Contract
                        </Button>
                        <Button
                          size="small"
                          startIcon={<Upload />}
                          onClick={() => {
                            setSelectedClient(client);
                            setOpenDocumentDialog(true);
                          }}
                          variant="outlined"
                        >
                          Încarcă Document
                        </Button>
                      </Box>
                    </Box>
                    
                    {/* Documente încărcate */}
                    {clientDocuments[client.id] && clientDocuments[client.id].length > 0 ? (
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                          Documente încărcate:
                        </Typography>
                        {clientDocuments[client.id].map((doc) => (
                          <Paper
                            key={doc.id}
                            sx={{
                              p: 2,
                              mb: 1,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.7) 100%)',
                              border: '1px solid rgba(0,0,0,0.1)',
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <PictureAsPdf sx={{ color: 'error.main' }} />
                              <Box>
                                <Typography variant="body2" fontWeight="bold">
                                  {doc.name}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {(doc.file_size / 1024 / 1024).toFixed(2)} MB • {new Date(doc.upload_date).toLocaleDateString()}
                                </Typography>
                              </Box>
                            </Box>
                            <IconButton
                              size="small"
                              onClick={() => handleDocumentDownload(doc)}
                              sx={{ color: 'primary.main' }}
                            >
                              <Download />
                            </IconButton>
                          </Paper>
                        ))}
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Nu există documente încărcate. Încarcă primul document PDF.
                      </Typography>
                    )}
                  </TabPanel>

                  <TabPanel value={tabValue} index={2}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="h6">Documente</Typography>
                      <Button
                        size="small"
                        startIcon={<Upload />}
                        onClick={() => {
                          setSelectedClient(client);
                          setOpenDocumentDialog(true);
                        }}
                        variant="contained"
                      >
                        Încarcă Document PDF
                      </Button>
                    </Box>
                    
                    {/* Documente încărcate */}
                    {clientDocuments[client.id] && clientDocuments[client.id].length > 0 ? (
                      <Box>
                        {clientDocuments[client.id].map((doc) => (
                          <Paper
                            key={doc.id}
                            sx={{
                              p: 2,
                              mb: 2,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.7) 100%)',
                              border: '1px solid rgba(0,0,0,0.1)',
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <PictureAsPdf sx={{ color: 'error.main' }} />
                              <Box>
                                <Typography variant="body2" fontWeight="bold">
                                  {doc.name}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {(doc.file_size / 1024 / 1024).toFixed(2)} MB • {new Date(doc.upload_date).toLocaleDateString()}
                                </Typography>
                              </Box>
                            </Box>
                            <IconButton
                              size="small"
                              onClick={() => handleDocumentDownload(doc)}
                              sx={{ color: 'primary.main' }}
                            >
                              <Download />
                            </IconButton>
                          </Paper>
                        ))}
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Nu există documente încărcate. Încarcă primul document PDF pentru a crea o arhivă digitală.
                      </Typography>
                    )}
                  </TabPanel>

                  <TabPanel value={tabValue} index={3}>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      <strong>Tip Client:</strong> {getClientTypeLabel(client.tip_client || 'client_direct')}
                    </Typography>
                    {client.observatii && (
                      <Typography variant="body2" color="text.secondary">
                        <strong>Observații:</strong> {client.observatii}
                      </Typography>
                    )}
                    
                    {/* Billing Information */}
                    <Box sx={{ mt: 2, p: 2, backgroundColor: 'rgba(102, 126, 234, 0.1)', borderRadius: 2 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, color: 'primary.main' }}>
                        📊 Informații Facturare
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        <strong>Termeni de plată:</strong> {client.payment_terms || 30} zile
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        <strong>Tip facturare:</strong> {
                          client.billing_type === 'end_of_month' ? 'Sfârșitul lunii' :
                          client.billing_type === 'beginning_of_month' ? 'Începutul lunii' :
                          client.billing_type === 'on_montage' ? 'La montaj' :
                          client.billing_type === 'one_time' ? 'O singură dată' :
                          'Sfârșitul lunii'
                        }
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        <strong>Rată penalitate:</strong> {client.penalty_rate || 0.1}% / zi
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Plătitor TVA:</strong> {client.vat_payer ? 'Da' : 'Nu'}
                      </Typography>
                    </Box>
                  </TabPanel>
                </Box>
              </Collapse>

              <Divider sx={{ my: 2 }} />

              {/* Actions */}
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<Edit />}
                  onClick={() => handleOpenEditDialog(client)}
                  sx={{
                    borderRadius: 3,
                    textTransform: 'none',
                    flex: 1,
                    fontWeight: 600,
                  }}
                >
                  Editează
                </Button>
                <IconButton
                  size="small"
                  onClick={() => handleOpenDeleteDialog(client)}
                  sx={{
                    color: 'error.main',
                    '&:hover': {
                      background: 'error.light',
                      transform: 'scale(1.1)',
                    },
                  }}
                >
                  <Delete fontSize="small" />
                </IconButton>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Add Client Dialog */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Adaugă Client Nou
        </DialogTitle>
        <DialogContent>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
              gap: 3,
              mt: 1,
            }}
          >
            <Box>
              <TextField
                fullWidth
                label="Nume Client"
                value={clientForm.nume_client}
                onChange={(e) => setClientForm({ ...clientForm, nume_client: e.target.value })}
                placeholder="Numele brandului/clientului"
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Nume Firmă"
                value={clientForm.nume_firma}
                onChange={(e) => setClientForm({ ...clientForm, nume_firma: e.target.value })}
                placeholder="Numele firmei (dacă diferit)"
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="CUI"
                value={clientForm.cui}
                onChange={(e) => setClientForm({ ...clientForm, cui: e.target.value })}
                placeholder="RO XXXXX"
              />
            </Box>
            <Box>
              <FormControl fullWidth>
                <InputLabel>Tip Client</InputLabel>
                <Select
                  value={clientForm.tip_client}
                  onChange={(e) => setClientForm({ ...clientForm, tip_client: e.target.value as any })}
                  label="Tip Client"
                >
                  <MenuItem value="client_direct">Client Direct</MenuItem>
                  <MenuItem value="agentie_media">Agenție Media</MenuItem>
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / -1' } }}>
              <TextField
                fullWidth
                label="Adresa"
                value={clientForm.adresa}
                onChange={(e) => setClientForm({ ...clientForm, adresa: e.target.value })}
                multiline
                rows={2}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={clientForm.email}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Telefon"
                value={clientForm.telefon}
                onChange={(e) => setClientForm({ ...clientForm, telefon: e.target.value })}
              />
            </Box>
            <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / -1' } }}>
              <TextField
                fullWidth
                label="Observații"
                value={clientForm.observatii}
                onChange={(e) => setClientForm({ ...clientForm, observatii: e.target.value })}
                multiline
                rows={3}
              />
            </Box>
            
            {/* Billing Settings Section */}
            <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / -1' }, mt: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, color: 'primary.main', fontWeight: 'bold' }}>
                Setări Facturare și Penalități
              </Typography>
            </Box>
            
            <Box>
              <TextField
                fullWidth
                label="Termeni de Plată (zile)"
                type="number"
                value={clientForm.payment_terms}
                onChange={(e) => setClientForm({ ...clientForm, payment_terms: parseInt(e.target.value) || 30 })}
                inputProps={{ min: 1, max: 365 }}
                helperText="Numărul de zile pentru plata facturilor"
              />
            </Box>
            
            <Box>
              <FormControl fullWidth>
                <InputLabel>Tip Facturare</InputLabel>
                <Select
                  value={clientForm.billing_type}
                  onChange={(e) => setClientForm({ ...clientForm, billing_type: e.target.value as any })}
                  label="Tip Facturare"
                >
                  <MenuItem value="end_of_month">Sfârșitul lunii</MenuItem>
                  <MenuItem value="beginning_of_month">Începutul lunii</MenuItem>
                  <MenuItem value="on_montage">La montaj</MenuItem>
                  <MenuItem value="one_time">O singură dată</MenuItem>
                </Select>
              </FormControl>
            </Box>
            
            <Box>
              <TextField
                fullWidth
                label="Rată Penalitate (%/zi)"
                type="number"
                value={clientForm.penalty_rate}
                onChange={(e) => setClientForm({ ...clientForm, penalty_rate: parseFloat(e.target.value) || 0.1 })}
                inputProps={{ min: 0, max: 10, step: 0.01 }}
                helperText="Procentul de penalitate aplicat zilnic pentru facturile restante"
              />
            </Box>
            
            <Box>
              <FormControl fullWidth>
                <InputLabel>Plătitor TVA</InputLabel>
                <Select
                  value={clientForm.vat_payer ? 'yes' : 'no'}
                  onChange={(e) => setClientForm({ ...clientForm, vat_payer: e.target.value === 'yes' })}
                  label="Plătitor TVA"
                >
                  <MenuItem value="yes">Da</MenuItem>
                  <MenuItem value="no">Nu</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDialog(false)}>Anulează</Button>
          <Button
            onClick={handleCreateClient}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
            }}
          >
            Creează Client
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add Contact Dialog */}
      <Dialog
        open={openContactDialog}
        onClose={() => setOpenContactDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Adaugă Persoană de Contact
        </DialogTitle>
        <DialogContent>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
              gap: 3,
              mt: 1,
            }}
          >
            <Box>
              <TextField
                fullWidth
                label="Nume"
                value={contactForm.nume}
                onChange={(e) => setContactForm({ ...contactForm, nume: e.target.value })}
                placeholder="Nume Prenume"
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Rol"
                value={contactForm.rol}
                onChange={(e) => setContactForm({ ...contactForm, rol: e.target.value })}
                placeholder="Manager, Director, etc."
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Telefon"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenContactDialog(false)}>Anulează</Button>
          <Button
            onClick={handleAddContact}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
            }}
          >
            Adaugă Contact
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Contact Dialog */}
      <Dialog
        open={openEditContactDialog}
        onClose={() => setOpenEditContactDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Editează Persoana de Contact
        </DialogTitle>
        <DialogContent>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
              gap: 3,
              mt: 1,
            }}
          >
            <Box>
              <TextField
                fullWidth
                label="Nume"
                value={contactForm.nume}
                onChange={(e) => setContactForm({ ...contactForm, nume: e.target.value })}
                placeholder="Nume Prenume"
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Rol"
                value={contactForm.rol}
                onChange={(e) => setContactForm({ ...contactForm, rol: e.target.value })}
                placeholder="Manager, Director, etc."
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Telefon"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenEditContactDialog(false)}>Anulează</Button>
          <Button
            onClick={handleEditContact}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
            }}
          >
            Salvează Modificările
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Contract Dialog */}
      <Dialog
        open={openContractDialog}
        onClose={() => setOpenContractDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Creează Contract
        </DialogTitle>
        <DialogContent>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
              gap: 3,
              mt: 1,
            }}
          >
            <Box>
              <TextField
                fullWidth
                label="Număr Contract"
                value={contractForm.contract_number}
                onChange={(e) => setContractForm({ ...contractForm, contract_number: e.target.value })}
                placeholder="CON-2024-001"
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Data Contract"
                type="date"
                value={contractForm.contract_date}
                onChange={(e) => setContractForm({ ...contractForm, contract_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Termen Plată (zile)"
                type="number"
                value={contractForm.payment_terms}
                onChange={(e) => setContractForm({ ...contractForm, payment_terms: parseInt(e.target.value) })}
                InputProps={{ inputProps: { min: 1, max: 365 } }}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Ziua de Facturare"
                type="number"
                value={contractForm.billing_day}
                onChange={(e) => setContractForm({ ...contractForm, billing_day: parseInt(e.target.value) })}
                InputProps={{ inputProps: { min: 1, max: 31 } }}
              />
            </Box>
            <Box>
              <FormControl fullWidth>
                <InputLabel>Tip Facturare</InputLabel>
                <Select
                  value={contractForm.billing_type}
                  onChange={(e) => setContractForm({ ...contractForm, billing_type: e.target.value as any })}
                  label="Tip Facturare"
                >
                  <MenuItem value="end_of_month">La sfârșitul lunii</MenuItem>
                  <MenuItem value="beginning_of_month">La începutul lunii</MenuItem>
                </Select>
              </FormControl>
            </Box>
            <Box>
              <FormControlLabel
                control={
                  <Switch
                    checked={contractForm.vat_payer}
                    onChange={(e) => setContractForm({ ...contractForm, vat_payer: e.target.checked })}
                  />
                }
                label="Plătitor de TVA"
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenContractDialog(false)}>Anulează</Button>
          <Button
            onClick={handleCreateContract}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
            }}
          >
            Creează Contract
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Client Dialog */}
      <Dialog
        open={openEditDialog}
        onClose={() => setOpenEditDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Editează Client
        </DialogTitle>
        <DialogContent>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
              gap: 3,
              mt: 1,
            }}
          >
            <Box>
              <TextField
                fullWidth
                label="Nume Client"
                value={clientForm.nume_client}
                onChange={(e) => setClientForm({ ...clientForm, nume_client: e.target.value })}
                placeholder="Numele brandului/clientului"
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Nume Firmă"
                value={clientForm.nume_firma}
                onChange={(e) => setClientForm({ ...clientForm, nume_firma: e.target.value })}
                placeholder="Numele firmei (dacă diferit)"
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="CUI"
                value={clientForm.cui}
                onChange={(e) => setClientForm({ ...clientForm, cui: e.target.value })}
                placeholder="RO XXXXX"
              />
            </Box>
            <Box>
              <FormControl fullWidth>
                <InputLabel>Tip Client</InputLabel>
                <Select
                  value={clientForm.tip_client}
                  onChange={(e) => setClientForm({ ...clientForm, tip_client: e.target.value as any })}
                  label="Tip Client"
                >
                  <MenuItem value="client_direct">Client Direct</MenuItem>
                  <MenuItem value="agentie_media">Agenție Media</MenuItem>
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / -1' } }}>
              <TextField
                fullWidth
                label="Adresa"
                value={clientForm.adresa}
                onChange={(e) => setClientForm({ ...clientForm, adresa: e.target.value })}
                multiline
                rows={2}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={clientForm.email}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
              />
            </Box>
            <Box>
              <TextField
                fullWidth
                label="Telefon"
                value={clientForm.telefon}
                onChange={(e) => setClientForm({ ...clientForm, telefon: e.target.value })}
              />
            </Box>
            <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / -1' } }}>
              <TextField
                fullWidth
                label="Observații"
                value={clientForm.observatii}
                onChange={(e) => setClientForm({ ...clientForm, observatii: e.target.value })}
                multiline
                rows={3}
              />
            </Box>
            
            {/* Billing Settings Section */}
            <Box sx={{ gridColumn: { xs: '1 / -1', md: '1 / -1' }, mt: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, color: 'primary.main', fontWeight: 'bold' }}>
                Setări Facturare și Penalități
              </Typography>
            </Box>
            
            <Box>
              <TextField
                fullWidth
                label="Termeni de Plată (zile)"
                type="number"
                value={clientForm.payment_terms}
                onChange={(e) => setClientForm({ ...clientForm, payment_terms: parseInt(e.target.value) || 30 })}
                inputProps={{ min: 1, max: 365 }}
                helperText="Numărul de zile pentru plata facturilor"
              />
            </Box>
            
            <Box>
              <FormControl fullWidth>
                <InputLabel>Tip Facturare</InputLabel>
                <Select
                  value={clientForm.billing_type}
                  onChange={(e) => setClientForm({ ...clientForm, billing_type: e.target.value as any })}
                  label="Tip Facturare"
                >
                  <MenuItem value="end_of_month">Sfârșitul lunii</MenuItem>
                  <MenuItem value="beginning_of_month">Începutul lunii</MenuItem>
                  <MenuItem value="on_montage">La montaj</MenuItem>
                  <MenuItem value="one_time">O singură dată</MenuItem>
                </Select>
              </FormControl>
            </Box>
            
            <Box>
              <TextField
                fullWidth
                label="Rată Penalitate (%/zi)"
                type="number"
                value={clientForm.penalty_rate}
                onChange={(e) => setClientForm({ ...clientForm, penalty_rate: parseFloat(e.target.value) || 0.1 })}
                inputProps={{ min: 0, max: 10, step: 0.01 }}
                helperText="Procentul de penalitate aplicat zilnic pentru facturile restante"
              />
            </Box>
            
            <Box>
              <FormControl fullWidth>
                <InputLabel>Plătitor TVA</InputLabel>
                <Select
                  value={clientForm.vat_payer ? 'yes' : 'no'}
                  onChange={(e) => setClientForm({ ...clientForm, vat_payer: e.target.value === 'yes' })}
                  label="Plătitor TVA"
                >
                  <MenuItem value="yes">Da</MenuItem>
                  <MenuItem value="no">Nu</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenEditDialog(false)}>Anulează</Button>
          <Button
            onClick={handleEditClient}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
            }}
          >
            Salvează Modificările
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Client Dialog */}
      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem', color: 'error.main' }}>
          Șterge Client
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Ești sigur că vrei să ștergi clientul{' '}
            <strong>{deletingClient?.nume_client || deletingClient?.nume_firma || 'acest client'}</strong>?
          </Typography>
          <Alert severity="warning" sx={{ mt: 2 }}>
            Această acțiune nu poate fi anulată. Toate datele asociate cu acest client vor fi șterse permanent.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDeleteDialog(false)}>Anulează</Button>
          <Button
            onClick={handleDeleteClient}
            variant="contained"
            color="error"
            sx={{
              textTransform: 'none',
            }}
          >
            Șterge Client
          </Button>
        </DialogActions>
      </Dialog>

      {/* Document Upload Dialog */}
      <Dialog
        open={openDocumentDialog}
        onClose={() => setOpenDocumentDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Upload sx={{ color: 'primary.main' }} />
            Încarcă Document PDF
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Selectează un document PDF pentru clientul{' '}
            <strong>{selectedClient?.nume_client || selectedClient?.nume_firma}</strong>
          </Typography>
          
          <Box
            sx={{
              border: '2px dashed',
              borderColor: 'primary.main',
              borderRadius: 2,
              p: 4,
              textAlign: 'center',
              background: 'rgba(25, 118, 210, 0.04)',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              '&:hover': {
                background: 'rgba(25, 118, 210, 0.08)',
                borderColor: 'primary.dark',
              },
            }}
            onClick={() => document.getElementById('document-upload')?.click()}
          >
            <AttachFile sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
            <Typography variant="h6" sx={{ mb: 1 }}>
              Trage și plasează sau click pentru a selecta
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Doar fișiere PDF, maxim 10MB
            </Typography>
          </Box>
          
          <input
            id="document-upload"
            type="file"
            accept=".pdf"
            onChange={handleDocumentUpload}
            style={{ display: 'none' }}
            disabled={uploadingDocument}
          />
          
          {uploadingDocument && (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mt: 2 }}>
              <CircularProgress size={24} sx={{ mr: 1 }} />
              <Typography variant="body2">Se încarcă documentul...</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDocumentDialog(false)} disabled={uploadingDocument}>
            Anulează
          </Button>
        </DialogActions>
      </Dialog>

      {/* Success/Error Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        TransitionComponent={Slide}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          variant="filled"
          sx={{
            borderRadius: 3,
            fontSize: '1rem',
            fontWeight: 500,
            minWidth: '300px',
            '& .MuiAlert-icon': {
              fontSize: '1.5rem',
            },
            '& .MuiAlert-action': {
              paddingLeft: 2,
            },
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Empty State */}
      {filteredClients.length === 0 && (
        <Paper
          className="glassmorphism-strong"
          sx={{
            textAlign: 'center',
            py: 8,
            borderRadius: 4,
            mt: 4,
          }}
        >
          <Person sx={{ fontSize: 120, color: 'primary.light', mb: 3, opacity: 0.5 }} />
          <Typography variant="h4" color="text.primary" fontWeight="bold" gutterBottom>
            {searchQuery ? 'Nu s-au găsit clienți' : 'Nu sunt clienți înregistrați'}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 400, mx: 'auto' }}>
            {searchQuery 
              ? 'Încearcă să modifici termenii de căutare sau adaugă un client nou'
              : 'Adaugă primul client pentru a începe să gestionezi baza de contacte și să dezvolți relațiile de afaceri'
            }
          </Typography>
          <Button
            variant="contained"
            size="large"
            startIcon={<Add />}
            onClick={() => setOpenDialog(true)}
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: 3,
              textTransform: 'none',
              px: 6,
              py: 1.5,
              fontSize: '1.1rem',
              fontWeight: 600,
            }}
          >
            Adaugă Primul Client
          </Button>
        </Paper>
      )}
    </Box>
  );
};

export default Clients; 