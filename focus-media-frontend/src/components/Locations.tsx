import React, { useState, useEffect, useMemo, useCallback, memo, useRef } from 'react';
import axios from 'axios';
import {
  Box,
  Paper,
  Typography,
  Button,
  Alert,
  CircularProgress,
  Fab,
} from '@mui/material';
import {
  LocationOn,
  Add,
  Slideshow,
  GetApp,
  Assessment,
} from '@mui/icons-material';

// Import optimized components
import LocationFilters from './optimized/LocationFilters';
import LocationsGrid from './optimized/LocationsGrid';
import LocationDetailsDialog from './dialogs/LocationDetailsDialog';
import RentalDialog from './dialogs/RentalDialog';
import AddLocationDialog from './dialogs/AddLocationDialog';

// Import new functionality components
import ExportDialog, { ExportConfig } from './dialogs/ExportDialog';
import PresentationDialog from './dialogs/PresentationDialog';
import ReservationDialog from './dialogs/ReservationDialog';
import LocationDowntimeDialog from './dialogs/LocationDowntimeDialog';
import BulkOperationsDialog from './dialogs/BulkOperationsDialog';
import AdvancedFiltersDialog, { AdvancedFilterConfig } from './dialogs/AdvancedFiltersDialog';
import LocationHistoryDialog from './dialogs/LocationHistoryDialog';
import LocationGroupsDialog from './dialogs/LocationGroupsDialog';
import LocationMapView from './LocationMapView';
import LocationAnalytics from './LocationAnalytics';

// Import hooks and services
import { useOptimizedLocations } from '../hooks/useOptimizedAPI';
import { usePermissions } from '../contexts/PermissionsContext';
import { Location, LocationWithDetails, locationsAPI, LocationDowntime, locationDowntimeAPI, clientsAPI, firmsAPI, reservationsAPI, rentalsAPI } from '../services/api';
import { exportToCSV, exportToExcel, exportToJSON, exportToPDF } from '../utils/exportUtils';
import { yieldToMain, OptimizedArrayOperations } from '../utils/performanceUtils';

// Types imported from api.ts

interface Client {
  id: number;
  nume: string;
  nume_client?: string;
  nume_firma?: string;
  email?: string;
  telefon?: string;
  adresa?: string;
  cui?: string;
  tip_client?: 'agentie_media' | 'client_direct';
  contract_id?: number;
  observatii?: string;
  firma_id?: number;
}

interface BillingCompany {
  id: number;
  nume: string;
  cui?: string;
  adresa?: string;
}

interface RentalFormData {
  clientId: string;
  billingCompanyId: string;
  dataStart: string;
  dataEnd: string;
  chiriaLunara: number;
  pretDecorare: number;
  includeProduction: boolean;
  pretProductie: number;
  includeTLP: boolean;
  procentTLP: number;
  observatii: string;
}

interface AddLocationFormData {
  nume: string;
  oras: string;
  judet: string;
  adresa: string;
  gps: string;
  cod: string;
  dimensiune: string;
  linkFoto: string;
  iluminare: boolean;
  pretRatecard: number;
  pretVanzare: number;
  pretFlotant: number;
  suprafata: number;
  capacitate: number;
  fata: 'A' | 'B';
  esteMobila: boolean;
  grup: string;
  material: string;
  tipSuport: string;
  costuri: boolean;
  costuriAsociate: number;
  observatii: string;
  status: string;
  pret: number;
}


const Locations: React.FC = memo(() => {
  const { hasPermission } = usePermissions();

  // Filters state - declare before using in hooks
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('toate');
  const [categoryFilter, setCategoryFilter] = useState<string>('toate');

  // API Data - use single hook with pagination and filters
  const { 
    data: locationsData, 
    loading, 
    error: apiError, 
    refresh,
    invalidateCache,
    pagination,
    paginationMetadata,
    statisticsMetadata
  } = useOptimizedLocations(
    true,  // Enable pagination
    1,     // Initial page 
    25,    // Items per page
    false, // Don't force load all
    {
      search: searchTerm,
      status: statusFilter !== 'toate' ? statusFilter : undefined,
      category: categoryFilter !== 'toate' ? categoryFilter : undefined
    }
  );

  // State
  const [locations, setLocations] = useState<LocationWithDetails[]>([]);
  const [error, setError] = useState('');
  const [clients, setClients] = useState<Client[]>([]);
  const [billingCompanies, setBillingCompanies] = useState<BillingCompany[]>([]);

  // Additional filters state
  const [dateFrom, setDateFrom] = useState<Date | null>(null);
  const [dateTo, setDateTo] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Selection state
  const [selectedLocations, setSelectedLocations] = useState<number[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<LocationWithDetails | null>(null);

  // Dialog states
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [rentalDialogOpen, setRentalDialogOpen] = useState(false);
  const [addLocationDialogOpen, setAddLocationDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationWithDetails | null>(null);
  const [presentationMode, setPresentationMode] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  
  // New dialog states
  const [reservationDialogOpen, setReservationDialogOpen] = useState(false);
  const [bulkOperationsDialogOpen, setBulkOperationsDialogOpen] = useState(false);
  const [advancedFiltersDialogOpen, setAdvancedFiltersDialogOpen] = useState(false);
  const [locationHistoryDialogOpen, setLocationHistoryDialogOpen] = useState(false);
  const [locationDowntimeDialogOpen, setLocationDowntimeDialogOpen] = useState(false);
  const [locationGroupsDialogOpen, setLocationGroupsDialogOpen] = useState(false);
  
  // View mode states
  const [currentView, setCurrentView] = useState<'grid' | 'map' | 'analytics'>('grid');
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilterConfig | undefined>(undefined);

  // Loading states
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  
  // Ref to track previous data and prevent unnecessary processing
  const previousDataRef = useRef<string>('');

  // Invalidate cache and reset pagination when filters change
  useEffect(() => {
    // Only invalidate cache if filters actually changed (not on initial load)
    const hasActiveFilters = searchTerm || statusFilter !== 'toate' || categoryFilter !== 'toate';
    if (hasActiveFilters) {
      console.log('🔄 Filters changed, invalidating cache...', { searchTerm, statusFilter, categoryFilter });
      invalidateCache();
      // Reset to first page when filters change
      if (pagination && pagination.page !== 1) {
        pagination.setPage(1);
      }
    }
  }, [searchTerm, statusFilter, categoryFilter, invalidateCache, pagination]);

  // Process locations data from API - optimized with async processing
  useEffect(() => {
    if (locationsData && Array.isArray(locationsData)) {
      // Create a lightweight hash to check if data has actually changed
      const dataHash = locationsData.length + '-' + locationsData.map(l => l.id).join(',');
      
      if (dataHash === previousDataRef.current) {
        console.log('🔄 Skipping processing - data unchanged');
        return;
      }
      
      console.log('🔄 Processing locations - count:', locationsData.length);
      previousDataRef.current = dataHash;
      
      // Use optimized processing to prevent blocking the main thread
      const processLocationsAsync = async () => {
        // For small datasets (< 20 items), use synchronous processing for better performance
        if (locationsData.length < 20) {
          const processedLocations = locationsData.map((location: any) => {
            const processed = { ...location };
            if (!processed.status) processed.status = 'disponibil';
            if (!processed.oras && processed.city) processed.oras = processed.city;
            if (!processed.suprafata) processed.suprafata = processed.capacitate;
            if (!processed.material) processed.material = 'Blockout';
            return processed;
          });
          
          setLocations(processedLocations);
          return;
        }
        
        // For larger datasets, use chunked processing
        const processedLocations = await OptimizedArrayOperations.map(
          locationsData,
          (location: any) => {
            const processed = { ...location };
            if (!processed.status) processed.status = 'disponibil';
            if (!processed.oras && processed.city) processed.oras = processed.city;
            if (!processed.suprafata) processed.suprafata = processed.capacitate;
            if (!processed.material) processed.material = 'Blockout';
            return processed;
          },
          5 // Process 5 locations at a time for better responsiveness
        );
        
        setLocations(processedLocations);
      };
      
      processLocationsAsync();
    }
  }, [locationsData]);

  // Load additional data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [clientsData, firmsData] = await Promise.all([
          clientsAPI.getAll(),
          firmsAPI.getAll()
        ]);
        setClients(clientsData);
        setBillingCompanies(firmsData);
      } catch (err) {
        console.error('Error loading additional data:', err);
      }
    };
    loadData();
  }, []);

  // Use locations directly since filtering is now handled by the API
  const filteredLocations = locations;

  // Group locations by group with optimized processing
  const groupedLocations = useMemo(() => {
    if (filteredLocations.length === 0) return {};
    
    // Use Map for better performance with large datasets
    const groups = new Map<string, LocationWithDetails[]>();
    
    // Process locations in batches to prevent blocking
    for (const location of filteredLocations) {
      let groupName = 'Fără Grup';
      
      if (location.grup && location.grup.trim() !== '') {
        groupName = location.grup;
      }
      
      if (!groups.has(groupName)) {
        groups.set(groupName, []);
      }
      groups.get(groupName)!.push(location);
    }
    
    // Convert Map back to object for compatibility
    const result: { [key: string]: LocationWithDetails[] } = {};
    groups.forEach((locations, groupName) => {
      result[groupName] = locations;
    });
    
    return result;
  }, [filteredLocations]);

  // Memoized statistics to prevent recalculation on every render
  const statistics = useMemo(() => {
    if (statisticsMetadata) {
      return {
        total: statisticsMetadata.total || locations.length,
        disponibile: statisticsMetadata.disponibile || locations.filter(l => l.status === 'disponibil').length,
        inchiriate: statisticsMetadata.inchiriate || locations.filter(l => l.status === 'inchiriat').length,
        rezervate: statisticsMetadata.rezervate || locations.filter(l => l.status === 'rezervat').length,
      };
    }
    
    // Fallback calculation with caching
    return {
      total: locations.length,
      disponibile: locations.filter(l => l.status === 'disponibil').length,
      inchiriate: locations.filter(l => l.status === 'inchiriat').length,
      rezervate: locations.filter(l => l.status === 'rezervat').length,
    };
  }, [locations, statisticsMetadata]);

  // Handlers
  const handleLocationClick = useCallback((location: LocationWithDetails) => {
    setSelectedLocation(location);
    setDetailDialogOpen(true);
  }, []);

  const handleLocationEdit = useCallback((location: LocationWithDetails) => {
    setEditingLocation(location);
    setAddLocationDialogOpen(true);
  }, []);

  const handleLocationRent = useCallback((location: LocationWithDetails) => {
    setSelectedLocation(location);
    setRentalDialogOpen(true);
  }, []);

  const handleLocationReserve = useCallback((location: LocationWithDetails) => {
    setSelectedLocation(location);
    setReservationDialogOpen(true);
  }, []);

  const handleLocationDelete = useCallback(async (location: LocationWithDetails) => {
    if (window.confirm(`Sigur vrei să ștergi locația "${location.nume}"?`)) {
      try {
        setProcessing(true);
        await locationsAPI.delete(location.id);
        
        // Invalidate cache and refresh to ensure deleted location is removed
        console.log('🔄 Invalidating cache and refreshing after delete...');
        invalidateCache();
        await refresh();
        setError('');
      } catch (error) {
        console.error('Error deleting location:', error);
        setError('Eroare la ștergerea locației');
      } finally {
        setProcessing(false);
      }
    }
  }, [refresh, invalidateCache]);

  const handleToggleSelection = useCallback((id: number) => {
    setSelectedLocations(prev => 
      prev.includes(id) 
        ? prev.filter(selectedId => selectedId !== id)
        : [...prev, id]
    );
  }, []);

  // Export logic moved below

  const handleRentalSubmit = useCallback(async (formData: RentalFormData) => {
    if (!selectedLocation) {
      setError('Nu există locație selectată pentru închiriere');
      return;
    }

    setProcessing(true);
    try {
      console.log('Rental submission:', formData);
      
      // Calculate prorated rent based on days
      const calculateProrate = (chiriaLunara: number, dataStart: string, dataEnd: string) => {
        const start = new Date(dataStart);
        const end = new Date(dataEnd);
        const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const daysInMonth = 30;
        if (!Number.isFinite(chiriaLunara) || chiriaLunara <= 0 || !Number.isFinite(daysDiff) || daysDiff <= 0) {
          return 0;
        }
        return (chiriaLunara * daysDiff) / daysInMonth;
      };

      const chiriaProrataRaw = calculateProrate(formData.chiriaLunara, formData.dataStart, formData.dataEnd);
      const chiriaProrata = parseFloat(chiriaProrataRaw.toFixed(2));
      const tlpAmountRaw = formData.includeTLP ? (chiriaProrata * formData.procentTLP) / 100 : 0;
      const tlpAmount = parseFloat(tlpAmountRaw.toFixed(2));
      const decorCost = Number.isFinite(formData.pretDecorare) ? formData.pretDecorare : 0;
      const prodCost = formData.includeProduction && Number.isFinite(formData.pretProductie) ? formData.pretProductie : 0;
      const totalAmountRaw = chiriaProrata + decorCost + prodCost + tlpAmount;
      const totalAmount = parseFloat(totalAmountRaw.toFixed(2));

      if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
        setError('Suma totală calculată este invalidă. Verifică datele introduse.');
        setProcessing(false);
        return;
      }

      // 1. CREATE RENTAL CONTRACT IN REZERVARI TABLE
      const rentalContractData = {
        loc_id: selectedLocation.id,
        client_id: parseInt(formData.clientId),
        data_start: formData.dataStart,
        data_end: formData.dataEnd,
        suma: totalAmount,
        campaign: formData.observatii || 'Contract închiriere',
        firma_id: formData.billingCompanyId ? parseInt(formData.billingCompanyId) : undefined,
        decor_cost: parseFloat(decorCost.toFixed(2)),
        prod_cost: parseFloat(prodCost.toFixed(2)),
      };

      console.log('Creating rental contract:', rentalContractData);
      const rentalResponse = await rentalsAPI.create(rentalContractData);
      console.log('✅ Rental contract created:', rentalResponse);
      
      // 2. UPDATE LOCATION STATUS
      const updatedLocationData = {
        ...selectedLocation,
        status: 'inchiriat',
        client: formData.clientId,
        dataStart: formData.dataStart,
        dataEnd: formData.dataEnd,
        chiriaLunara: formData.chiriaLunara,
        pretDecorare: formData.pretDecorare,
        includeProduction: formData.includeProduction,
        pretProductie: formData.pretProductie,
        includeTLP: formData.includeTLP,
        procentTLP: formData.procentTLP,
        observatii: formData.observatii,
      };

      await locationsAPI.update(selectedLocation.id, updatedLocationData);
      
      // Close dialog and clear selection
      setRentalDialogOpen(false);
      setSelectedLocation(null);
      
      // Refresh locations to show updated status
      console.log('🔄 Refreshing locations after rental...');
      // Force invalidate all location caches
      invalidateCache();
      // Also invalidate all location-related caches
      const allLocationCacheKeys = Object.keys(localStorage).filter(key => 
        key.includes('locations') || key.includes('cache_locations')
      );
      allLocationCacheKeys.forEach(key => localStorage.removeItem(key));
      await refresh();
      // Fetch full reservation list for better business details updates
      try {
        await reservationsAPI.getAll();
      } catch (reservationError) {
        console.warn('Could not refresh reservations after rental:', reservationError);
      }
      
      console.log(`✅ Locația "${selectedLocation.nume}" a fost închiriată cu succes!`);
      console.log(`💰 Contract total: ${totalAmount.toFixed(2)} EUR`);
      
    } catch (error: unknown) {
      console.error('Error submitting rental:', error);
      if (axios.isAxiosError(error)) {
        const serverMessage = error.response?.data?.error || error.response?.data?.message;
        if (serverMessage) {
          setError('Eroare la procesarea închirierii: ' + serverMessage);
        } else {
          setError('Eroare la procesarea închirierii: ' + (error.message || 'Eroare necunoscută'));
        }
      } else {
        const genericMessage = error instanceof Error ? error.message : 'Eroare necunoscută';
        setError('Eroare la procesarea închirierii: ' + genericMessage);
      }
    } finally {
      setProcessing(false);
    }
  }, [selectedLocation, refresh, invalidateCache]);

  const handleAddLocationSubmit = useCallback(async (formData: AddLocationFormData, isEditing: boolean) => {
    setProcessing(true);
    try {
      // Use the name field as provided by the user, or fallback to address if empty
      const modifiedFormData = {
        ...formData,
        nume: formData.nume || formData.adresa
      };
      
      if (isEditing && editingLocation) {
        await locationsAPI.update(editingLocation.id, modifiedFormData);
      } else {
        await locationsAPI.create(modifiedFormData);
      }
      setAddLocationDialogOpen(false);
      setEditingLocation(null);
      
      // Invalidate cache and force refresh to ensure new location appears
      console.log('🔄 Invalidating cache and refreshing locations after save...');
      invalidateCache();
      await refresh();
    } catch (error) {
      console.error('Error saving location:', error);
      setError('Eroare la salvarea locației');
    } finally {
      setProcessing(false);
    }
  }, [editingLocation, refresh, invalidateCache]);

  const handleImageUpload = useCallback(async (file: File): Promise<string> => {
    setUploading(true);
    try {
      const response = await locationsAPI.uploadImage(file);
      return response.url || response.filename;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw new Error('Eroare la încărcarea imaginii');
    } finally {
      setUploading(false);
    }
  }, []);

  const handleAddLocationClick = useCallback(() => {
    setEditingLocation(null);
    setAddLocationDialogOpen(true);
  }, []);

  // Handle presentation mode
  const handlePresentationMode = useCallback(() => {
    if (selectedLocations.length === 0) {
      setError('Selectează cel puțin o locație pentru prezentare');
      return;
    }
    setPresentationMode(true);
  }, [selectedLocations]);

  // Handle export
  const handleExportClick = useCallback((type: 'disponibil' | 'oferte') => {
    if (selectedLocations.length === 0) {
      setError('Selectează cel puțin o locație pentru export');
      return;
    }
    setExportDialogOpen(true);
  }, [selectedLocations]);

  // New handler functions
  const handleReservationSubmit = useCallback(async (formData: any) => {
    if (!selectedLocation) {
      setError('Nu există locație selectată pentru rezervare');
      return;
    }

    setProcessing(true);
    try {
      console.log('Reservation submission:', formData);
      
      // Update location status to 'rezervat'
      const updatedLocationData = {
        ...selectedLocation,
        status: 'rezervat',
        // Add reservation information to location
        client: formData.clientId,
        dataStart: formData.dataStart,
        dataEnd: formData.dataEnd,
        tipRezervare: formData.tipRezervare,
        suma: formData.suma,
        observatii: formData.observatii,
        campanie: formData.campanie,
        contactPerson: formData.contactPerson,
        emailContact: formData.emailContact,
        telefonContact: formData.telefonContact,
        durataPrelungire: formData.durataPrelungire,
        confirmarePanaLa: formData.confirmarePanaLa,
        detaliiSpeciale: formData.detaliiSpeciale,
      };

      // Update location in database
      await locationsAPI.update(selectedLocation.id, updatedLocationData);
      
      // Close dialog and clear selection
      setReservationDialogOpen(false);
      setSelectedLocation(null);
      
      // Refresh locations to show updated status
      console.log('🔄 Refreshing locations after reservation...');
      // Force invalidate all location caches
      invalidateCache();
      // Also invalidate all location-related caches
      const allLocationCacheKeys = Object.keys(localStorage).filter(key => 
        key.includes('locations') || key.includes('cache_locations')
      );
      allLocationCacheKeys.forEach(key => localStorage.removeItem(key));
      await refresh();
      
      console.log(`✅ Locația "${selectedLocation.nume}" a fost rezervată cu succes!`);
      
    } catch (error) {
      console.error('Error submitting reservation:', error);
      setError('Eroare la procesarea rezervării: ' + (error as Error).message);
    } finally {
      setProcessing(false);
    }
  }, [selectedLocation, refresh, invalidateCache]);

  const handleBulkOperation = useCallback(async (operation: any) => {
    // Implement bulk operations logic
    console.log('Bulk operation:', operation);
    
    // Mock implementation
    return {
      success: true,
      message: 'Operația a fost executată cu succes',
      processed: operation.locations.length,
      failed: 0,
    };
  }, []);

  const handleAdvancedFiltersApply = useCallback((filters: AdvancedFilterConfig) => {
    setAdvancedFilters(filters);
    setAdvancedFiltersDialogOpen(false);
    
    // Apply filters to locations (this would be more sophisticated in real implementation)
    console.log('Applied advanced filters:', filters);
  }, []);

  const handleExportSubmit = useCallback(async (config: ExportConfig) => {
    setProcessing(true);
    try {
      console.log('Export config:', config);
      
      // Get selected locations data
      const selectedLocationsData = locations.filter(loc => 
        selectedLocations.includes(loc.id)
      );
      
      if (selectedLocationsData.length === 0) {
        setError('Nu există locații selectate pentru export');
        return;
      }
      
      // Use Web Workers for heavy processing if available, otherwise use optimized chunking
      const exportData: any[] = [];
      const CHUNK_SIZE = 5; // Smaller chunks for better responsiveness
      
      // Process data in smaller chunks with proper yielding
      for (let i = 0; i < selectedLocationsData.length; i += CHUNK_SIZE) {
        const chunk = selectedLocationsData.slice(i, i + CHUNK_SIZE);
        
        const chunkData = chunk.map(location => {
          const row: any = {};
          
          config.columns.forEach(column => {
            switch (column) {
              case 'nume':
                row['Nume Locație'] = location.nume || 'N/A';
                break;
              case 'adresa':
                row['Adresă'] = location.adresa || 'N/A';
                break;
              case 'oras':
                row['Oraș'] = location.oras || 'N/A';
                break;
              case 'judet':
                row['Județ'] = location.judet || 'N/A';
                break;
              case 'dimensiune':
                row['Dimensiuni'] = location.dimensiune || 'N/A';
                break;
              case 'suprafata':
                row['Suprafață (mp)'] = location.suprafata || location.capacitate || 'N/A';
                break;
              case 'pretRatecard':
                row['Preț Ratecard (EUR)'] = location.pretRatecard || 'N/A';
                break;
              case 'pretVanzare':
                row['Preț Vânzare (EUR)'] = location.pretVanzare || 'N/A';
                break;
              case 'pretFlotant':
                row['Preț Flotant (EUR)'] = location.pretFlotant || 'N/A';
                break;
              case 'status':
                row['Status'] = location.status || 'N/A';
                break;
              case 'material':
                row['Material'] = location.material || 'N/A';
                break;
              case 'iluminare':
                row['Iluminare'] = location.iluminare ? 'Da' : 'Nu';
                break;
              case 'gps':
                row['GPS'] = location.gps || 'N/A';
                break;
              case 'cod':
                row['Cod Locație'] = location.cod || 'N/A';
                break;
              case 'grup':
                row['Grup'] = location.grup || 'N/A';
                break;
              default:
                row[column] = location[column as keyof LocationWithDetails] || 'N/A';
            }
          });
          
          return row;
        });
        
        exportData.push(...chunkData);
        
        // Use optimized yielding utility
        await yieldToMain();
      }
      
      // Generate filename
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      const filename = `locații_${config.type}_${timestamp}`;
      
      // Export based on format
      if (config.format === 'csv') {
        exportToCSV(exportData, `${filename}.csv`);
      } else if (config.format === 'excel') {
        exportToExcel(exportData, `${filename}.xlsx`);
      } else if (config.format === 'json') {
        exportToJSON(exportData, `${filename}.json`);
      } else {
        // Default to CSV
        exportToCSV(exportData, `${filename}.csv`);
      }
      
      setExportDialogOpen(false);
      // Show success message
      console.log(`Export realizat cu succes! ${selectedLocationsData.length} locații exportate.`);
      
    } catch (error) {
      console.error('Error exporting:', error);
      setError('Eroare la export: ' + (error as Error).message);
    } finally {
      setProcessing(false);
    }
  }, [locations, selectedLocations]);

  const handleViewModeChange = useCallback((mode: 'grid' | 'map' | 'analytics') => {
    setCurrentView(mode);
  }, []);

  const handleLocationHistory = useCallback((location: LocationWithDetails) => {
    setSelectedLocation(location);
    setLocationHistoryDialogOpen(true);
  }, []);

  const handleLocationDowntime = useCallback((location: LocationWithDetails) => {
    setSelectedLocation(location);
    setLocationDowntimeDialogOpen(true);
  }, []);

  const handleLocationGroups = useCallback(() => {
    setLocationGroupsDialogOpen(true);
  }, []);

  // Loading state
  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '60vh',
          gap: 2,
        }}
      >
        <CircularProgress size={60} thickness={4} />
        <Typography variant="h6" color="text.secondary">
          Se încarcă locațiile...
        </Typography>
      </Box>
    );
  }

  // Error state
  if (error || apiError) {
    return (
      <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
        {error || apiError}
      </Alert>
    );
  }

  return (
    <Box>
      {/* Header cu statistici */}
      <Paper
        elevation={0}
        sx={{
          p: 4,
          mb: 4,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          borderRadius: 4,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <LocationOn sx={{ fontSize: 40, mr: 2 }} />
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Locații Publicitare
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.9 }}>
              Gestionează și monitorizează toate spațiile publicitare
            </Typography>
          </Box>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 4, mt: 3 }}>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h4" fontWeight="bold">
              {statistics.total}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>
              Total Locații
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h4" fontWeight="bold">
              {statistics.disponibile}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>
              Disponibile
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h4" fontWeight="bold">
              {statistics.inchiriate}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>
              Închiriate
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h4" fontWeight="bold">
              {statistics.rezervate}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>
              Rezervate
            </Typography>
          </Box>
          {selectedLocations.length > 0 && (
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold" color="primary.main">
                {selectedLocations.length}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Selectate
              </Typography>
            </Box>
          )}
        </Box>
      </Paper>

      {/* Content based on current view */}
      {currentView === 'grid' && (
        <>
          {/* Filters */}
          <LocationFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            dateFrom={dateFrom}
            onDateFromChange={setDateFrom}
            dateTo={dateTo}
            onDateToChange={setDateTo}
            availableCategories={Object.keys(groupedLocations)}
            selectedLocationsCount={selectedLocations.length}
            onExportClick={handleExportClick}
            onPresentationClick={handlePresentationMode}
            onGroupsClick={handleLocationGroups}
          />

          {/* Locations Grid */}
          <LocationsGrid
            groupedLocations={groupedLocations}
            viewMode={viewMode}
            selectedLocations={selectedLocations}
            onLocationClick={handleLocationClick}
            onLocationEdit={handleLocationEdit}
            onLocationRent={handleLocationRent}
            onLocationReserve={handleLocationReserve}
            onLocationDelete={handleLocationDelete}
            onToggleSelection={handleToggleSelection}
          />

          {/* Pagination Controls */}
          {pagination && paginationMetadata && (
            <Paper
              elevation={0}
              sx={{
                mt: 4,
                p: 3,
                background: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(20px)',
                borderRadius: 4,
                border: '1px solid rgba(255, 255, 255, 0.3)',
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Pagina {pagination.page} din {paginationMetadata.total_pages} 
                  ({paginationMetadata.total} locații total)
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={pagination.prevPage}
                    disabled={pagination.page === 1}
                  >
                    Anterioară
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={pagination.nextPage}
                    disabled={pagination.page >= paginationMetadata.total_pages}
                  >
                    Următoarea
                  </Button>
                </Box>
              </Box>
            </Paper>
          )}

          {/* Empty State */}
          {filteredLocations.length === 0 && (
            <Paper
              sx={{
                textAlign: 'center',
                py: 8,
                background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
                borderRadius: 4,
              }}
            >
              <LocationOn sx={{ fontSize: 120, color: 'primary.light', mb: 3, opacity: 0.5 }} />
              <Typography variant="h4" color="text.primary" fontWeight="bold" gutterBottom>
                Nu s-au găsit locații
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 400, mx: 'auto' }}>
                Încearcă să modifici filtrele sau să adaugi noi locații
              </Typography>
              <Button
                variant="contained"
                size="large"
                startIcon={<Add />}
                onClick={handleAddLocationClick}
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
                Adaugă Prima Locație
              </Button>
            </Paper>
          )}
        </>
      )}

      {currentView === 'map' && (
        <LocationMapView
          locations={filteredLocations}
          selectedLocationIds={selectedLocations}
          onLocationSelect={(location) => {
            if (selectedLocations.includes(location.id)) {
              setSelectedLocations(prev => prev.filter(id => id !== location.id));
            } else {
              setSelectedLocations(prev => [...prev, location.id]);
            }
          }}
          onLocationClick={handleLocationClick}
          height="600px"
          showControls={true}
        />
      )}

      {currentView === 'analytics' && (
        <LocationAnalytics
          locations={filteredLocations}
          reservations={[]} // Would be fetched from API
          downtimes={[]} // Would be fetched from API
        />
      )}

      {/* Dialogs */}
      <LocationDetailsDialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        location={selectedLocation}
      />

      <RentalDialog
        open={rentalDialogOpen}
        onClose={() => setRentalDialogOpen(false)}
        location={selectedLocation}
        clients={clients}
        billingCompanies={billingCompanies}
        onSubmit={handleRentalSubmit}
        loading={processing}
      />

      <ReservationDialog
        open={reservationDialogOpen}
        onClose={() => setReservationDialogOpen(false)}
        location={selectedLocation}
        clients={clients}
        billingCompanies={billingCompanies}
        onSubmit={handleReservationSubmit}
        loading={processing}
      />

      <AddLocationDialog
        open={addLocationDialogOpen}
        onClose={() => setAddLocationDialogOpen(false)}
        onSubmit={handleAddLocationSubmit}
        onImageUpload={handleImageUpload}
        editingLocation={editingLocation}
        loading={processing}
        uploadingImage={uploading}
      />

      <ExportDialog
        open={exportDialogOpen}
        onClose={() => setExportDialogOpen(false)}
        selectedLocations={selectedLocations}
        locations={filteredLocations}
        onExport={handleExportSubmit}
        loading={processing}
      />

      <PresentationDialog
        open={presentationMode}
        onClose={() => setPresentationMode(false)}
        locations={filteredLocations}
        selectedLocationIds={selectedLocations}
      />

      <BulkOperationsDialog
        open={bulkOperationsDialogOpen}
        onClose={() => setBulkOperationsDialogOpen(false)}
        selectedLocationIds={selectedLocations}
        locations={filteredLocations}
        onExecute={handleBulkOperation}
      />

      <AdvancedFiltersDialog
        open={advancedFiltersDialogOpen}
        onClose={() => setAdvancedFiltersDialogOpen(false)}
        locations={locations}
        onApplyFilters={handleAdvancedFiltersApply}
        initialFilters={advancedFilters}
      />

      <LocationHistoryDialog
        open={locationHistoryDialogOpen}
        onClose={() => setLocationHistoryDialogOpen(false)}
        locationId={selectedLocation?.id || 0}
        locationName={selectedLocation?.nume || ''}
      />

      <LocationDowntimeDialog
        open={locationDowntimeDialogOpen}
        onClose={() => setLocationDowntimeDialogOpen(false)}
        locationId={selectedLocation?.id || 0}
        locationName={selectedLocation?.nume || ''}
        onDowntimeUpdate={refresh}
      />

      <LocationGroupsDialog
        open={locationGroupsDialogOpen}
        onClose={() => setLocationGroupsDialogOpen(false)}
        selectedLocationIds={selectedLocations}
        onGroupUpdate={refresh}
      />

      {/* Add Location FAB */}
      {hasPermission('locations.create') && (
        <Fab
          color="primary"
          aria-label="add location"
          onClick={handleAddLocationClick}
          sx={{
            position: 'fixed',
            bottom: 32,
            right: 32,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            boxShadow: '0 12px 40px rgba(102, 126, 234, 0.4)',
            transition: 'transform 0.15s ease-out, box-shadow 0.15s ease-out',
            '&:hover': {
              background: 'linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)',
              transform: 'scale(1.02)',
              boxShadow: '0 14px 45px rgba(102, 126, 234, 0.5)',
            },
          }}
        >
          <Add />
        </Fab>
      )}

    </Box>
  );
});

export default Locations;
