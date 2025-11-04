import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  CircularProgress,
  Fab,
  Badge,
  Avatar,
  LinearProgress,
  Divider,
  IconButton,
  Tooltip,
  ImageList,
  ImageListItem,
  ImageListItemBar,
} from '@mui/material';
import {
  Add as AddIcon,
  Build as BuildIcon,
  Photo as PhotoIcon,
  Schedule as ScheduleIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Assignment as AssignmentIcon,
  Visibility as VisibilityIcon,
  Edit as EditIcon,
  CloudUpload as CloudUploadIcon,
  LocationOn as LocationOnIcon,
  Person as PersonIcon,
  CalendarToday as CalendarTodayIcon,
  Euro as EuroIcon,
} from '@mui/icons-material';
import { usePermissions } from '../contexts/PermissionsContext';
import { useAuth } from '../contexts/AuthContext';
import {
  decorationTasksAPI,
  locationsAPI,
  usersAPI,
  DecorationTask,
  DecorationPhoto,
  CreateDecorationTask,
  UpdateDecorationTask,
  Location,
  UserForManagement,
} from '../services/api';

const DecorationTasks: React.FC = () => {
  const { hasPermission } = usePermissions();
  const { user } = useAuth();
  const [tasks, setTasks] = useState<DecorationTask[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [users, setUsers] = useState<UserForManagement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Dialog states
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [openPhotoDialog, setOpenPhotoDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState<DecorationTask | null>(null);
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assignedToFilter, setAssignedToFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');

  // Form states
  const [formData, setFormData] = useState<CreateDecorationTask>({
    location_id: 0,
    assigned_to: 0,
    title: '',
    description: '',
    task_type: 'installation',
    priority: 'medium',
    scheduled_date: '',
    start_time: '',
    end_time: '',
    estimated_duration: 0,
    production_cost: 0,
    materials_needed: '',
    special_requirements: '',
    access_instructions: '',
    safety_notes: ''
  });

  // Photo upload states
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoType, setPhotoType] = useState<'before' | 'during' | 'after' | 'monitoring' | 'issue' | 'completion'>('during');
  const [photoDescription, setPhotoDescription] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load tasks first (most important for alpinists)
      const tasksData = await decorationTasksAPI.getAll();
      setTasks(tasksData);
      
      // Load other data in background
      const [locationsResponse, usersData] = await Promise.all([
        locationsAPI.getAll(),
        (hasPermission('users.view') || hasPermission('users.view_alpinists')) ? usersAPI.getAll() : Promise.resolve([])
      ]);
      
      // Extrage array-ul de locații din răspuns
      const locationsData = Array.isArray(locationsResponse) ? locationsResponse : locationsResponse.data;
      setLocations(locationsData);
      setUsers(usersData);
    } catch (err) {
      setError('Eroare la încărcarea datelor');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Filtered tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (assignedToFilter !== 'all' && task.assigned_to.toString() !== assignedToFilter) return false;
      
      // Filter by month
      if (monthFilter !== 'all') {
        const taskDate = task.completed_at || task.created_at;
        const taskMonth = new Date(taskDate).toISOString().slice(0, 7); // YYYY-MM format
        if (taskMonth !== monthFilter) return false;
      }
      
      return true;
    });
  }, [tasks, statusFilter, priorityFilter, assignedToFilter, monthFilter]);

  // Statistics
  const statistics = useMemo(() => {
    const pending = filteredTasks.filter(t => t.status === 'pending').length;
    const inProgress = filteredTasks.filter(t => t.status === 'in_progress').length;
    const completed = filteredTasks.filter(t => t.status === 'completed').length;
    const urgent = filteredTasks.filter(t => t.priority === 'urgent' && t.status !== 'completed').length;
    
    // Calculate total costs based on filtered tasks
    const totalProductionCost = filteredTasks.reduce((sum, task) => sum + (task.production_cost || 0), 0);
    const completedTasksCost = filteredTasks
      .filter(t => t.status === 'completed')
      .reduce((sum, task) => sum + (task.production_cost || 0), 0);
    
    return { pending, inProgress, completed, urgent, totalProductionCost, completedTasksCost };
  }, [filteredTasks]);

  // Available months for filtering
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    tasks.forEach(task => {
      const taskDate = task.completed_at || task.created_at;
      const month = new Date(taskDate).toISOString().slice(0, 7);
      months.add(month);
    });
    return Array.from(months).sort().reverse();
  }, [tasks]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'warning';
      case 'assigned': return 'info';
      case 'in_progress': return 'primary';
      case 'completed': return 'success';
      case 'cancelled': return 'error';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getTaskTypeIcon = (type: string) => {
    switch (type) {
      case 'installation': return <BuildIcon />;
      case 'removal': return <BuildIcon />;
      case 'maintenance': return <BuildIcon />;
      case 'monitoring': return <VisibilityIcon />;
      default: return <AssignmentIcon />;
    }
  };

  const handleCreateTask = async () => {
    try {
      if (!formData.title || !formData.location_id || !formData.assigned_to) {
        setError('Completați toate câmpurile obligatorii');
        return;
      }

      // Validate production cost - it should be >= 0
      if ((formData.production_cost || 0) < 0) {
        setError('Costul de producție nu poate fi negativ');
        return;
      }

      await decorationTasksAPI.create(formData);
      setOpenCreateDialog(false);
      setFormData({
        location_id: 0,
        assigned_to: 0,
        title: '',
        description: '',
        task_type: 'installation',
        priority: 'medium',
        scheduled_date: '',
        start_time: '',
        end_time: '',
        estimated_duration: 0,
        production_cost: 0,
        materials_needed: '',
        special_requirements: '',
        access_instructions: '',
        safety_notes: ''
      });
      loadData();
    } catch (err) {
      setError('Eroare la crearea task-ului');
      console.error(err);
    }
  };

  const handleViewTask = async (task: DecorationTask) => {
    try {
      const taskDetails = await decorationTasksAPI.getById(task.id);
      setSelectedTask(taskDetails);
      setOpenViewDialog(true);
    } catch (err) {
      setError('Eroare la încărcarea detaliilor task-ului');
      console.error(err);
    }
  };

  const handleUpdateTaskStatus = async (taskId: number, status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled', completionNotes?: string) => {
    try {
      const updateData: UpdateDecorationTask = { status };
      if (completionNotes) {
        updateData.completion_notes = completionNotes;
      }
      
      await decorationTasksAPI.update(taskId, updateData);
      loadData();
      setOpenViewDialog(false);
    } catch (err) {
      setError('Eroare la actualizarea task-ului');
      console.error(err);
    }
  };

  const handlePhotoUpload = async () => {
    if (!selectedPhoto || !selectedTask) return;

    try {
      setUploading(true);
      await decorationTasksAPI.uploadPhoto(selectedTask.id, selectedPhoto, photoType, photoDescription);
      
      // Reload task details to show new photo
      const updatedTask = await decorationTasksAPI.getById(selectedTask.id);
      setSelectedTask(updatedTask);
      
      setSelectedPhoto(null);
      setPhotoDescription('');
      setOpenPhotoDialog(false);
    } catch (err) {
      setError('Eroare la upload-ul pozei');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ro-RO');
  };

  const formatTime = (timeString: string) => {
    return timeString ? timeString.substring(0, 5) : '';
  };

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
        <Typography variant="h4" component="h1">
          Task-uri Decorări
        </Typography>
        {hasPermission('decorations.create') && (
          <Fab
            color="primary"
            aria-label="add task"
            onClick={() => setOpenCreateDialog(true)}
            sx={{ 
              position: 'fixed', 
              bottom: { xs: 80, sm: 16 }, 
              right: { xs: 16, sm: 16 }, 
              zIndex: 1100,
              width: { xs: 56, sm: 56 },
              height: { xs: 56, sm: 56 },
              '&:hover': {
                transform: 'scale(1.05)',
              }
            }}
          >
            <AddIcon sx={{ fontSize: { xs: '1.5rem', sm: '1.5rem' } }} />
          </Fab>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { 
          xs: '1fr', 
          sm: 'repeat(2, 1fr)', 
          md: 'repeat(3, 1fr)', 
          lg: 'repeat(6, 1fr)' 
        }, 
        gap: 2, 
        mb: 3 
      }}>
        <Card sx={{ 
          background: 'linear-gradient(135deg, #ffd54f 0%, #ffb300 100%)', 
          color: 'white',
          minHeight: { xs: '120px', sm: '140px' }
        }}>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>Pendinte</Typography>
                <Typography variant="h4" sx={{ fontSize: { xs: '1.8rem', sm: '2.125rem' } }}>{statistics.pending}</Typography>
              </Box>
              <ScheduleIcon sx={{ fontSize: { xs: 36, sm: 48 }, opacity: 0.8 }} />
            </Box>
          </CardContent>
        </Card>
        
        <Card sx={{ 
          background: 'linear-gradient(135deg, #42a5f5 0%, #1976d2 100%)', 
          color: 'white',
          minHeight: { xs: '120px', sm: '140px' }
        }}>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>În Progres</Typography>
                <Typography variant="h4" sx={{ fontSize: { xs: '1.8rem', sm: '2.125rem' } }}>{statistics.inProgress}</Typography>
              </Box>
              <BuildIcon sx={{ fontSize: { xs: 36, sm: 48 }, opacity: 0.8 }} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ 
          background: 'linear-gradient(135deg, #66bb6a 0%, #388e3c 100%)', 
          color: 'white',
          minHeight: { xs: '120px', sm: '140px' }
        }}>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>Completate</Typography>
                <Typography variant="h4" sx={{ fontSize: { xs: '1.8rem', sm: '2.125rem' } }}>{statistics.completed}</Typography>
              </Box>
              <CheckCircleIcon sx={{ fontSize: { xs: 36, sm: 48 }, opacity: 0.8 }} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ 
          background: 'linear-gradient(135deg, #ef5350 0%, #c62828 100%)', 
          color: 'white',
          minHeight: { xs: '120px', sm: '140px' }
        }}>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>Urgente</Typography>
                <Typography variant="h4" sx={{ fontSize: { xs: '1.8rem', sm: '2.125rem' } }}>{statistics.urgent}</Typography>
              </Box>
              <WarningIcon sx={{ fontSize: { xs: 36, sm: 48 }, opacity: 0.8 }} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ 
          background: 'linear-gradient(135deg, #26a69a 0%, #00695c 100%)', 
          color: 'white',
          minHeight: { xs: '120px', sm: '140px' }
        }}>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>Cost Total</Typography>
                <Typography variant="h4" sx={{ fontSize: { xs: '1.8rem', sm: '2.125rem' } }}>{statistics.totalProductionCost.toLocaleString()} RON</Typography>
              </Box>
              <EuroIcon sx={{ fontSize: { xs: 36, sm: 48 }, opacity: 0.8 }} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ 
          background: 'linear-gradient(135deg, #ff7043 0%, #d84315 100%)', 
          color: 'white',
          minHeight: { xs: '120px', sm: '140px' }
        }}>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h6" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>Cost Completate</Typography>
                <Typography variant="h4" sx={{ fontSize: { xs: '1.8rem', sm: '2.125rem' } }}>{statistics.completedTasksCost.toLocaleString()} RON</Typography>
              </Box>
              <CheckCircleIcon sx={{ fontSize: { xs: 36, sm: 48 }, opacity: 0.8 }} />
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Filtrare</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '30%' } }}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <MenuItem value="all">Toate</MenuItem>
                  <MenuItem value="pending">Pendinte</MenuItem>
                  <MenuItem value="assigned">Asignate</MenuItem>
                  <MenuItem value="in_progress">În Progres</MenuItem>
                  <MenuItem value="completed">Completate</MenuItem>
                  <MenuItem value="cancelled">Anulate</MenuItem>
                </Select>
              </FormControl>
            </Box>
            
            <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '30%' } }}>
              <FormControl fullWidth>
                <InputLabel>Prioritate</InputLabel>
                <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
                  <MenuItem value="all">Toate</MenuItem>
                  <MenuItem value="urgent">Urgent</MenuItem>
                  <MenuItem value="high">Ridicată</MenuItem>
                  <MenuItem value="medium">Medie</MenuItem>
                  <MenuItem value="low">Scăzută</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {user?.role !== 'alpinist' && (
              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '30%' } }}>
                <FormControl fullWidth>
                  <InputLabel>Asignat</InputLabel>
                  <Select value={assignedToFilter} onChange={(e) => setAssignedToFilter(e.target.value)}>
                    <MenuItem value="all">Toți</MenuItem>
                    {users.filter(u => u.role === 'alpinist').map((alpinist) => (
                      <MenuItem key={alpinist.id} value={alpinist.id.toString()}>
                        {alpinist.username}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            )}

            <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '30%' } }}>
              <FormControl fullWidth>
                <InputLabel>Luna</InputLabel>
                <Select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
                  <MenuItem value="all">Toate lunile</MenuItem>
                  {availableMonths.map((month) => (
                    <MenuItem key={month} value={month}>
                      {new Date(month + '-01').toLocaleDateString('ro-RO', { 
                        year: 'numeric', 
                        month: 'long' 
                      })}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Tasks Table */}
      <Card>
        <CardContent sx={{ p: { xs: 1, sm: 2 } }}>
          <TableContainer sx={{ 
            overflowX: 'auto',
            '&::-webkit-scrollbar': {
              height: '8px',
            },
            '&::-webkit-scrollbar-track': {
              background: 'rgba(0,0,0,0.1)',
              borderRadius: '4px',
            },
            '&::-webkit-scrollbar-thumb': {
              background: 'rgba(0,0,0,0.3)',
              borderRadius: '4px',
            },
          }}>
            <Table sx={{ minWidth: { xs: 800, sm: 'auto' } }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Tip</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Titlu</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Locație</TableCell>
                  {user?.role !== 'alpinist' && <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Asignat</TableCell>}
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Prioritate</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Status</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Cost Producție</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Programat</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Poze</TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Acțiuni</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredTasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell>
                      <Tooltip title={task.task_type}>
                        {getTaskTypeIcon(task.task_type)}
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2">{task.title}</Typography>
                      {task.description && (
                        <Typography variant="caption" color="textSecondary">
                          {task.description.substring(0, 50)}...
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LocationOnIcon fontSize="small" />
                        <Box>
                          <Typography variant="body2">{task.location_name}</Typography>
                          <Typography variant="caption" color="textSecondary">
                            {task.location_address}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    {user?.role !== 'alpinist' && (
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <PersonIcon fontSize="small" />
                          <Typography variant="body2">{task.assigned_to_name}</Typography>
                        </Box>
                      </TableCell>
                    )}
                    <TableCell>
                      <Chip 
                        label={task.priority} 
                        color={getPriorityColor(task.priority) as any}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={task.status} 
                        color={getStatusColor(task.status) as any}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <EuroIcon fontSize="small" color="success" />
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            fontWeight: 600,
                            color: task.production_cost > 0 ? 'success.main' : 'text.secondary'
                          }}
                        >
                          {task.production_cost.toLocaleString()} RON
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {task.scheduled_date && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <CalendarTodayIcon fontSize="small" />
                          <Box>
                            <Typography variant="body2">{formatDate(task.scheduled_date)}</Typography>
                            {task.start_time && (
                              <Typography variant="caption">
                                {formatTime(task.start_time)} - {formatTime(task.end_time || '')}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge badgeContent={task.photos_count} color="primary">
                        <PhotoIcon />
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        onClick={() => handleViewTask(task)}
                        startIcon={<VisibilityIcon />}
                      >
                        Vezi
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Create Task Dialog */}
      <Dialog open={openCreateDialog} onClose={() => setOpenCreateDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Creare Task Decorare</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <TextField
                  fullWidth
                  label="Titlu"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  required
                />
              </Box>
              
              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <FormControl fullWidth required>
                  <InputLabel>Locație</InputLabel>
                  <Select
                    value={formData.location_id}
                    onChange={(e) => setFormData({...formData, location_id: Number(e.target.value)})}
                  >
                    {locations.map((location) => (
                      <MenuItem key={location.id} value={location.id}>
                        {location.nume} - {location.adresa}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <FormControl fullWidth required>
                  <InputLabel>Asignat</InputLabel>
                  <Select
                    value={formData.assigned_to}
                    onChange={(e) => setFormData({...formData, assigned_to: Number(e.target.value)})}
                  >
                    {users.filter(u => u.role === 'alpinist').map((alpinist) => (
                      <MenuItem key={alpinist.id} value={alpinist.id}>
                        {alpinist.username}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <FormControl fullWidth>
                  <InputLabel>Tip Task</InputLabel>
                  <Select
                    value={formData.task_type}
                    onChange={(e) => setFormData({...formData, task_type: e.target.value as any})}
                  >
                    <MenuItem value="installation">Instalare</MenuItem>
                    <MenuItem value="removal">Demontare</MenuItem>
                    <MenuItem value="maintenance">Întreținere</MenuItem>
                    <MenuItem value="monitoring">Monitorizare</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <FormControl fullWidth>
                  <InputLabel>Prioritate</InputLabel>
                  <Select
                    value={formData.priority}
                    onChange={(e) => setFormData({...formData, priority: e.target.value as any})}
                  >
                    <MenuItem value="low">Scăzută</MenuItem>
                    <MenuItem value="medium">Medie</MenuItem>
                    <MenuItem value="high">Ridicată</MenuItem>
                    <MenuItem value="urgent">Urgent</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <TextField
                  fullWidth
                  label="Data Programată"
                  type="date"
                  value={formData.scheduled_date}
                  onChange={(e) => setFormData({...formData, scheduled_date: e.target.value})}
                  InputLabelProps={{ shrink: true }}
                />
              </Box>
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Descriere"
                multiline
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <TextField
                  fullWidth
                  label="Ora Start"
                  type="time"
                  value={formData.start_time}
                  onChange={(e) => setFormData({...formData, start_time: e.target.value})}
                  InputLabelProps={{ shrink: true }}
                />
              </Box>

              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <TextField
                  fullWidth
                  label="Ora Sfârșit"
                  type="time"
                  value={formData.end_time}
                  onChange={(e) => setFormData({...formData, end_time: e.target.value})}
                  InputLabelProps={{ shrink: true }}
                />
              </Box>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <TextField
                  fullWidth
                  label="Durată Estimată (minute)"
                  type="number"
                  value={formData.estimated_duration}
                  onChange={(e) => setFormData({...formData, estimated_duration: Number(e.target.value)})}
                />
              </Box>

              <Box sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: '45%' } }}>
                <TextField
                  fullWidth
                  label="Cost Producție (RON) *"
                  type="number"
                  value={formData.production_cost}
                  onChange={(e) => setFormData({...formData, production_cost: Number(e.target.value)})}
                  helperText="Costul de producție pentru această decorare (poate fi 0 dacă clientul face producția)"
                  required
                  sx={{
                    '& .MuiInputLabel-root': {
                      color: 'primary.main',
                      fontWeight: 600
                    },
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': {
                        borderColor: 'primary.main',
                      },
                    }
                  }}
                />
              </Box>
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Materiale Necesare"
                multiline
                rows={2}
                value={formData.materials_needed}
                onChange={(e) => setFormData({...formData, materials_needed: e.target.value})}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Instrucțiuni Acces"
                multiline
                rows={2}
                value={formData.access_instructions}
                onChange={(e) => setFormData({...formData, access_instructions: e.target.value})}
              />
            </Box>

            <Box>
              <TextField
                fullWidth
                label="Note Siguranță"
                multiline
                rows={2}
                value={formData.safety_notes}
                onChange={(e) => setFormData({...formData, safety_notes: e.target.value})}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreateDialog(false)}>Anulează</Button>
          <Button onClick={handleCreateTask} variant="contained">Creează</Button>
        </DialogActions>
      </Dialog>

      {/* View Task Dialog */}
      <Dialog open={openViewDialog} onClose={() => setOpenViewDialog(false)} maxWidth="lg" fullWidth>
        {selectedTask && (
          <>
            <DialogTitle>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">{selectedTask.title}</Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Chip label={selectedTask.status} color={getStatusColor(selectedTask.status) as any} />
                  <Chip label={selectedTask.priority} color={getPriorityColor(selectedTask.priority) as any} />
                </Box>
              </Box>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
                {/* Task Details */}
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h6" gutterBottom>Detalii Task</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Box>
                      <Typography variant="subtitle2" color="textSecondary">Locație:</Typography>
                      <Typography>{selectedTask.location_name} - {selectedTask.location_address}</Typography>
                    </Box>
                    
                    <Box>
                      <Typography variant="subtitle2" color="textSecondary">Asignat:</Typography>
                      <Typography>{selectedTask.assigned_to_name}</Typography>
                    </Box>
                    
                    <Box>
                      <Typography variant="subtitle2" color="textSecondary">Creat de:</Typography>
                      <Typography>{selectedTask.created_by_name}</Typography>
                    </Box>
                    
                    {selectedTask.description && (
                      <Box>
                        <Typography variant="subtitle2" color="textSecondary">Descriere:</Typography>
                        <Typography>{selectedTask.description}</Typography>
                      </Box>
                    )}
                    
                    {selectedTask.scheduled_date && (
                      <Box>
                        <Typography variant="subtitle2" color="textSecondary">Programat:</Typography>
                        <Typography>
                          {formatDate(selectedTask.scheduled_date)}
                          {selectedTask.start_time && ` ${formatTime(selectedTask.start_time)}`}
                          {selectedTask.end_time && ` - ${formatTime(selectedTask.end_time)}`}
                        </Typography>
                      </Box>
                    )}
                    
                    {selectedTask.completion_notes && (
                      <Box>
                        <Typography variant="subtitle2" color="textSecondary">Note Finalizare:</Typography>
                        <Typography>{selectedTask.completion_notes}</Typography>
                      </Box>
                    )}
                    
                    <Box>
                      <Typography variant="subtitle2" color="textSecondary">Cost Producție:</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <EuroIcon fontSize="small" color="success" />
                        <Typography 
                          variant="h6" 
                          sx={{ 
                            fontWeight: 700,
                            color: selectedTask.production_cost > 0 ? 'success.main' : 'text.secondary'
                          }}
                        >
                          {selectedTask.production_cost.toLocaleString()} RON
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </Box>

                {/* Photos */}
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6">Poze ({selectedTask.photos?.length || 0})</Typography>
                    {hasPermission('decorations.upload_photos') && 
                     (user?.role === 'alpinist' ? selectedTask.assigned_to === user.id : true) && (
                      <Button
                        startIcon={<CloudUploadIcon />}
                        onClick={() => setOpenPhotoDialog(true)}
                        variant="outlined"
                        size="small"
                      >
                        Upload
                      </Button>
                    )}
                  </Box>
                  
                  {selectedTask.photos && selectedTask.photos.length > 0 ? (
                    <ImageList cols={2} rowHeight={180}>
                      {selectedTask.photos.map((photo) => (
                        <ImageListItem key={photo.id}>
                          <img
                            src={`${process.env.NODE_ENV === 'production' 
                              ? 'https://excellencemediaproduction.ro/api' 
                              : 'http://localhost:8000'}/${photo.file_path}`}
                            alt={photo.description || `Photo ${photo.id}`}
                            loading="lazy"
                            style={{ height: 180, objectFit: 'cover' }}
                          />
                          <ImageListItemBar
                            title={photo.photo_type}
                            subtitle={photo.description}
                            position="below"
                          />
                        </ImageListItem>
                      ))}
                    </ImageList>
                  ) : (
                    <Typography color="textSecondary">Nu există poze încărcate</Typography>
                  )}
                </Box>
              </Box>

              {/* Progress */}
              {selectedTask.estimated_duration && selectedTask.actual_duration && (
                <Box sx={{ mt: 3 }}>
                    <Typography variant="h6" gutterBottom>Progres</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Typography variant="body2">Timp estimat: {selectedTask.estimated_duration} min</Typography>
                      <LinearProgress 
                        variant="determinate" 
                        value={Math.min((selectedTask.actual_duration / selectedTask.estimated_duration) * 100, 100)}
                        sx={{ flexGrow: 1 }}
                      />
                      <Typography variant="body2">Timp real: {selectedTask.actual_duration} min</Typography>
                    </Box>
                </Box>
              )}
            </DialogContent>
            <DialogActions>
              {/* Update status buttons for alpinist */}
              {user?.role === 'alpinist' && selectedTask.assigned_to === user.id && (
                <>
                  {selectedTask.status === 'pending' && (
                    <Button 
                      onClick={() => handleUpdateTaskStatus(selectedTask.id, 'in_progress')}
                      color="primary"
                    >
                      Începe Lucrul
                    </Button>
                  )}
                  {selectedTask.status === 'in_progress' && (
                    <Button 
                      onClick={() => handleUpdateTaskStatus(selectedTask.id, 'completed', 'Finalizat cu succes')}
                      color="success"
                    >
                      Marchează Complet
                    </Button>
                  )}
                </>
              )}
              <Button onClick={() => setOpenViewDialog(false)}>Închide</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Photo Upload Dialog */}
      <Dialog open={openPhotoDialog} onClose={() => setOpenPhotoDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Upload Poză</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <FormControl fullWidth>
              <InputLabel>Tip Poză</InputLabel>
              <Select
                value={photoType}
                onChange={(e) => setPhotoType(e.target.value as any)}
              >
                <MenuItem value="before">Înainte</MenuItem>
                <MenuItem value="during">În timpul lucrării</MenuItem>
                <MenuItem value="after">După</MenuItem>
                <MenuItem value="monitoring">Monitorizare</MenuItem>
                <MenuItem value="issue">Problemă</MenuItem>
                <MenuItem value="completion">Finalizare</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Descriere"
              value={photoDescription}
              onChange={(e) => setPhotoDescription(e.target.value)}
              multiline
              rows={2}
            />

            <Button
              variant="outlined"
              component="label"
              startIcon={<CloudUploadIcon />}
              fullWidth
            >
              Selectează Poză
              <input
                type="file"
                hidden
                accept="image/*"
                onChange={(e) => setSelectedPhoto(e.target.files?.[0] || null)}
              />
            </Button>

            {selectedPhoto && (
              <Typography variant="body2" color="textSecondary">
                Fișier selectat: {selectedPhoto.name}
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenPhotoDialog(false)}>Anulează</Button>
          <Button 
            onClick={handlePhotoUpload} 
            variant="contained"
            disabled={!selectedPhoto || uploading}
          >
            {uploading ? <CircularProgress size={20} /> : 'Upload'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DecorationTasks;
