import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Paper,
  Chip,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  LinearProgress,
  Alert,
  IconButton,
  Tooltip,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  TrendingUp,
  Assessment,
  LocationOn,
  Euro,
  PieChart,
  BarChart,
  Timeline,
  Download,
  Refresh,
  DateRange,
  FilterList,
  Visibility,
  Speed,
  MonetizationOn,
  Business,
  Schedule,
  Warning,
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Cell,
  BarChart as RechartsBarChart,
  Bar,
  Legend,
} from 'recharts';
import { format, subDays, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { ro } from 'date-fns/locale';

interface LocationAnalyticsProps {
  locations: any[];
  reservations?: any[];
  downtimes?: any[];
  dateRange?: {
    start: Date;
    end: Date;
  };
}

interface AnalyticsData {
  overview: {
    totalLocations: number;
    availableLocations: number;
    rentedLocations: number;
    reservedLocations: number;
    averagePrice: number;
    totalRevenue: number;
    occupancyRate: number;
    performanceGrowth: number;
  };
  cityAnalytics: {
    city: string;
    count: number;
    averagePrice: number;
    occupancyRate: number;
    revenue: number;
  }[];
  priceAnalytics: {
    category: string;
    averagePrice: number;
    minPrice: number;
    maxPrice: number;
    count: number;
  }[];
  statusDistribution: {
    status: string;
    count: number;
    percentage: number;
    color: string;
  }[];
  revenueTimeline: {
    month: string;
    revenue: number;
    bookings: number;
    averagePrice: number;
  }[];
  topPerformers: {
    id: number;
    nume: string;
    city: string;
    revenue: number;
    bookingsCount: number;
    occupancyRate: number;
  }[];
  insights: {
    type: 'success' | 'warning' | 'info' | 'error';
    title: string;
    description: string;
    value?: string;
  }[];
}

const COLORS = {
  disponibil: '#4CAF50',
  inchiriat: '#FF9800',
  rezervat: '#2196F3',
  maintenance: '#9C27B0',
  inactive: '#757575',
};

const LocationAnalytics: React.FC<LocationAnalyticsProps> = ({
  locations,
  reservations = [],
  downtimes = [],
  dateRange,
}) => {
  const [activeTab, setActiveTab] = useState(0);
  const [timeFrame, setTimeFrame] = useState('last3months');
  const [loading, setLoading] = useState(false);

  const analyticsData = useMemo((): AnalyticsData => {
    // Calculate overview metrics
    const totalLocations = locations.length;
    const availableLocations = locations.filter(loc => loc.status === 'disponibil').length;
    const rentedLocations = locations.filter(loc => loc.status === 'inchiriat').length;
    const reservedLocations = locations.filter(loc => loc.status === 'rezervat').length;
    
    const priceValues = locations.map(loc => loc.pretRatecard || loc.pret || 0).filter(p => p > 0);
    const averagePrice = priceValues.length > 0 ? priceValues.reduce((a, b) => a + b, 0) / priceValues.length : 0;
    
    const totalRevenue = reservations.reduce((sum, res) => sum + (res.suma || 0), 0);
    const occupancyRate = totalLocations > 0 ? ((rentedLocations + reservedLocations) / totalLocations) * 100 : 0;

    // City analytics
    const cityStats = new Map<string, { count: number; prices: number[]; revenue: number; occupied: number }>();
    locations.forEach(loc => {
      const city = loc.oras || loc.city || 'Necunoscut';
      if (!cityStats.has(city)) {
        cityStats.set(city, { count: 0, prices: [], revenue: 0, occupied: 0 });
      }
      const stats = cityStats.get(city)!;
      stats.count++;
      if (loc.pretRatecard || loc.pret) {
        stats.prices.push(loc.pretRatecard || loc.pret);
      }
      if (loc.status === 'inchiriat' || loc.status === 'rezervat') {
        stats.occupied++;
      }
    });

    const cityAnalytics = Array.from(cityStats.entries()).map(([city, stats]) => ({
      city,
      count: stats.count,
      averagePrice: stats.prices.length > 0 ? stats.prices.reduce((a, b) => a + b, 0) / stats.prices.length : 0,
      occupancyRate: stats.count > 0 ? (stats.occupied / stats.count) * 100 : 0,
      revenue: stats.revenue,
    })).sort((a, b) => b.count - a.count);

    // Price analytics by category
    const categoryStats = new Map<string, number[]>();
    locations.forEach(loc => {
      const category = loc.tip || loc.grup || 'Altele';
      if (!categoryStats.has(category)) {
        categoryStats.set(category, []);
      }
      if (loc.pretRatecard || loc.pret) {
        categoryStats.get(category)!.push(loc.pretRatecard || loc.pret);
      }
    });

    const priceAnalytics = Array.from(categoryStats.entries()).map(([category, prices]) => ({
      category,
      averagePrice: prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0,
      minPrice: prices.length > 0 ? Math.min(...prices) : 0,
      maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
      count: prices.length,
    })).filter(item => item.count > 0);

    // Status distribution
    const statusStats = new Map<string, number>();
    locations.forEach(loc => {
      const status = loc.status || 'necunoscut';
      statusStats.set(status, (statusStats.get(status) || 0) + 1);
    });

    const statusDistribution = Array.from(statusStats.entries()).map(([status, count]) => ({
      status,
      count,
      percentage: (count / totalLocations) * 100,
      color: COLORS[status as keyof typeof COLORS] || '#757575',
    }));

    // Revenue timeline (mock data for demonstration)
    const revenueTimeline = Array.from({ length: 6 }, (_, i) => {
      const date = subMonths(new Date(), 5 - i);
      return {
        month: format(date, 'MMM yyyy', { locale: ro }),
        revenue: Math.random() * 50000 + 10000,
        bookings: Math.floor(Math.random() * 20) + 5,
        averagePrice: Math.random() * 1000 + 500,
      };
    });

    // Top performers
    const topPerformers = locations
      .map(loc => ({
        id: loc.id,
        nume: loc.nume,
        city: loc.oras || loc.city,
        revenue: Math.random() * 10000,
        bookingsCount: Math.floor(Math.random() * 10),
        occupancyRate: Math.random() * 100,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Generate insights
    const insights = [];
    
    if (occupancyRate > 80) {
      insights.push({
        type: 'success' as const,
        title: 'Ocupare Excelentă',
        description: 'Rata de ocupare este foarte bună, peste 80%',
        value: `${occupancyRate.toFixed(1)}%`,
      });
    } else if (occupancyRate < 50) {
      insights.push({
        type: 'warning' as const,
        title: 'Ocupare Scăzută',
        description: 'Rata de ocupare este sub 50%, considerați strategii de marketing',
        value: `${occupancyRate.toFixed(1)}%`,
      });
    }

    if (averagePrice > 1000) {
      insights.push({
        type: 'info' as const,
        title: 'Prețuri Premium',
        description: 'Prețul mediu este în segmentul premium',
        value: `${averagePrice.toFixed(0)} EUR`,
      });
    }

    const topCity = cityAnalytics[0];
    if (topCity) {
      insights.push({
        type: 'info' as const,
        title: 'Orașul Principal',
        description: `Cele mai multe locații sunt în ${topCity.city}`,
        value: `${topCity.count} locații`,
      });
    }

    return {
      overview: {
        totalLocations,
        availableLocations,
        rentedLocations,
        reservedLocations,
        averagePrice,
        totalRevenue,
        occupancyRate,
        performanceGrowth: Math.random() * 20 - 10, // Mock growth
      },
      cityAnalytics,
      priceAnalytics,
      statusDistribution,
      revenueTimeline,
      topPerformers,
      insights,
    };
  }, [locations, reservations, timeFrame]);

  const handleExportReport = () => {
    // Implementation for exporting analytics report
    console.log('Exporting analytics report...');
  };

  const TabPanel = ({ children, value, index }: { children: React.ReactNode; value: number; index: number }) => (
    <div role="tabpanel" hidden={value !== index}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" fontWeight="bold" gutterBottom>
            Analytics Locații
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            Analiză detaliată a performanței locațiilor publicitare
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Perioada</InputLabel>
            <Select
              value={timeFrame}
              onChange={(e) => setTimeFrame(e.target.value)}
              label="Perioada"
            >
              <MenuItem value="last30days">Ultimele 30 zile</MenuItem>
              <MenuItem value="last3months">Ultimele 3 luni</MenuItem>
              <MenuItem value="last6months">Ultimele 6 luni</MenuItem>
              <MenuItem value="lastyear">Ultimul an</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            startIcon={<Download />}
            onClick={handleExportReport}
          >
            Export Raport
          </Button>
          <IconButton onClick={() => setLoading(true)}>
            <Refresh />
          </IconButton>
        </Box>
      </Box>

      {/* Overview Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" fontWeight="bold">
                    {analyticsData.overview.totalLocations}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Total Locații
                  </Typography>
                </Box>
                <LocationOn sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)', color: 'white' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" fontWeight="bold">
                    {analyticsData.overview.occupancyRate.toFixed(1)}%
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Rata de Ocupare
                  </Typography>
                </Box>
                <Speed sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ background: 'linear-gradient(135deg, #FF9800 0%, #F57C00 100%)', color: 'white' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" fontWeight="bold">
                    {analyticsData.overview.averagePrice.toFixed(0)}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Preț Mediu (EUR)
                  </Typography>
                </Box>
                <Euro sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ background: 'linear-gradient(135deg, #2196F3 0%, #1976D2 100%)', color: 'white' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" fontWeight="bold">
                    {analyticsData.overview.totalRevenue.toFixed(0)}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Venituri Totale (EUR)
                  </Typography>
                </Box>
                <MonetizationOn sx={{ fontSize: 40, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Insights */}
      {analyticsData.insights.length > 0 && (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {analyticsData.insights.map((insight, index) => (
            <Grid size={{ xs: 12, md: 4 }} key={index}>
              <Alert 
                severity={insight.type}
                sx={{ height: '100%' }}
                action={
                  insight.value && (
                    <Chip 
                      label={insight.value} 
                      size="small" 
                      color={insight.type}
                      variant="outlined"
                    />
                  )
                }
              >
                <Typography variant="subtitle2" fontWeight="bold">
                  {insight.title}
                </Typography>
                <Typography variant="body2">
                  {insight.description}
                </Typography>
              </Alert>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
          <Tab label="Distribuție" icon={<PieChart />} />
          <Tab label="Performanța pe Orașe" icon={<BarChart />} />
          <Tab label="Evoluție Venituri" icon={<Timeline />} />
          <Tab label="Top Performeri" icon={<TrendingUp />} />
        </Tabs>
      </Box>

      {/* Tab Content */}
      <TabPanel value={activeTab} index={0}>
        <Grid container spacing={3}>
          {/* Status Distribution */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Distribuția Statusurilor
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <RechartsTooltip />
                    <Legend />
                    <RechartsPieChart data={analyticsData.statusDistribution}>
                      {analyticsData.statusDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </RechartsPieChart>
                  </RechartsPieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Price Analysis */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Analiză Prețuri pe Categorii
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsBarChart data={analyticsData.priceAnalytics}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="category" />
                    <YAxis />
                    <RechartsTooltip />
                    <Bar dataKey="averagePrice" fill="#8884d8" />
                  </RechartsBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      <TabPanel value={activeTab} index={1}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Performanța pe Orașe
            </Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Oraș</TableCell>
                    <TableCell align="right">Număr Locații</TableCell>
                    <TableCell align="right">Preț Mediu (EUR)</TableCell>
                    <TableCell align="right">Rata de Ocupare (%)</TableCell>
                    <TableCell align="right">Performanță</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {analyticsData.cityAnalytics.map((city) => (
                    <TableRow key={city.city}>
                      <TableCell>{city.city}</TableCell>
                      <TableCell align="right">{city.count}</TableCell>
                      <TableCell align="right">{city.averagePrice.toFixed(0)}</TableCell>
                      <TableCell align="right">{city.occupancyRate.toFixed(1)}</TableCell>
                      <TableCell align="right">
                        <LinearProgress 
                          variant="determinate" 
                          value={city.occupancyRate} 
                          sx={{ width: 100 }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      </TabPanel>

      <TabPanel value={activeTab} index={2}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Evoluția Veniturilor în Timp
            </Typography>
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={analyticsData.revenueTimeline}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" />
                <YAxis />
                <CartesianGrid strokeDasharray="3 3" />
                <RechartsTooltip />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#8884d8" 
                  fillOpacity={1}
                  fill="url(#colorRevenue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </TabPanel>

      <TabPanel value={activeTab} index={3}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Top 10 Locații Performante
            </Typography>
            <List>
              {analyticsData.topPerformers.map((performer, index) => (
                <React.Fragment key={performer.id}>
                  <ListItem>
                    <ListItemIcon>
                      <Chip 
                        label={index + 1} 
                        color={index < 3 ? 'primary' : 'default'}
                        size="small"
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="subtitle1">{performer.nume}</Typography>
                          <Typography variant="h6" color="primary">
                            {performer.revenue.toFixed(0)} EUR
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                          <Typography variant="caption">{performer.city}</Typography>
                          <Typography variant="caption">
                            {performer.bookingsCount} rezervări | {performer.occupancyRate.toFixed(1)}% ocupare
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                  {index < analyticsData.topPerformers.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </CardContent>
        </Card>
      </TabPanel>
    </Box>
  );
};

export default LocationAnalytics;
