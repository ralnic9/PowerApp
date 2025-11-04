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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Snackbar,
  Slide,
} from '@mui/material';
import {
  Palette,
  Add,
  Edit,
  Delete,
  Euro,
  DateRange,
  CheckCircle,
  Schedule,
  LocationOn,
} from '@mui/icons-material';
import { Decoration, decorationsAPI } from '../services/api';

const Decorations: React.FC = () => {
  const [decorations, setDecorations] = useState<Decoration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [editingDecoration, setEditingDecoration] = useState<Decoration | null>(null);
  const [deletingDecoration, setDeletingDecoration] = useState<Decoration | null>(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info',
  });

  // Form state
  const [decorationForm, setDecorationForm] = useState({
    nume: '',
    descriere: '',
    pret: '',
    status: 'active' as 'active' | 'inactive',
  });

  useEffect(() => {
    loadDecorations();
  }, []);

  const loadDecorations = async () => {
    try {
      setLoading(true);
      const data = await decorationsAPI.getAll();
      setDecorations(data);
    } catch (err) {
      setError('Eroare la încărcarea decorărilor');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDecoration = async () => {
    try {
      const newDecoration = await decorationsAPI.create({
        ...decorationForm,
        pret: parseFloat(decorationForm.pret) || 0,
      });
      setDecorations([...decorations, newDecoration]);
      setOpenDialog(false);
      resetForm();
      showSnackbar('🎨 Decorațiunea a fost creată cu succes!', 'success');
    } catch (err) {
      const errorMessage = 'Eroare la crearea decorațiunii';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const handleEditDecoration = async () => {
    if (!editingDecoration) return;
    try {
      await decorationsAPI.update(editingDecoration.id, {
        ...decorationForm,
        pret: parseFloat(decorationForm.pret) || 0,
      });
      setOpenEditDialog(false);
      setEditingDecoration(null);
      resetForm();
      loadDecorations();
      showSnackbar('✅ Decorațiunea a fost actualizată cu succes!', 'success');
    } catch (err) {
      const errorMessage = 'Eroare la actualizarea decorațiunii';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const handleDeleteDecoration = async () => {
    if (!deletingDecoration) return;
    try {
      await decorationsAPI.delete(deletingDecoration.id);
      setOpenDeleteDialog(false);
      setDeletingDecoration(null);
      loadDecorations();
      showSnackbar('🗑️ Decorațiunea a fost ștearsă cu succes!', 'success');
    } catch (err) {
      const errorMessage = 'Eroare la ștergerea decorațiunii';
      setError(errorMessage);
      showSnackbar(`❌ ${errorMessage}`, 'error');
    }
  };

  const handleOpenEditDialog = (decoration: Decoration) => {
    setEditingDecoration(decoration);
    setDecorationForm({
      nume: decoration.nume,
      descriere: decoration.descriere || '',
      pret: decoration.pret?.toString() || '',
      status: (decoration.status as 'active' | 'inactive') || 'active',
    });
    setOpenEditDialog(true);
  };

  const handleOpenDeleteDialog = (decoration: Decoration) => {
    setDeletingDecoration(decoration);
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
    setDecorationForm({
      nume: '',
      descriere: '',
      pret: '',
      status: 'active',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'disponibil':
        return 'success';
      case 'ocupat':
        return 'error';
      case 'programat':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'disponibil':
        return <CheckCircle />;
      case 'ocupat':
        return <Schedule />;
      case 'programat':
        return <DateRange />;
      default:
        return <Palette />;
    }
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
          Se încarcă decorările...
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
            <Palette sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
            <Box>
              <Typography variant="h3" fontWeight="bold" gutterBottom>
                Decorări Creative
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.9 }}>
                Servicii de decorare și amenajare spații
              </Typography>
            </Box>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 4, mt: 3 }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold">
                {decorations.length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Total Proiecte
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold">
                {decorations.filter(d => d.status?.toLowerCase() === 'disponibil').length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Disponibile
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold">
                {(() => {
                  const totalValue = decorations
                    .filter(d => d.pret && d.pret > 0)
                    .reduce((sum, d) => sum + Number(d.pret || 0), 0);
                  return totalValue.toLocaleString('ro-RO', { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 2 
                  });
                })()} RON
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Valoare Totală
              </Typography>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Decorations Grid */}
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
        {decorations.map((decoration, index) => (
          <Card
            key={decoration.id}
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
            {/* Status Badge */}
            <Chip
              icon={getStatusIcon(decoration.status)}
              label={decoration.status || 'Disponibil'}
              color={getStatusColor(decoration.status) as any}
              size="small"
              sx={{
                position: 'absolute',
                top: 16,
                right: 16,
                zIndex: 2,
                fontWeight: 700,
                backdropFilter: 'blur(10px)',
              }}
            />

            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Avatar
                  sx={{
                    background: 'linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)',
                    width: 56,
                    height: 56,
                    mr: 2,
                    fontSize: '1.5rem',
                    fontWeight: 700,
                  }}
                >
                  <Palette sx={{ fontSize: 28 }} />
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography
                    variant="h6"
                    fontWeight="bold"
                    sx={{
                      background: 'linear-gradient(45deg, #ed8936, #dd6b20)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {decoration.nume}
                  </Typography>
                  <Chip
                    label="Decorare"
                    size="small"
                    color="warning"
                    sx={{ mt: 0.5 }}
                  />
                </Box>
              </Box>

              <Box sx={{ mb: 3 }}>
                {decoration.descriere && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <DateRange sx={{ fontSize: 18, color: 'primary.main', mr: 1 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                      {decoration.descriere}
                    </Typography>
                  </Box>
                )}

                {decoration.pret && (
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <Euro sx={{ fontSize: 18, color: 'success.main', mr: 1 }} />
                    <Typography 
                      variant="body1" 
                      sx={{
                        fontWeight: 700,
                        background: 'linear-gradient(45deg, #4caf50, #45a049)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      {Number(decoration.pret || 0).toLocaleString('ro-RO', { 
                        minimumFractionDigits: 2, 
                        maximumFractionDigits: 2 
                      })} RON
                    </Typography>
                  </Box>
                )}

                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <LocationOn sx={{ fontSize: 18, color: 'info.main', mr: 1 }} />
                  <Typography variant="body2" color="info.main" sx={{ fontWeight: 600 }}>
                    Proiect Personalizat
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<Edit />}
                  onClick={() => handleOpenEditDialog(decoration)}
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
                  onClick={() => handleOpenDeleteDialog(decoration)}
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

      {/* Add Decoration FAB */}
      <Fab
        color="primary"
        aria-label="add decoration"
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
      {decorations.length === 0 && (
        <Paper
          className="glassmorphism-strong"
          sx={{
            textAlign: 'center',
            py: 8,
            borderRadius: 4,
            mt: 4,
          }}
        >
          <Palette sx={{ fontSize: 120, color: 'primary.light', mb: 3, opacity: 0.5 }} />
          <Typography variant="h4" color="text.primary" fontWeight="bold" gutterBottom>
            Nu sunt decorări disponibile
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 400, mx: 'auto' }}>
            Adaugă primul proiect de decorare pentru a începe să oferi servicii complete de amenajare spații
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
            Adaugă Prima Decorare
          </Button>
        </Paper>
      )}

      {/* Add Decoration Dialog */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Adaugă Decorațiune Nouă
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 1 }}>
            <TextField
              fullWidth
              label="Nume Decorațiune"
              value={decorationForm.nume}
              onChange={(e) => setDecorationForm({ ...decorationForm, nume: e.target.value })}
              placeholder="Numele decorațiunii"
              required
            />
            <TextField
              fullWidth
              label="Descriere"
              value={decorationForm.descriere}
              onChange={(e) => setDecorationForm({ ...decorationForm, descriere: e.target.value })}
              placeholder="Descrierea decorațiunii"
              multiline
              rows={3}
            />
            <TextField
              fullWidth
              label="Preț (RON)"
              type="number"
              value={decorationForm.pret}
              onChange={(e) => setDecorationForm({ ...decorationForm, pret: e.target.value })}
              placeholder="0.00"
              inputProps={{ min: 0, step: 0.01 }}
            />
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={decorationForm.status}
                onChange={(e) => setDecorationForm({ ...decorationForm, status: e.target.value as 'active' | 'inactive' })}
                label="Status"
              >
                <MenuItem value="active">Activ</MenuItem>
                <MenuItem value="inactive">Inactiv</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDialog(false)}>Anulează</Button>
          <Button
            onClick={handleCreateDecoration}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              textTransform: 'none',
            }}
          >
            Creează Decorațiune
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Decoration Dialog */}
      <Dialog
        open={openEditDialog}
        onClose={() => setOpenEditDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          Editează Decorațiune
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 1 }}>
            <TextField
              fullWidth
              label="Nume Decorațiune"
              value={decorationForm.nume}
              onChange={(e) => setDecorationForm({ ...decorationForm, nume: e.target.value })}
              placeholder="Numele decorațiunii"
              required
            />
            <TextField
              fullWidth
              label="Descriere"
              value={decorationForm.descriere}
              onChange={(e) => setDecorationForm({ ...decorationForm, descriere: e.target.value })}
              placeholder="Descrierea decorațiunii"
              multiline
              rows={3}
            />
            <TextField
              fullWidth
              label="Preț (RON)"
              type="number"
              value={decorationForm.pret}
              onChange={(e) => setDecorationForm({ ...decorationForm, pret: e.target.value })}
              placeholder="0.00"
              inputProps={{ min: 0, step: 0.01 }}
            />
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={decorationForm.status}
                onChange={(e) => setDecorationForm({ ...decorationForm, status: e.target.value as 'active' | 'inactive' })}
                label="Status"
              >
                <MenuItem value="active">Activ</MenuItem>
                <MenuItem value="inactive">Inactiv</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenEditDialog(false)}>Anulează</Button>
          <Button
            onClick={handleEditDecoration}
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

      {/* Delete Decoration Dialog */}
      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 'bold', fontSize: '1.25rem', color: 'error.main' }}>
          Șterge Decorațiune
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            Ești sigur că vrei să ștergi decorațiunea{' '}
            <strong>{deletingDecoration?.nume}</strong>?
          </Typography>
          <Alert severity="warning" sx={{ mt: 2 }}>
            Această acțiune nu poate fi anulată. Toate datele asociate cu această decorațiune vor fi șterse permanent.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenDeleteDialog(false)}>Anulează</Button>
          <Button
            onClick={handleDeleteDecoration}
            variant="contained"
            color="error"
            sx={{
              textTransform: 'none',
            }}
          >
            Șterge Decorațiune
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

export default Decorations; 