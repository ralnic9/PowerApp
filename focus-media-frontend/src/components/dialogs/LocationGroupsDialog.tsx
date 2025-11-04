import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  TextField,
  Chip,
  Alert,
  CircularProgress,
  Divider,
  Card,
  CardContent,
  CardActions,
  Fab,
} from '@mui/material';
import {
  Add,
  Delete,
  Group,
  LocationOn,
  Edit,
  Save,
  Cancel,
} from '@mui/icons-material';
import { LocationGroup, LocationGroupDetails, locationGroupsAPI, Location } from '../../services/api';

interface LocationGroupsDialogProps {
  open: boolean;
  onClose: () => void;
  selectedLocationIds: number[];
  onGroupUpdate?: () => void;
}

const LocationGroupsDialog: React.FC<LocationGroupsDialogProps> = ({
  open,
  onClose,
  selectedLocationIds,
  onGroupUpdate,
}) => {
  const [groups, setGroups] = useState<LocationGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [editingGroup, setEditingGroup] = useState<string | null>(null);
  const [groupDetails, setGroupDetails] = useState<LocationGroupDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Load groups when dialog opens
  useEffect(() => {
    if (open) {
      loadGroups();
    }
  }, [open]);

  const loadGroups = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('🔄 Loading location groups...');
      const groupsData = await locationGroupsAPI.getAll();
      console.log('📊 Groups data received:', groupsData, 'Type:', typeof groupsData, 'Is Array:', Array.isArray(groupsData));
      // Ensure groups is always an array
      setGroups(Array.isArray(groupsData) ? groupsData : []);
    } catch (err: any) {
      console.error('❌ Error loading groups:', err);
      setError('Eroare la încărcarea grupurilor: ' + (err.message || 'Eroare necunoscută'));
      setGroups([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const loadGroupDetails = async (groupName: string) => {
    try {
      setLoadingDetails(true);
      const details = await locationGroupsAPI.getDetails(groupName);
      setGroupDetails(details);
    } catch (err: any) {
      setError('Eroare la încărcarea detaliilor grupului: ' + (err.message || 'Eroare necunoscută'));
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) {
      setError('Numele grupului este obligatoriu');
      return;
    }

    try {
      setCreatingGroup(true);
      setError('');
      await locationGroupsAPI.create(newGroupName.trim());
      setNewGroupName('');
      setSuccess(`Grupul "${newGroupName.trim()}" a fost creat cu succes`);
      await loadGroups();
    } catch (err: any) {
      setError('Eroare la crearea grupului: ' + (err.message || 'Eroare necunoscută'));
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleDeleteGroup = async (groupName: string) => {
    if (!window.confirm(`Sigur vrei să ștergi grupul "${groupName}"? Toate locațiile din acest grup vor fi eliminate din grup.`)) {
      return;
    }

    try {
      setLoading(true);
      setError('');
      await locationGroupsAPI.delete(groupName);
      setSuccess(`Grupul "${groupName}" a fost șters cu succes`);
      await loadGroups();
      if (groupDetails?.name === groupName) {
        setGroupDetails(null);
      }
    } catch (err: any) {
      setError('Eroare la ștergerea grupului: ' + (err.message || 'Eroare necunoscută'));
    } finally {
      setLoading(false);
    }
  };

  const handleAddToGroup = async (groupName: string) => {
    if (selectedLocationIds.length === 0) {
      setError('Selectează cel puțin o locație pentru a o adăuga în grup');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const result = await locationGroupsAPI.addMembers(groupName, selectedLocationIds);
      setSuccess(result.message);
      await loadGroups();
      if (groupDetails?.name === groupName) {
        await loadGroupDetails(groupName);
      }
      onGroupUpdate?.();
    } catch (err: any) {
      setError('Eroare la adăugarea locațiilor în grup: ' + (err.message || 'Eroare necunoscută'));
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFromGroup = async (groupName: string, locationIds: number[]) => {
    try {
      setLoading(true);
      setError('');
      const result = await locationGroupsAPI.removeMembers(groupName, locationIds);
      setSuccess(result.message);
      await loadGroups();
      if (groupDetails?.name === groupName) {
        await loadGroupDetails(groupName);
      }
      onGroupUpdate?.();
    } catch (err: any) {
      setError('Eroare la eliminarea locațiilor din grup: ' + (err.message || 'Eroare necunoscută'));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setError('');
    setSuccess('');
    setNewGroupName('');
    setEditingGroup(null);
    setGroupDetails(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Group color="primary" />
        Gestionează Grupurile de Locații
      </DialogTitle>

      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        {/* Create new group */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Creează Grup Nou
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <TextField
                fullWidth
                label="Numele grupului"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="ex: Billboard-uri Centru, Panouri Autostradă"
                disabled={creatingGroup}
              />
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={handleCreateGroup}
                disabled={creatingGroup || !newGroupName.trim()}
                sx={{ minWidth: 120 }}
              >
                {creatingGroup ? <CircularProgress size={20} /> : 'Creează'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Selected locations info */}
        {selectedLocationIds.length > 0 && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Locații Selectate ({selectedLocationIds.length})
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Poți adăuga aceste locații în orice grup existent
              </Typography>
            </CardContent>
          </Card>
        )}

        {/* Groups list */}
        <Typography variant="h6" gutterBottom>
          Grupurile Existente
        </Typography>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : !Array.isArray(groups) || groups.length === 0 ? (
          <Alert severity="info">
            Nu există grupuri create încă. Creează primul grup pentru a organiza locațiile.
          </Alert>
        ) : (
          <List>
            {Array.isArray(groups) && groups.map((group, index) => (
              <React.Fragment key={group.name}>
                <ListItem
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 2,
                    mb: 1,
                    '&:hover': {
                      backgroundColor: 'action.hover',
                    },
                  }}
                >
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="h6">{group.name}</Typography>
                        <Chip
                          label={`${group.location_count} locații`}
                          size="small"
                          color="primary"
                          variant="outlined"
                        />
                      </Box>
                    }
                    secondary={
                      <Box sx={{ mt: 1 }}>
                        <Button
                          size="small"
                          startIcon={<LocationOn />}
                          onClick={() => loadGroupDetails(group.name)}
                          disabled={loadingDetails}
                        >
                          Vezi Locații
                        </Button>
                        {selectedLocationIds.length > 0 && (
                          <Button
                            size="small"
                            startIcon={<Add />}
                            onClick={() => handleAddToGroup(group.name)}
                            disabled={loading}
                            sx={{ ml: 1 }}
                          >
                            Adaugă Selectate
                          </Button>
                        )}
                      </Box>
                    }
                  />
                  <ListItemSecondaryAction>
                    <IconButton
                      edge="end"
                      onClick={() => handleDeleteGroup(group.name)}
                      disabled={loading}
                      color="error"
                    >
                      <Delete />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>

                {/* Group details */}
                {groupDetails?.name === group.name && (
                  <Box sx={{ ml: 4, mb: 2 }}>
                    {loadingDetails ? (
                      <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                        <CircularProgress size={24} />
                      </Box>
                    ) : (
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle1" gutterBottom>
                            Locații în grupul "{group.name}"
                          </Typography>
                          {groupDetails.locations.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">
                              Nu există locații în acest grup
                            </Typography>
                          ) : (
                            <List dense>
                              {groupDetails.locations.map((location) => (
                                <ListItem key={location.id}>
                                  <ListItemText
                                    primary={location.nume || `${location.oras} - ${location.adresa}`}
                                    secondary={`${location.oras}, ${location.judet}`}
                                  />
                                  <ListItemSecondaryAction>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleRemoveFromGroup(group.name, [location.id])}
                                      disabled={loading}
                                      color="error"
                                    >
                                      <Delete />
                                    </IconButton>
                                  </ListItemSecondaryAction>
                                </ListItem>
                              ))}
                            </List>
                          )}
                        </CardContent>
                      </Card>
                    )}
                  </Box>
                )}
              </React.Fragment>
            ))}
          </List>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Închide
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default LocationGroupsDialog;
