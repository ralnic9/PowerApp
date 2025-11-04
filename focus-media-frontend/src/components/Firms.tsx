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
  Fab,
  CircularProgress,
  Alert,
  IconButton,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Snackbar,
  Slide,
} from '@mui/material';
import {
  Business,
  Add,
  Edit,
  Delete,
  LocationOn,
  AccountBox,
  TrendingUp,
} from '@mui/icons-material';
import { Firma, firmsAPI } from '../services/api';

const Firms: React.FC = () => {
  const [firms, setFirms] = useState<Firma[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [editingFirm, setEditingFirm] = useState<Firma | null>(null);
  const [deletingFirm, setDeletingFirm] = useState<Firma | null>(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info',
  });

  // Form state
  const [firmForm, setFirmForm] = useState({
    nume: '',
    cui: '',
    adresa: '',
  });

  useEffect(() => {
    loadFirms();
  }, []);

  const loadFirms = async () => {
    try {
      setLoading(true);
      const data = await firmsAPI.getAll();
      setFirms(data);
    } catch (err) {
      setError('Eroare la încărcarea firmelor');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFirm = async () => {
    try {
      const newFirm = await firmsAPI.create(firmForm);
      setFirms([...firms, newFirm]);
      setOpenDialog(false);
      resetForm();
      showSnackbar('🎉 Firma a fost creată cu succes!', 'success');
    } catch (err) {
      const errorMessage = 'Eroare la crearea firmei';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const handleEditFirm = async () => {
    if (!editingFirm) return;
    try {
      await firmsAPI.update(editingFirm.id, firmForm);
      setOpenEditDialog(false);
      setEditingFirm(null);
      resetForm();
      loadFirms();
      showSnackbar('✅ Firma a fost actualizată cu succes!', 'success');
    } catch (err) {
      const errorMessage = 'Eroare la actualizarea firmei';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const handleDeleteFirm = async () => {
    if (!deletingFirm) return;
    try {
      await firmsAPI.delete(deletingFirm.id);
      setOpenDeleteDialog(false);
      setDeletingFirm(null);
      loadFirms();
      showSnackbar('🗑️ Firma a fost ștearsă cu succes!', 'success');
    } catch (err) {
      const errorMessage = 'Eroare la ștergerea firmei';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const handleOpenEditDialog = (firm: Firma) => {
    setEditingFirm(firm);
    setFirmForm({
      nume: firm.nume,
      cui: firm.cui || '',
      adresa: firm.adresa || '',
    });
    setOpenEditDialog(true);
  };

  const handleOpenDeleteDialog = (firm: Firma) => {
    setDeletingFirm(firm);
    setOpenDeleteDialog(true);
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

  const resetForm = () => {
    setFirmForm({
      nume: '',
      cui: '',
      adresa: '',
    });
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
          Se încarcă firmele...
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
            <Business sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
            <Box>
              <Typography variant="h3" fontWeight="bold" gutterBottom>
                Firme
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.9 }}>
                Gestionează companiile și organizațiile
              </Typography>
            </Box>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 4, mt: 3 }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold">
                {firms.length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Total Firme
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold">
                {firms.filter(f => f.cui).length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Cu CUI Valid
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold">
                {firms.filter(f => f.adresa).length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Cu Adresă
              </Typography>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Firms Grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(3, 1fr)',
            xl: 'repeat(4, 1fr)',
          },
          gap: 3,
        }}
      >
        {firms.map((firma, index) => (
          <Card
            key={firma.id}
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
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Avatar
                  sx={{
                    background: 'linear-gradient(135deg, #4299e1 0%, #3182ce 100%)',
                    width: 56,
                    height: 56,
                    mr: 2,
                    fontSize: '1.5rem',
                    fontWeight: 700,
                  }}
                >
                  {firma.nume.charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography
                    variant="h6"
                    fontWeight="bold"
                    sx={{
                      background: 'linear-gradient(45deg, #4299e1, #3182ce)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {firma.nume}
                  </Typography>
                  <Chip
                    label="Partener"
                    size="small"
                    color="info"
                    sx={{ mt: 0.5 }}
                  />
                </Box>
              </Box>

              <Box sx={{ mb: 3 }}>
                {firma.cui && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <AccountBox sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                      CUI: {firma.cui}
                    </Typography>
                  </Box>
                )}

                {firma.adresa && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <LocationOn sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                      {firma.adresa}
                    </Typography>
                  </Box>
                )}

                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <TrendingUp sx={{ fontSize: 18, color: 'success.main', mr: 1 }} />
                  <Typography variant="body2" color="success.main" sx={{ fontWeight: 600 }}>
                    Colaborare Activă
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<Edit />}
                  onClick={() => handleOpenEditDialog(firma)}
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
                  onClick={() => handleOpenDeleteDialog(firma)}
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

      {/* Add Firm FAB */}
      <Fab
        color="primary"
        aria-label="add firm"
        onClick={() => setOpenDialog(true)}
        sx={{
          position: 'fixed',
          bottom: 32,
          right: 32,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          '&:hover': {
            transform: 'scale(1.1) rotate(90deg)',
          },
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <Add />
      </Fab>

      {/* Empty State */}
      {firms.length === 0 && (
        <Paper
          className="glassmorphism-strong"
          sx={{
            textAlign: 'center',
            py: 8,
            borderRadius: 4,
            mt: 4,
          }}
        >
          <Business sx={{ fontSize: 120, color: 'primary.light', mb: 3, opacity: 0.5 }} />
          <Typography variant="h4" color="text.primary" fontWeight="bold" gutterBottom>
            Nu sunt firme înregistrate
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 400, mx: 'auto' }}>
            Adaugă prima firmă pentru a începe să dezvolți rețeaua de parteneri și să gestionezi colaborările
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
            Adaugă Prima Firmă
          </Button>
        </Paper>
      )}

      {/* Add Firm Dialog */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Adaugă Firmă Nouă
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 1 }}>
            <TextField
              fullWidth
              label="Nume Firmă"
              value={firmForm.nume}
              onChange={(e) => setFirmForm({ ...firmForm, nume: e.target.value })}
              placeholder="Numele firmei"
              required
            />
            <TextField
              fullWidth
              label="CUI"
              value={firmForm.cui}
              onChange={(e) => setFirmForm({ ...firmForm, cui: e.target.value })}
              placeholder="RO XXXXX"
            />
            <TextField
              fullWidth
              label="Adresa"
              value={firmForm.adresa}
              onChange={(e) => setFirmForm({ ...firmForm, adresa: e.target.value })}
              placeholder="Adresa firmei"
              multiline
              rows={2}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDialog(false)}>Anulează</Button>
          <Button
            onClick={handleCreateFirm}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
            }}
          >
            Creează Firmă
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Firm Dialog */}
      <Dialog
        open={openEditDialog}
        onClose={() => setOpenEditDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Editează Firmă
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 1 }}>
            <TextField
              fullWidth
              label="Nume Firmă"
              value={firmForm.nume}
              onChange={(e) => setFirmForm({ ...firmForm, nume: e.target.value })}
              placeholder="Numele firmei"
              required
            />
            <TextField
              fullWidth
              label="CUI"
              value={firmForm.cui}
              onChange={(e) => setFirmForm({ ...firmForm, cui: e.target.value })}
              placeholder="RO XXXXX"
            />
            <TextField
              fullWidth
              label="Adresa"
              value={firmForm.adresa}
              onChange={(e) => setFirmForm({ ...firmForm, adresa: e.target.value })}
              placeholder="Adresa firmei"
              multiline
              rows={2}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenEditDialog(false)}>Anulează</Button>
          <Button
            onClick={handleEditFirm}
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

      {/* Delete Firm Dialog */}
      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem', color: 'error.main' }}>
          Șterge Firmă
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Ești sigur că vrei să ștergi firma{' '}
            <strong>{deletingFirm?.nume}</strong>?
          </Typography>
          <Alert severity="warning" sx={{ mt: 2 }}>
            Această acțiune nu poate fi anulată. Toate datele asociate cu această firmă vor fi șterse permanent.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDeleteDialog(false)}>Anulează</Button>
          <Button
            onClick={handleDeleteFirm}
            variant="contained"
            color="error"
            sx={{
              textTransform: 'none',
            }}
          >
            Șterge Firmă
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
    </Box>
  );
};

export default Firms; 