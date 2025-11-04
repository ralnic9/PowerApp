import { useState, useCallback, useMemo } from 'react';

interface LocationWithDetails {
  id: number;
  nume: string;
  adresa: string;
  capacitate: number;
  pret: number;
  status: string;
  // Add other necessary properties
}

interface LocationFilters {
  searchTerm: string;
  statusFilter: string;
  categoryFilter: string;
  dateFrom: Date | null;
  dateTo: Date | null;
}

interface DialogState {
  detail: boolean;
  rental: boolean;
  reservation: boolean;
  redecoration: boolean;
  export: boolean;
  addLocation: boolean;
  downtime: boolean;
}

interface UseLocationsStateResult {
  // Filters
  filters: LocationFilters;
  setSearchTerm: (term: string) => void;
  setStatusFilter: (status: string) => void;
  setCategoryFilter: (category: string) => void;
  setDateFrom: (date: Date | null) => void;
  setDateTo: (date: Date | null) => void;
  
  // UI State
  viewMode: 'grid' | 'list';
  setViewMode: (mode: 'grid' | 'list') => void;
  
  // Selection
  selectedLocations: number[];
  setSelectedLocations: (ids: number[]) => void;
  toggleLocationSelection: (id: number) => void;
  selectAll: (locationIds: number[]) => void;
  selectNone: () => void;
  
  // Dialogs
  dialogState: DialogState;
  openDialog: (dialog: keyof DialogState) => void;
  closeDialog: (dialog: keyof DialogState) => void;
  
  // Selected Location
  selectedLocation: LocationWithDetails | null;
  setSelectedLocation: (location: LocationWithDetails | null) => void;
}

export function useLocationsState(): UseLocationsStateResult {
  // Filters state
  const [filters, setFilters] = useState<LocationFilters>({
    searchTerm: '',
    statusFilter: 'toate',
    categoryFilter: 'toate',
    dateFrom: null,
    dateTo: null,
  });

  // UI state
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedLocations, setSelectedLocations] = useState<number[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<LocationWithDetails | null>(null);

  // Dialog states
  const [dialogState, setDialogState] = useState<DialogState>({
    detail: false,
    rental: false,
    reservation: false,
    redecoration: false,
    export: false,
    addLocation: false,
    downtime: false,
  });

  // Filter setters
  const setSearchTerm = useCallback((term: string) => {
    setFilters(prev => ({ ...prev, searchTerm: term }));
  }, []);

  const setStatusFilter = useCallback((status: string) => {
    setFilters(prev => ({ ...prev, statusFilter: status }));
  }, []);

  const setCategoryFilter = useCallback((category: string) => {
    setFilters(prev => ({ ...prev, categoryFilter: category }));
  }, []);

  const setDateFrom = useCallback((date: Date | null) => {
    setFilters(prev => ({ ...prev, dateFrom: date }));
  }, []);

  const setDateTo = useCallback((date: Date | null) => {
    setFilters(prev => ({ ...prev, dateTo: date }));
  }, []);

  // Selection handlers
  const toggleLocationSelection = useCallback((id: number) => {
    setSelectedLocations(prev => 
      prev.includes(id) 
        ? prev.filter(selectedId => selectedId !== id)
        : [...prev, id]
    );
  }, []);

  const selectAll = useCallback((locationIds: number[]) => {
    setSelectedLocations(locationIds);
  }, []);

  const selectNone = useCallback(() => {
    setSelectedLocations([]);
  }, []);

  // Dialog handlers
  const openDialog = useCallback((dialog: keyof DialogState) => {
    setDialogState(prev => ({ ...prev, [dialog]: true }));
  }, []);

  const closeDialog = useCallback((dialog: keyof DialogState) => {
    setDialogState(prev => ({ ...prev, [dialog]: false }));
  }, []);

  return {
    filters,
    setSearchTerm,
    setStatusFilter,
    setCategoryFilter,
    setDateFrom,
    setDateTo,
    viewMode,
    setViewMode,
    selectedLocations,
    setSelectedLocations,
    toggleLocationSelection,
    selectAll,
    selectNone,
    dialogState,
    openDialog,
    closeDialog,
    selectedLocation,
    setSelectedLocation,
  };
}

export default useLocationsState;
