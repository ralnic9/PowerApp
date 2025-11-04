import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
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
  Card,
  CardContent,

  Divider,
  Tooltip,
  Avatar,
  LinearProgress,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Visibility,
  VisibilityOff,
  Save,
  Cancel,
  People,
  AdminPanelSettings,
  Security,
  Business,
  SellOutlined,
  Hiking,
  Person,
} from '@mui/icons-material';
import { usersAPI, UserForManagement, CreateUserData, UpdateUserData } from '../services/api';
import { usePermissions } from '../contexts/PermissionsContext';

const roleLabels = {
  admin: 'Administrator',
  ceo: 'CEO/D-CEO',
  manager_agentie: 'Manager Agenție',
  manager_vanzari: 'Manager Vânzări',
  vanzator: 'Vânzător',
  alpinist: 'Alpinist'
};

const roleIcons = {
  admin: <AdminPanelSettings />,
  ceo: <Business />,
  manager_agentie: <Security />,
  manager_vanzari: <People />,
  vanzator: <SellOutlined />,
  alpinist: <Hiking />
};

const roleColors = {
  admin: '#f44336',
  ceo: '#9c27b0',
  manager_agentie: '#3f51b5',
  manager_vanzari: '#2196f3',
  vanzator: '#4caf50',
  alpinist: '#ff9800'
};

interface UserFormData {
  username: string;
  password: string;
  role: 'admin' | 'ceo' | 'manager_agentie' | 'manager_vanzari' | 'vanzator' | 'alpinist';
  comune: string;
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<UserForManagement[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserForManagement | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [formData, setFormData] = useState<UserFormData>({
    username: '',
    password: '',
    role: 'vanzator',
    comune: ''
  });

  const { hasPermission } = usePermissions();

  const loadUsers = async () => {
    try {
      setLoading(true);
      const usersData = await usersAPI.getAll();
      setUsers(usersData);
      setError('');
    } catch (error: any) {
      console.error('Error loading users:', error);
      setError(error.response?.data?.error || 'Eroare la încărcarea utilizatorilor');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleOpenDialog = (user?: UserForManagement) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        username: user.username,
        password: '',
        role: user.role,
        comune: user.comune || ''
      });
    } else {
      setEditingUser(null);
      setFormData({
        username: '',
        password: '',
        role: 'vanzator',
        comune: ''
      });
    }
    setShowPassword(false);
    setDialogOpen(true);
    setError('');
    setSuccess('');
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingUser(null);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async () => {
    try {
      if (!formData.username.trim()) {
        setError('Username-ul este obligatoriu');
        return;
      }

      if (!editingUser && !formData.password.trim()) {
        setError('Parola este obligatorie pentru utilizatori noi');
        return;
      }

      if (editingUser) {
        // Update user
        const updateData: UpdateUserData = {
          username: formData.username,
          role: formData.role,
          comune: formData.comune
        };
        
        if (formData.password.trim()) {
          updateData.password = formData.password;
        }

        await usersAPI.update(editingUser.id, updateData);
        setSuccess('Utilizator actualizat cu succes!');
      } else {
        // Create user
        const createData: CreateUserData = {
          username: formData.username,
          password: formData.password,
          role: formData.role,
          comune: formData.comune
        };

        await usersAPI.create(createData);
        setSuccess('Utilizator creat cu succes!');
      }

      await loadUsers();
      
      setTimeout(() => {
        handleCloseDialog();
      }, 1500);
    } catch (error: any) {
      console.error('Error saving user:', error);
      setError(error.response?.data?.error || 'Eroare la salvarea utilizatorului');
    }
  };

  const handleDelete = async (user: UserForManagement) => {
    if (window.confirm(`Ești sigur că vrei să ștergi utilizatorul "${user.username}"?`)) {
      try {
        await usersAPI.delete(user.id);
        setSuccess('Utilizator șters cu succes!');
        await loadUsers();
        
        setTimeout(() => {
          setSuccess('');
        }, 3000);
      } catch (error: any) {
        console.error('Error deleting user:', error);
        setError(error.response?.data?.error || 'Eroare la ștergerea utilizatorului');
        
        setTimeout(() => {
          setError('');
        }, 5000);
      }
    }
  };

  const getRoleStats = () => {
    const stats = users.reduce((acc, user) => {
      acc[user.role] = (acc[user.role] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(roleLabels).map(([role, label]) => ({
      role,
      label,
      count: stats[role] || 0,
      icon: roleIcons[role as keyof typeof roleIcons],
      color: roleColors[role as keyof typeof roleColors]
    }));
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, maxWidth: '1400px', margin: '0 auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" fontWeight="bold">
          🧑‍💼 Gestionare Utilizatori
        </Typography>
        {hasPermission('users.create') && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
            sx={{
              background: 'linear-gradient(45deg, #667eea 30%, #764ba2 90%)',
              boxShadow: '0 3px 5px 2px rgba(102, 126, 234, .3)',
            }}
          >
            Adaugă Utilizator
          </Button>
        )}
      </Box>

      {/* Success/Error Messages */}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Role Statistics */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          📊 Statistici pe Roluri
        </Typography>
        <Box sx={{ 
          display: 'flex', 
          flexWrap: 'wrap', 
          gap: 2,
          '& > *': {
            flex: { xs: '1 1 100%', sm: '1 1 calc(50% - 8px)', md: '1 1 calc(33.333% - 11px)', lg: '1 1 calc(16.666% - 14px)' },
            minWidth: { xs: '200px', lg: '150px' }
          }
        }}>
          {getRoleStats().map((stat) => (
            <Card key={stat.role} sx={{ height: '100%', borderLeft: `4px solid ${stat.color}` }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar sx={{ bgcolor: stat.color, width: 32, height: 32 }}>
                    {stat.icon}
                  </Avatar>
                  <Box>
                    <Typography variant="h5" fontWeight="bold">
                      {stat.count}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {stat.label}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Users Table */}
      <Paper sx={{ width: '100%', overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 600 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Utilizator</TableCell>
                <TableCell>Rol</TableCell>
                <TableCell>Comună</TableCell>
                <TableCell>Data Creării</TableCell>
                <TableCell align="center">Acțiuni</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar sx={{ bgcolor: roleColors[user.role], width: 36, height: 36 }}>
                        {roleIcons[user.role]}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" fontWeight="medium">
                          {user.username}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          ID: {user.id}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={roleLabels[user.role]}
                      sx={{
                        backgroundColor: roleColors[user.role],
                        color: 'white',
                        fontWeight: 'medium',
                      }}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {user.comune || '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {new Date(user.created_at).toLocaleDateString('ro-RO', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                      {hasPermission('users.edit') && (
                        <Tooltip title="Editează">
                          <IconButton
                            size="small"
                            onClick={() => handleOpenDialog(user)}
                            color="primary"
                          >
                            <Edit fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {hasPermission('users.delete') && (
                        <Tooltip title="Șterge">
                          <IconButton
                            size="small"
                            onClick={() => handleDelete(user)}
                            color="error"
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* User Form Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Person />
            {editingUser ? 'Editează Utilizator' : 'Adaugă Utilizator Nou'}
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            {error && (
              <Alert severity="error">{error}</Alert>
            )}
            {success && (
              <Alert severity="success">{success}</Alert>
            )}

            <TextField
              fullWidth
              label="Username"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
              variant="outlined"
            />

            <Box sx={{ position: 'relative' }}>
              <TextField
                fullWidth
                label={editingUser ? "Parolă nouă (opțional)" : "Parolă"}
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required={!editingUser}
                variant="outlined"
              />
              <IconButton
                sx={{ position: 'absolute', right: 8, top: 8 }}
                onClick={() => setShowPassword(!showPassword)}
                edge="end"
              >
                {showPassword ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </Box>

            <FormControl fullWidth>
              <InputLabel>Rol</InputLabel>
              <Select
                value={formData.role}
                label="Rol"
                onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
              >
                {Object.entries(roleLabels).map(([value, label]) => (
                  <MenuItem key={value} value={value}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {roleIcons[value as keyof typeof roleIcons]}
                      {label}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Comună (opțional)"
              value={formData.comune}
              onChange={(e) => setFormData({ ...formData, comune: e.target.value })}
              variant="outlined"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} startIcon={<Cancel />}>
            Anulează
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            startIcon={<Save />}
            sx={{
              background: 'linear-gradient(45deg, #667eea 30%, #764ba2 90%)',
            }}
          >
            {editingUser ? 'Actualizează' : 'Creează'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Floating Action Button for mobile */}
      {hasPermission('users.create') && (
        <Fab
          color="primary"
          aria-label="add user"
          onClick={() => handleOpenDialog()}
          sx={{
            position: 'fixed',
            bottom: 16,
            right: 16,
            display: { xs: 'flex', md: 'none' },
            background: 'linear-gradient(45deg, #667eea 30%, #764ba2 90%)',
          }}
        >
          <Add />
        </Fab>
      )}
    </Box>
  );
};

export default UserManagement;
