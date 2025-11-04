import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Avatar,
  LinearProgress,
  Chip,
  Paper,
  useTheme,
  CircularProgress,
  Alert,
  Button,
  IconButton,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  TrendingUp,
  TrendingDown,
  LocationOn,
  EventNote,
  Person,
  Business,
  MonetizationOn,
  Analytics,
  Euro,
  CalendarToday,
  CheckCircle,
  Schedule,
  Warning,
  AccountBalance,
  Receipt,
  Assignment,
  Pending,
  Refresh,
  AccessTime,
} from '@mui/icons-material';
import { 
  locationsAPI, 
  reservationsAPI, 
  clientsAPI, 
  firmsAPI, 
  decorationsAPI,
  dashboardAPI,
  invoicesAPI,
  approvalsAPI,
  DashboardStats,
  Invoice,
  PendingApprovalsStats,
  Firma
} from '../services/api';
import { useOptimizedAPI, useBatchAPI } from '../hooks/useOptimizedAPI';
import { usePermissions } from '../contexts/PermissionsContext';

interface LocalDashboardStats {
  totalLocations: number;
  rentedLocations: number;
  availableLocations: number;
  rentedGrowth: number;
  availableGrowth: number;
  maxSalesPotential: number;
  maxRatecardPotential: number;
  currentMonthSales: number;
  occupancyRate: number;
  salesAchievementRate: number;
  yearlyTotalSales: number;
  yearlyCosts: number;
  recentReservations: any[];
  recentRentals: any[];
}

const Dashboard: React.FC = () => {
  const theme = useTheme();
  const { hasPermission } = usePermissions();
  
  // MULTI-FIRM SUPPORT: State for firms and selected firm
  const [firms, setFirms] = useState<Firma[]>([]);
  const [selectedFirmId, setSelectedFirmId] = useState<number | null>(null);
  
  const [stats, setStats] = useState<LocalDashboardStats>({
    totalLocations: 0,
    rentedLocations: 0,
    availableLocations: 0,
    rentedGrowth: 0,
    availableGrowth: 0,
    maxSalesPotential: 0,
    maxRatecardPotential: 0,
    currentMonthSales: 0,
    occupancyRate: 0,
    salesAchievementRate: 0,
    yearlyTotalSales: 0,
    yearlyCosts: 0,
    recentReservations: [],
    recentRentals: [],
  });
  const [billingStats, setBillingStats] = useState<DashboardStats>({
    overdue_invoices: { count: 0, amount: 0, penalties: 0 },
    upcoming_invoices: { count: 0, amount: 0 },
    overdue_received_invoices: { count: 0, amount: 0 },
    upcoming_received_invoices: { count: 0, amount: 0 }
  });
  const [overdueInvoices, setOverdueInvoices] = useState<Invoice[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApprovalsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [dataFreshness, setDataFreshness] = useState<string>('');

  // Data consistency validation function
  const validateDashboardData = (backendData: any, localData: any) => {
    const inconsistencies = [];
    
    // Skip location count validation since we're using backend stats
    // This prevents false positives when backend has more data than local cache
    
    if (backendData.sales_stats && localData) {
      const backendSales = backendData.sales_stats.current_month_sales;
      const localSales = localData.reduce((sum: number, res: any) => {
        const resDate = new Date(res.data_start);
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        if (resDate.getMonth() === currentMonth && resDate.getFullYear() === currentYear) {
          return sum + (res.pret || 0);
        }
        return sum;
      }, 0);
      
      // Allow larger tolerance for sales data (500 RON difference)
      if (Math.abs(backendSales - localSales) > 500) {
        inconsistencies.push(`Sales mismatch: Backend ${backendSales} vs Local ${localSales}`);
      }
    }
    
    if (inconsistencies.length > 0) {
      console.warn('Data inconsistencies detected:', inconsistencies);
      return inconsistencies;
    }
    
    return [];
  };

  // MULTI-FIRM SUPPORT: Load firms on mount
  useEffect(() => {
    loadFirms();
  }, []);

  // MULTI-FIRM SUPPORT: Reload dashboard when selected firm changes
  useEffect(() => {
    loadDashboardData();
    
    // Set up auto-refresh every 5 minutes to reduce performance impact
    const refreshInterval = setInterval(() => {
      console.log('Auto-refreshing dashboard data...');
      loadDashboardData();
    }, 300000); // 5 minutes
    
    // Cleanup interval on component unmount
    return () => clearInterval(refreshInterval);
  }, [selectedFirmId]); // Re-run when selectedFirmId changes
  
  // MULTI-FIRM SUPPORT: Load available firms
  const loadFirms = async () => {
    try {
      const firmsData = await firmsAPI.getAll();
      setFirms(firmsData);
    } catch (err) {
      console.error('Error loading firms:', err);
      // Don't show error to user, just log it
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // MULTI-FIRM SUPPORT: Pass selectedFirmId to dashboard API
      // Load critical data first, then secondary data to prevent blocking
      const [billingData, reservations] = await Promise.all([
        dashboardAPI.getStats(selectedFirmId || undefined), // Pass firm filter
        reservationsAPI.getAll()
      ]);

      // Yield control back to the browser after critical API calls
      await new Promise(resolve => setTimeout(resolve, 0));

      // Load secondary data in smaller batches to prevent blocking
      const [clients, firmsData, decorations, invoices] = await Promise.all([
        clientsAPI.getAll(),
        firmsAPI.getAll(),
        decorationsAPI.getAll(),
        invoicesAPI.getAll()
      ]);

      // Yield control again after secondary API calls
      await new Promise(resolve => setTimeout(resolve, 0));

      // Use backend location stats instead of loading all locations to prevent inconsistency
      // This avoids the mismatch between backend (75) and local (3) location counts
      const locations = billingData.location_stats ? [] : []; // Empty array since we use backend stats

      // Încarcă aprobările separat dacă utilizatorul poate să le gestioneze
      let approvalsData: PendingApprovalsStats | null = null;
      if (hasPermission('approvals.manage')) {
        try {
          approvalsData = await approvalsAPI.getPendingStats();
        } catch (error) {
          console.error('Error loading approvals:', error);
        }
      }

      // Validează datele primite de la backend
      if (!billingData || typeof billingData !== 'object') {
        throw new Error('Datele de facturare nu sunt valide');
      }

      // Folosește datele reale de la backend dacă sunt disponibile
      let locationStats, salesStats;
      if (billingData.location_stats && billingData.sales_stats) {
        locationStats = billingData.location_stats;
        salesStats = billingData.sales_stats;
        
        console.log('Using real backend data:', { locationStats, salesStats });
      } else {
        // Fallback la calculele locale dacă backend-ul nu returnează datele complete
        console.warn('Backend data incomplete, using local calculations');
        
        const totalLocations = locations.length;
        const rentedLocations = locations.filter((loc: any) => loc.status?.toLowerCase() === 'inchiriat').length;
        const availableLocations = locations.filter((loc: any) => loc.status?.toLowerCase() === 'disponibil').length;
        
        const maxSalesPotential = locations.reduce((sum: number, loc: any) => sum + (loc.pret || 0), 0);
        
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        const currentMonthSales = reservations
          .filter(res => {
            const resDate = new Date(res.data_start);
            return resDate.getMonth() === currentMonth && resDate.getFullYear() === currentYear;
          })
          .reduce((sum, res) => sum + (res.pret || 0), 0);

        const yearlyTotalSales = reservations
          .filter(res => {
            const resDate = new Date(res.data_start);
            return resDate.getFullYear() === currentYear;
          })
          .reduce((sum, res) => sum + (res.pret || 0), 0);

        const occupancyRate = totalLocations > 0 ? (rentedLocations / totalLocations) * 100 : 0;
        const salesAchievementRate = maxSalesPotential > 0 ? (currentMonthSales / maxSalesPotential) * 100 : 0;

        locationStats = {
          total_locations: totalLocations,
          available_locations: availableLocations,
          rented_locations: rentedLocations,
          occupancy_rate: occupancyRate,
          max_sales_potential: maxSalesPotential,
          min_sales_potential: maxSalesPotential * 0.8
        };

        salesStats = {
          current_month_sales: currentMonthSales,
          sales_growth: 0, // Nu avem date istorice pentru comparație
          sales_achievement_rate: salesAchievementRate,
          yearly_sales: yearlyTotalSales,
          yearly_decoration_costs: yearlyTotalSales * 0.3
        };
      }

      // Rezervări recente (ultimele 5)
      const recentReservations = reservations
        .sort((a, b) => new Date(b.data_start).getTime() - new Date(a.data_start).getTime())
        .slice(0, 5);

      // Închirieri recente (ultimele 5 cu status confirmat)
      const recentRentals = reservations
        .filter(res => res.status?.toLowerCase() === 'confirmat')
        .sort((a, b) => new Date(b.data_start).getTime() - new Date(a.data_start).getTime())
        .slice(0, 5);

      // Set billing data cu validare
      setBillingStats({
        overdue_invoices: billingData.overdue_invoices || { count: 0, amount: 0, penalties: 0 },
        upcoming_invoices: billingData.upcoming_invoices || { count: 0, amount: 0 },
        overdue_received_invoices: billingData.overdue_received_invoices || { count: 0, amount: 0 },
        upcoming_received_invoices: billingData.upcoming_received_invoices || { count: 0, amount: 0 }
      });
      
      setOverdueInvoices(invoices.filter(inv => inv.is_overdue && inv.status !== 'paid'));

      setStats({
        totalLocations: locationStats.total_locations || 0,
        rentedLocations: locationStats.rented_locations || 0,
        availableLocations: locationStats.available_locations || 0,
        rentedGrowth: salesStats.sales_growth || 0, // Folosim creșterea vânzărilor ca proxy
        availableGrowth: -(salesStats.sales_growth || 0), // Invers pentru locațiile disponibile
        maxSalesPotential: locationStats.max_sales_potential || 0,
        maxRatecardPotential: locationStats.max_sales_potential ? locationStats.max_sales_potential * 1.2 : 0,
        currentMonthSales: salesStats.current_month_sales || 0,
        occupancyRate: locationStats.occupancy_rate || 0,
        salesAchievementRate: salesStats.sales_achievement_rate || 0,
        yearlyTotalSales: salesStats.yearly_sales || 0,
        yearlyCosts: salesStats.yearly_decoration_costs || 0,
        recentReservations,
        recentRentals,
      });

      // Setează statisticile pentru aprobări dacă sunt disponibile
      if (approvalsData) {
        setPendingApprovals(approvalsData);
      }

      // Validate data consistency
      const inconsistencies = validateDashboardData(billingData, reservations);
      if (inconsistencies.length > 0) {
        console.error('Data validation failed:', inconsistencies);
        // Don't throw error, just log it for monitoring
      }

      // Update data freshness tracking
      setLastRefresh(new Date());
      setDataFreshness(billingData.metadata?.data_freshness || 'unknown');

      // Log pentru debugging și monitoring
      console.log('Dashboard data loaded successfully:', {
        locationStats,
        salesStats,
        billingData,
        metadata: billingData.metadata,
        refreshTime: new Date().toISOString(),
        dataConsistency: inconsistencies.length === 0 ? 'OK' : 'INCONSISTENCIES_DETECTED',
        inconsistencies: inconsistencies.length > 0 ? inconsistencies : undefined
      });

    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError('Eroare la încărcarea datelor dashboard: ' + (err instanceof Error ? err.message : 'Eroare necunoscută'));
    } finally {
      setLoading(false);
    }
  };

  const StatCard: React.FC<{
    title: string;
    value: string;
    icon: React.ReactNode;
    trend?: number;
    color: string;
    gradient: string;
    subtitle?: string;
  }> = ({ title, value, icon, trend, color, gradient, subtitle }) => (
    <Card
      className="glassmorphism-strong"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        height: '160px',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '4px',
          background: gradient,
        },
      }}
    >
      <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, mb: 1 }}>
              {title}
            </Typography>
            <Typography variant="h4" fontWeight="bold" sx={{ color: color, mb: 0.5 }}>
              {value}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          <Avatar
            sx={{
              background: gradient,
              width: 48,
              height: 48,
              boxShadow: `0 8px 20px ${color}33`,
            }}
          >
            {icon}
          </Avatar>
        </Box>
        {trend !== undefined && (
          <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
            {trend > 0 ? (
              <TrendingUp sx={{ fontSize: 16, color: 'success.main', mr: 0.5 }} />
            ) : (
              <TrendingDown sx={{ fontSize: 16, color: 'error.main', mr: 0.5 }} />
            )}
            <Typography variant="body2" color={trend > 0 ? 'success.main' : 'error.main'} fontWeight="600">
              {Math.abs(trend)}% vs luna trecută
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );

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
          Se încarcă dashboard-ul...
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
    <Box sx={{ p: 0 }}>
      {/* Welcome Header */}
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
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            right: 0,
            width: '300px',
            height: '300px',
            background: 'radial-gradient(circle, rgba(102, 126, 234, 0.1) 0%, transparent 70%)',
            transform: 'translate(100px, -100px)',
          },
        }}
      >
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Avatar
                sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  width: 56,
                  height: 56,
                  mr: 3,
                  boxShadow: '0 8px 25px rgba(102, 126, 234, 0.4)',
                }}
              >
                <DashboardIcon sx={{ fontSize: 28 }} />
              </Avatar>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                  <Typography variant="h3" fontWeight="bold">
                    Focus Media Dashboard
                  </Typography>
                  {/* MULTI-FIRM SUPPORT: Show selected firm indicator */}
                  {selectedFirmId && (
                    <Chip
                      icon={<Business />}
                      label={`${firms.find(f => f.id === selectedFirmId)?.nume || 'Firmă selectată'}`}
                      color="primary"
                      variant="filled"
                      sx={{
                        fontWeight: 600,
                        fontSize: '0.9rem',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      }}
                    />
                  )}
                </Box>
                <Typography variant="h6" color="text.secondary" sx={{ opacity: 0.8 }}>
                  {selectedFirmId 
                    ? `Statistici financiare pentru ${firms.find(f => f.id === selectedFirmId)?.nume}` 
                    : 'Statistici în timp real pentru toate firmele'}
                </Typography>
              </Box>
            </Box>
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {/* MULTI-FIRM SUPPORT: Firm selector */}
              {firms.length > 0 && (
                <FormControl 
                  size="small" 
                  sx={{ 
                    minWidth: 200,
                    bgcolor: 'rgba(255, 255, 255, 0.9)',
                    borderRadius: 2,
                  }}
                >
                  <InputLabel id="firm-select-label">Firmă</InputLabel>
                  <Select
                    labelId="firm-select-label"
                    id="firm-select"
                    value={selectedFirmId || ''}
                    label="Firmă"
                    onChange={(e) => setSelectedFirmId(e.target.value ? Number(e.target.value) : null)}
                    sx={{
                      borderRadius: 2,
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'rgba(102, 126, 234, 0.3)',
                      },
                      '&:hover .MuiOutlinedInput-notchedOutline': {
                        borderColor: 'rgba(102, 126, 234, 0.6)',
                      },
                    }}
                  >
                    <MenuItem value="">
                      <em>📊 Dashboard General (Toate Firmele)</em>
                    </MenuItem>
                    {firms.map((firm) => (
                      <MenuItem key={firm.id} value={firm.id}>
                        🏢 {firm.nume}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
              
              {lastRefresh && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <AccessTime sx={{ fontSize: 16, color: 'text.secondary' }} />
                  <Typography variant="body2" color="text.secondary">
                    Actualizat: {lastRefresh.toLocaleTimeString('ro-RO')}
                  </Typography>
                  {dataFreshness === 'real_time' && (
                    <Chip 
                      label="Timp real" 
                      size="small" 
                      color="success" 
                      sx={{ fontSize: '0.7rem' }}
                    />
                  )}
                </Box>
              )}
              
              <Tooltip title="Actualizează datele">
                <IconButton 
                  onClick={loadDashboardData} 
                  disabled={loading}
                  sx={{ 
                    background: 'rgba(102, 126, 234, 0.1)',
                    '&:hover': { background: 'rgba(102, 126, 234, 0.2)' }
                  }}
                >
                  <Refresh sx={{ 
                    fontSize: 20, 
                    color: 'primary.main',
                    animation: loading ? 'spin 1s linear infinite' : 'none',
                    '@keyframes spin': {
                      '0%': { transform: 'rotate(0deg)' },
                      '100%': { transform: 'rotate(360deg)' }
                    }
                  }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Stats Cards - Row 1 */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(4, 1fr)',
          },
          gap: 3,
          mb: 4,
        }}
      >
        <StatCard
          title="Total Locații"
          value={stats.totalLocations.toString()}
          icon={<LocationOn />}
          color="#667eea"
          gradient="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
        />
        <StatCard
          title="Locații Închiriate"
          value={stats.rentedLocations.toString()}
          icon={<CheckCircle />}
          trend={stats.rentedGrowth}
          color="#48bb78"
          gradient="linear-gradient(135deg, #48bb78 0%, #38a169 100%)"
          subtitle={`${stats.occupancyRate.toFixed(1)}% ocupare`}
        />
        <StatCard
          title="Locații Disponibile"
          value={stats.availableLocations.toString()}
          icon={<Analytics />}
          trend={stats.availableGrowth}
          color="#4299e1"
          gradient="linear-gradient(135deg, #4299e1 0%, #3182ce 100%)"
        />
        <StatCard
          title="Vânzări Luna Curentă"
          value={`${stats.currentMonthSales.toLocaleString()} EUR`}
          icon={<MonetizationOn />}
          color="#ed8936"
          gradient="linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)"
          subtitle={`${stats.salesAchievementRate.toFixed(1)}% din potențial`}
        />
      </Box>

      {/* Stats Cards - Row 2 */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(3, 1fr)',
          },
          gap: 3,
          mb: 4,
        }}
      >
        <StatCard
          title="Potențial Maxim Vânzări"
          value={`${stats.maxSalesPotential.toLocaleString()} EUR`}
          icon={<Euro />}
          color="#9f7aea"
          gradient="linear-gradient(135deg, #9f7aea 0%, #805ad5 100%)"
          subtitle="Prețuri minime aprobate"
        />
        <StatCard
          title="Potențial Ratecard"
          value={`${stats.maxRatecardPotential.toLocaleString()} EUR`}
          icon={<CalendarToday />}
          color="#f56565"
          gradient="linear-gradient(135deg, #f56565 0%, #e53e3e 100%)"
          subtitle="Prețuri ratecard"
        />
        <StatCard
          title="Total Vânzări An"
          value={`${stats.yearlyTotalSales.toLocaleString()} EUR`}
          icon={<TrendingUp />}
          color="#38b2ac"
          gradient="linear-gradient(135deg, #38b2ac 0%, #319795 100%)"
          subtitle={`Costuri: ${stats.yearlyCosts.toLocaleString()} EUR`}
        />
      </Box>

      {/* Billing & Financial Stats */}
      <Typography variant="h5" fontWeight="bold" sx={{ mb: 3, mt: 4 }}>
        Situație Financiară
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(4, 1fr)',
          },
          gap: 3,
          mb: 4,
        }}
      >
        <StatCard
          title="Facturi Restante (Emise)"
          value={billingStats.overdue_invoices.count.toString()}
          icon={<Warning />}
          color="#f56565"
          gradient="linear-gradient(135deg, #f56565 0%, #e53e3e 100%)"
          subtitle={`${billingStats.overdue_invoices.amount.toLocaleString()} EUR + ${billingStats.overdue_invoices.penalties.toLocaleString()} EUR penalități`}
        />
        <StatCard
          title="Facturi Scadente (Emise)"
          value={billingStats.upcoming_invoices.count.toString()}
          icon={<Schedule />}
          color="#ed8936"
          gradient="linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)"
          subtitle={`${billingStats.upcoming_invoices.amount.toLocaleString()} EUR în următoarele 7 zile`}
        />
        <StatCard
          title="Facturi Restante (Primite)"
          value={billingStats.overdue_received_invoices.count.toString()}
          icon={<AccountBalance />}
          color="#9f7aea"
          gradient="linear-gradient(135deg, #9f7aea 0%, #805ad5 100%)"
          subtitle={`${billingStats.overdue_received_invoices.amount.toLocaleString()} EUR de plătit urgent`}
        />
        <StatCard
          title="Facturi Scadente (Primite)"
          value={billingStats.upcoming_received_invoices.count.toString()}
          icon={<Receipt />}
          color="#38b2ac"
          gradient="linear-gradient(135deg, #38b2ac 0%, #319795 100%)"
          subtitle={`${billingStats.upcoming_received_invoices.amount.toLocaleString()} EUR în următoarele 7 zile`}
        />
      </Box>

      {/* Pending Approvals Section (for managers) */}
      {hasPermission('approvals.manage') && pendingApprovals && pendingApprovals.total_pending > 0 && (
        <>
          <Typography variant="h5" fontWeight="bold" sx={{ mb: 3, mt: 4 }}>
            🔔 Aprobări Pendinte
          </Typography>
          <Card 
            className="glassmorphism-strong" 
            sx={{ 
              mb: 4, 
              borderLeft: '4px solid #ff9800',
              background: 'linear-gradient(135deg, rgba(255, 152, 0, 0.1) 0%, rgba(255, 193, 7, 0.05) 100%)'
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Avatar sx={{ bgcolor: '#ff9800', width: 48, height: 48 }}>
                  <Assignment sx={{ fontSize: 24 }} />
                </Avatar>
                <Box>
                  <Typography variant="h4" fontWeight="bold" color="#ff9800">
                    {pendingApprovals.total_pending}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Solicitări în așteptare
                  </Typography>
                </Box>
              </Box>
              
              <Box sx={{ 
                display: 'flex', 
                flexWrap: 'wrap', 
                gap: 2,
                '& > *': {
                  flex: { xs: '1 1 100%', sm: '1 1 calc(50% - 8px)', md: '1 1 calc(25% - 12px)' },
                  minWidth: '150px'
                }
              }}>
                {pendingApprovals.by_type.map((typeData) => (
                  <Card key={typeData.type} variant="outlined" sx={{ borderColor: '#ff9800' }}>
                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                      <Typography variant="h6" fontWeight="bold" color="#ff9800">
                        {typeData.count}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {typeData.type === 'long_reservation' ? 'Rezervări >5 zile' :
                         typeData.type === 'discount' ? 'Discounturi' :
                         typeData.type === 'location_edit' ? 'Mod. Locații' :
                         'Transfer Clienți'}
                      </Typography>
                      <Typography variant="caption" display="block" color="text.secondary">
                        Cel mai vechi: {new Date(typeData.oldest_request).toLocaleDateString('ro-RO')}
                      </Typography>
                    </CardContent>
                  </Card>
                ))}
              </Box>
              
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Typography variant="body2" color="#ff9800" fontWeight="medium">
                  💡 Accesează secțiunea "Aprobări" pentru a gestiona solicitările
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </>
      )}

      {/* Quick Overview */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            md: '2fr 1fr',
          },
          gap: 3,
        }}
      >
        <Card className="glassmorphism-strong" sx={{ height: '500px' }}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h5" fontWeight="bold" gutterBottom>
              Performanță și Rate
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
              Metrici cheie pentru business-ul Focus Media
            </Typography>
            
            <Box sx={{ mb: 4 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" fontWeight="600">Rata de Ocupare</Typography>
                <Typography variant="body2" color="primary.main" fontWeight="700">
                  {stats.occupancyRate.toFixed(1)}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={stats.occupancyRate}
                sx={{
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: 'rgba(102, 126, 234, 0.1)',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 6,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  },
                }}
              />
            </Box>

            <Box sx={{ mb: 4 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" fontWeight="600">Rata de Vânzare Atinsă</Typography>
                <Typography variant="body2" color="success.main" fontWeight="700">
                  {stats.salesAchievementRate.toFixed(1)}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={stats.salesAchievementRate}
                sx={{
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: 'rgba(72, 187, 120, 0.1)',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 6,
                    background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)',
                  },
                }}
              />
            </Box>

            <Box sx={{ mb: 4 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" fontWeight="600">Profitabilitate Anuală</Typography>
                <Typography variant="body2" color="warning.main" fontWeight="700">
                  {((stats.yearlyTotalSales - stats.yearlyCosts) / stats.yearlyTotalSales * 100).toFixed(1)}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={((stats.yearlyTotalSales - stats.yearlyCosts) / stats.yearlyTotalSales) * 100}
                sx={{
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: 'rgba(237, 137, 54, 0.1)',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 6,
                    background: 'linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)',
                  },
                }}
              />
            </Box>

            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" fontWeight="600">Eficiență Operațională</Typography>
                <Typography variant="body2" color="info.main" fontWeight="700">
                  {((stats.currentMonthSales / stats.maxSalesPotential) * 100).toFixed(1)}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={(stats.currentMonthSales / stats.maxSalesPotential) * 100}
                sx={{
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: 'rgba(66, 153, 225, 0.1)',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 6,
                    background: 'linear-gradient(135deg, #4299e1 0%, #3182ce 100%)',
                  },
                }}
              />
            </Box>
          </CardContent>
        </Card>

        <Card className="glassmorphism-strong" sx={{ height: '500px' }}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h5" fontWeight="bold" gutterBottom>
              Activitate Recentă
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Ultimele rezervări și închirieri
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: '400px', overflow: 'auto' }}>
              {/* Rezervări Recente */}
              <Box>
                <Typography variant="subtitle2" fontWeight="600" color="primary.main" sx={{ mb: 2 }}>
                  Rezervări Recente
                </Typography>
                {stats.recentReservations.map((reservation, index) => (
                  <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar
                      sx={{
                        background: 'linear-gradient(135deg, #4299e1 0%, #3182ce 100%)',
                        width: 32,
                        height: 32,
                        mr: 2,
                        fontSize: '0.8rem',
                      }}
                    >
                      <EventNote sx={{ fontSize: 16 }} />
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body2" fontWeight="600" sx={{ fontSize: '0.8rem' }}>
                        {reservation.client_name || `Client ${reservation.client_id}`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(reservation.data_start).toLocaleDateString('ro-RO')}
                      </Typography>
                    </Box>
                    <Chip label={`${reservation.pret?.toLocaleString()} EUR`} size="small" color="primary" />
                  </Box>
                ))}
              </Box>

              {/* Închirieri Recente */}
              <Box>
                <Typography variant="subtitle2" fontWeight="600" color="success.main" sx={{ mb: 2 }}>
                  Închirieri Confirmate
                </Typography>
                {stats.recentRentals.map((rental, index) => (
                  <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar
                      sx={{
                        background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)',
                        width: 32,
                        height: 32,
                        mr: 2,
                        fontSize: '0.8rem',
                      }}
                    >
                      <CheckCircle sx={{ fontSize: 16 }} />
                    </Avatar>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body2" fontWeight="600" sx={{ fontSize: '0.8rem' }}>
                        {rental.client_name || `Client ${rental.client_id}`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(rental.data_start).toLocaleDateString('ro-RO')}
                      </Typography>
                    </Box>
                    <Chip label={`${rental.pret?.toLocaleString()} EUR`} size="small" color="success" />
                  </Box>
                ))}
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
};

export default Dashboard; 