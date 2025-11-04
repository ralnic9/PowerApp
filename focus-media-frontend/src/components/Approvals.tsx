import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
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
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Divider,
  Tooltip,
  Avatar,
  Button,
  Badge,
  Tab,
  Tabs,
} from '@mui/material';
import {
  Check,
  Close,
  Schedule,
  Euro,
  CalendarToday,
  Person,
  Business,
  LocationOn,
  Percent,
  Assignment,
  CheckCircle,
  Cancel,
  Pending,
  Visibility,
} from '@mui/icons-material';
import { approvalsAPI, Approval, PendingApprovalsStats } from '../services/api';
import { usePermissions } from '../contexts/PermissionsContext';

const typeLabels = {
  long_reservation: 'Rezervare >5 zile',
  discount: 'Discount',
  location_edit: 'Modificare locație',
  client_transfer: 'Transfer client',
  price_approval: 'Aprobare Preț',
  price_approval_ceo: 'Aprobare Preț CEO'
};

const typeIcons = {
  long_reservation: <CalendarToday />,
  discount: <Percent />,
  location_edit: <LocationOn />,
  client_transfer: <Person />,
  price_approval: <Euro />,
  price_approval_ceo: <Business />
};

const typeColors = {
  long_reservation: '#2196f3',
  discount: '#ff9800',
  location_edit: '#4caf50',
  client_transfer: '#9c27b0',
  price_approval: '#e91e63',
  price_approval_ceo: '#ff5722'
};

const statusColors = {
  pending: '#ff9800',
  approved: '#4caf50',
  rejected: '#f44336',
  manager_approved: '#2196f3'
};

const statusIcons = {
  pending: <Pending />,
  approved: <CheckCircle />,
  rejected: <Cancel />,
  manager_approved: <Schedule />
};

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
      id={`approvals-tabpanel-${index}`}
      aria-labelledby={`approvals-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ py: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const Approvals: React.FC = () => {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'view'>('view');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [pendingStats, setPendingStats] = useState<PendingApprovalsStats | null>(null);
  const [tabValue, setTabValue] = useState(0);

  const { hasPermission, userRole } = usePermissions();
  const canManageApprovals = hasPermission('approvals.manage');

  const loadApprovals = async () => {
    try {
      setLoading(true);
      const approvalsData = await approvalsAPI.getAll();
      setApprovals(approvalsData);
      setError('');
    } catch (error: any) {
      console.error('Error loading approvals:', error);
      setError(error.response?.data?.error || 'Eroare la încărcarea aprobărilor');
    } finally {
      setLoading(false);
    }
  };

  const loadPendingStats = async () => {
    if (canManageApprovals) {
      try {
        const stats = await approvalsAPI.getPendingStats();
        setPendingStats(stats);
      } catch (error: any) {
        console.error('Error loading pending stats:', error);
      }
    }
  };

  useEffect(() => {
    loadApprovals();
    loadPendingStats();
  }, [canManageApprovals]);

  const handleOpenDialog = (approval: Approval, action: 'approve' | 'reject' | 'view') => {
    setSelectedApproval(approval);
    setActionType(action);
    setReason('');
    setDialogOpen(true);
    setError('');
    setSuccess('');
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedApproval(null);
    setError('');
    setSuccess('');
    setReason('');
  };

  const handleProcessApproval = async () => {
    if (!selectedApproval || actionType === 'view') return;

    try {
      if (actionType === 'approve') {
        await approvalsAPI.approve(selectedApproval.id, reason);
        setSuccess('Solicitarea a fost aprobată cu succes!');
      } else {
        await approvalsAPI.reject(selectedApproval.id, reason);
        setSuccess('Solicitarea a fost respinsă cu succes!');
      }

      await loadApprovals();
      await loadPendingStats();
      
      setTimeout(() => {
        handleCloseDialog();
      }, 1500);
    } catch (error: any) {
      console.error('Error processing approval:', error);
      setError(error.response?.data?.error || 'Eroare la procesarea solicitării');
    }
  };

  const renderApprovalDetails = (approval: Approval) => {
    const details = approval.details;
    
    switch (approval.type) {
      case 'long_reservation':
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant="body2">
              <strong>Durată:</strong> {details.duration_days} zile
            </Typography>
            <Typography variant="body2">
              <strong>Client:</strong> {details.client_name || 'N/A'}
            </Typography>
            <Typography variant="body2">
              <strong>Locație:</strong> {details.location_name || approval.entity_description || 'N/A'}
            </Typography>
            <Typography variant="body2">
              <strong>Sumă:</strong> {details.amount} €
            </Typography>
          </Box>
        );
      
      case 'discount':
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant="body2">
              <strong>Preț original:</strong> {details.original_price} €
            </Typography>
            <Typography variant="body2">
              <strong>Preț final:</strong> {details.final_price} €
            </Typography>
            <Typography variant="body2" color="warning.main">
              <strong>Discount:</strong> {details.discount_percent}%
            </Typography>
            <Typography variant="body2">
              <strong>Economie:</strong> {(details.original_price - details.final_price).toFixed(2)} €
            </Typography>
          </Box>
        );
        
      case 'price_approval':
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant="body2">
              <strong>Preț de vânzare:</strong> {details.selling_price} €
            </Typography>
            <Typography variant="body2">
              <strong>Preț de închiriere:</strong> {details.rental_price} €
            </Typography>
            <Typography variant="body2" color={details.price_difference < 0 ? "error.main" : "success.main"}>
              <strong>Diferența:</strong> {details.price_difference.toFixed(2)} €
            </Typography>
            <Typography variant="body2">
              <strong>Procentaj:</strong> {details.price_percentage}%
            </Typography>
            <Typography variant="body2" color="info.main">
              <strong>Nivel aprobare:</strong> {details.approval_level === 'manager' ? 'Manager' : 'CEO'}
            </Typography>
            {details.needs_manager_approval && (
              <Typography variant="body2" color="warning.main">
                <strong>⚠️ Necesită aprobare de la Manager</strong>
              </Typography>
            )}
            {details.needs_ceo_approval && (
              <Typography variant="body2" color="primary.main">
                <strong>📢 Notificare pentru CEO</strong>
              </Typography>
            )}
          </Box>
        );
        
      case 'price_approval_ceo':
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant="body2">
              <strong>Preț de vânzare:</strong> {details.selling_price} €
            </Typography>
            <Typography variant="body2">
              <strong>Preț de închiriere:</strong> {details.rental_price} €
            </Typography>
            <Typography variant="body2" color={details.price_difference < 0 ? "error.main" : "success.main"}>
              <strong>Diferența:</strong> {details.price_difference.toFixed(2)} €
            </Typography>
            <Typography variant="body2">
              <strong>Procentaj:</strong> {details.price_percentage}%
            </Typography>
            <Typography variant="body2" color="primary.main">
              <strong>📢 Solicitare pentru CEO</strong>
            </Typography>
            {details.manager_approved_by && (
              <Typography variant="body2" color="info.main">
                <strong>✅ Aprobat de Manager:</strong> ID {details.manager_approved_by}
              </Typography>
            )}
            {details.manager_approval_reason && (
              <Typography variant="body2">
                <strong>Motiv Manager:</strong> {details.manager_approval_reason}
              </Typography>
            )}
          </Box>
        );
        
      default:
        return (
          <Typography variant="body2">
            {JSON.stringify(details, null, 2)}
          </Typography>
        );
    }
  };

  const filteredApprovals = (status: string) => {
    return approvals.filter(approval => {
      if (status === 'all') return true;
      if (status === 'pending') {
        // Pentru pending, includem și manager_approved
        return approval.status === 'pending' || approval.status === 'manager_approved';
      }
      return approval.status === status;
    });
  };

  const pendingApprovals = filteredApprovals('pending');
  const approvedApprovals = filteredApprovals('approved');
  const rejectedApprovals = filteredApprovals('rejected');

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
          📋 Sistem de Aprobări
        </Typography>
        {canManageApprovals && pendingStats && (
          <Badge badgeContent={pendingStats.total_pending} color="error">
            <Card sx={{ minWidth: 120 }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Typography variant="h6" color="warning.main">
                  {pendingStats.total_pending}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Pendinte
                </Typography>
              </CardContent>
            </Card>
          </Badge>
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

      {/* Statistics Cards for Managers */}
      {canManageApprovals && pendingStats && pendingStats.by_type.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" gutterBottom>
            📊 Aprobări Pendinte pe Tipuri
          </Typography>
          <Box sx={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            gap: 2,
            '& > *': {
              flex: { xs: '1 1 100%', sm: '1 1 calc(50% - 8px)', md: '1 1 calc(25% - 12px)' },
              minWidth: '200px'
            }
          }}>
            {pendingStats.by_type.map((stat) => (
              <Card key={stat.type} sx={{ borderLeft: `4px solid ${typeColors[stat.type as keyof typeof typeColors]}` }}>
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ bgcolor: typeColors[stat.type as keyof typeof typeColors], width: 32, height: 32 }}>
                      {typeIcons[stat.type as keyof typeof typeIcons]}
                    </Avatar>
                    <Box>
                      <Typography variant="h5" fontWeight="bold">
                        {stat.count}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {typeLabels[stat.type as keyof typeof typeLabels]}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Box>
      )}

      <Divider sx={{ my: 3 }} />

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
          <Tab 
            label={
              <Badge badgeContent={pendingApprovals.length} color="warning">
                Pendinte
              </Badge>
            } 
          />
          <Tab 
            label={
              <Badge badgeContent={approvedApprovals.length} color="success">
                Aprobate
              </Badge>
            } 
          />
          <Tab 
            label={
              <Badge badgeContent={rejectedApprovals.length} color="error">
                Respinse
              </Badge>
            } 
          />
          <Tab label="Toate" />
        </Tabs>
      </Box>

      {/* Tab Panels */}
      <TabPanel value={tabValue} index={0}>
        <ApprovalTable 
          approvals={pendingApprovals} 
          onOpenDialog={handleOpenDialog} 
          canManage={canManageApprovals}
        />
      </TabPanel>
      <TabPanel value={tabValue} index={1}>
        <ApprovalTable 
          approvals={approvedApprovals} 
          onOpenDialog={handleOpenDialog} 
          canManage={canManageApprovals}
        />
      </TabPanel>
      <TabPanel value={tabValue} index={2}>
        <ApprovalTable 
          approvals={rejectedApprovals} 
          onOpenDialog={handleOpenDialog} 
          canManage={canManageApprovals}
        />
      </TabPanel>
      <TabPanel value={tabValue} index={3}>
        <ApprovalTable 
          approvals={approvals} 
          onOpenDialog={handleOpenDialog} 
          canManage={canManageApprovals}
        />
      </TabPanel>

      {/* Approval Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {selectedApproval && typeIcons[selectedApproval.type]}
            {actionType === 'approve' ? 'Aprobare Solicitare' : 
             actionType === 'reject' ? 'Respingere Solicitare' : 'Detalii Solicitare'}
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedApproval && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert severity="success">{success}</Alert>}

              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {typeLabels[selectedApproval.type]}
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Typography variant="body2">
                      <strong>Solicitat de:</strong> {selectedApproval.requestor_name}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Data solicitării:</strong> {new Date(selectedApproval.created_at).toLocaleString('ro-RO')}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Status:</strong> 
                      <Chip 
                        label={selectedApproval.status}
                        color={selectedApproval.status === 'pending' ? 'warning' : 
                               selectedApproval.status === 'approved' ? 'success' : 'error'}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    </Typography>
                    <Divider />
                    {renderApprovalDetails(selectedApproval)}
                  </Box>
                </CardContent>
              </Card>

              {(actionType === 'approve' || actionType === 'reject') && (
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label={actionType === 'approve' ? "Motiv aprobare (opțional)" : "Motiv respingere"}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required={actionType === 'reject'}
                  variant="outlined"
                />
              )}

              {selectedApproval.reason && (
                <Card variant="outlined" sx={{ bgcolor: 'grey.50' }}>
                  <CardContent>
                    <Typography variant="subtitle2" gutterBottom>
                      Motivul {selectedApproval.status === 'approved' ? 'aprobării' : 'respingerii'}:
                    </Typography>
                    <Typography variant="body2">
                      {selectedApproval.reason}
                    </Typography>
                    {selectedApproval.approver_name && (
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                        Procesat de: {selectedApproval.approver_name}
                      </Typography>
                    )}
                  </CardContent>
                </Card>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} startIcon={<Cancel />}>
            {actionType === 'view' ? 'Închide' : 'Anulează'}
          </Button>
          {(actionType === 'approve' || actionType === 'reject') && (selectedApproval?.status === 'pending' || selectedApproval?.status === 'manager_approved') && (
            <Button
              onClick={handleProcessApproval}
              variant="contained"
              startIcon={actionType === 'approve' ? <Check /> : <Close />}
              color={actionType === 'approve' ? 'success' : 'error'}
            >
              {actionType === 'approve' ? 'Aprobă' : 'Respinge'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

// Component for the approval table
interface ApprovalTableProps {
  approvals: Approval[];
  onOpenDialog: (approval: Approval, action: 'approve' | 'reject' | 'view') => void;
  canManage: boolean;
}

const ApprovalTable: React.FC<ApprovalTableProps> = ({ approvals, onOpenDialog, canManage }) => {
  if (approvals.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="h6" color="text.secondary">
          Nu există solicitări în această categorie
        </Typography>
      </Box>
    );
  }

  return (
    <Paper sx={{ width: '100%', overflow: 'hidden' }}>
      <TableContainer sx={{ maxHeight: 600 }}>
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>Tip</TableCell>
              <TableCell>Entitate</TableCell>
              <TableCell>Solicitat de</TableCell>
              <TableCell>Data</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="center">Acțiuni</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {approvals.map((approval) => (
              <TableRow key={approval.id} hover>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ bgcolor: typeColors[approval.type], width: 32, height: 32 }}>
                      {typeIcons[approval.type]}
                    </Avatar>
                    <Typography variant="body2">
                      {typeLabels[approval.type]}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {approval.entity_description || `${approval.entity_type} #${approval.entity_id}`}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {approval.requestor_name}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {new Date(approval.created_at).toLocaleDateString('ro-RO')}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    icon={statusIcons[approval.status]}
                    label={approval.status}
                    sx={{
                      backgroundColor: statusColors[approval.status],
                      color: 'white',
                      fontWeight: 'medium',
                    }}
                    size="small"
                  />
                </TableCell>
                <TableCell align="center">
                  <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                    <Tooltip title="Vezi detalii">
                      <IconButton
                        size="small"
                        onClick={() => onOpenDialog(approval, 'view')}
                        color="primary"
                      >
                        <Visibility fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {canManage && (approval.status === 'pending' || approval.status === 'manager_approved') && (
                      <>
                        <Tooltip title="Aprobă">
                          <IconButton
                            size="small"
                            onClick={() => onOpenDialog(approval, 'approve')}
                            color="success"
                          >
                            <Check fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Respinge">
                          <IconButton
                            size="small"
                            onClick={() => onOpenDialog(approval, 'reject')}
                            color="error"
                          >
                            <Close fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
};

export default Approvals;
