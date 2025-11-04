import axios from 'axios';

// Base URL pentru backend-ul PHP
const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://excellencemediaproduction.ro/api' 
  : 'http://localhost:8000';

// Configurare axios
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 secunde timeout
});

// Token management
let authToken: string | null = localStorage.getItem('authToken');

// Interceptor pentru request-uri - adaugă token-ul de autentificare
api.interceptors.request.use(
  (config) => {
    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor pentru răspunsuri - gestionare erori globale
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Logout automat dacă token-ul a expirat
      localStorage.removeItem('authToken');
      authToken = null;
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

// Tipuri pentru date
export interface User {
  id: number;
  username: string;
  role: 'admin' | 'ceo' | 'manager_agentie' | 'manager_vanzari' | 'vanzator' | 'alpinist';
}

export interface UserPermissions {
  user: User;
  permissions: string[];
}

export interface UserForManagement {
  id: number;
  username: string;
  role: 'admin' | 'ceo' | 'manager_agentie' | 'manager_vanzari' | 'vanzator' | 'alpinist';
  comune?: string;
  created_at: string;
}

export interface CreateUserData {
  username: string;
  password: string;
  role: 'admin' | 'ceo' | 'manager_agentie' | 'manager_vanzari' | 'vanzator' | 'alpinist';
  comune?: string;
}

export interface UpdateUserData {
  username?: string;
  password?: string;
  role?: 'admin' | 'ceo' | 'manager_agentie' | 'manager_vanzari' | 'vanzator' | 'alpinist';
  comune?: string;
}

export interface Approval {
  id: number;
  type: 'long_reservation' | 'discount' | 'location_edit' | 'client_transfer' | 'price_approval' | 'price_approval_ceo';
  entity_type: string;
  entity_id: number;
  requested_by_id: number;
  approved_by_id?: number;
  status: 'pending' | 'approved' | 'rejected' | 'manager_approved';
  details: any;
  reason?: string;
  requestor_name: string;
  approver_name?: string;
  entity_description?: string;
  created_at: string;
  updated_at: string;
}

export interface ApprovalRequest {
  type: 'long_reservation' | 'discount' | 'location_edit' | 'client_transfer' | 'price_approval' | 'price_approval_ceo';
  entity_type: string;
  entity_id: number;
  details: any;
}

export interface PendingApprovalsStats {
  total_pending: number;
  by_type: Array<{
    type: string;
    count: number;
    oldest_request: string;
  }>;
}

export interface Location {
  id: number;
  nume: string;
  oras: string;
  judet: string;
  adresa: string;
  tip: string;
  gps?: string;
  cod?: string;
  dimensiune?: string;
  linkFoto?: string;
  iluminare?: boolean;
  pretRatecard?: number;
  pretVanzare?: number;
  pretFlotant?: number;
  suprafata?: number;
  capacitate: number; // Required field for compatibility
  fata?: 'A' | 'B';
  esteMobila?: boolean;
  grup?: string;
  material?: string;
  tipSuport?: string;
  costuri?: boolean;
  costuriAsociate?: number;
  observatii?: string;
  status: string;
  descriere?: string;
  imagine?: string;
  pret: number; // Legacy field - required for dialog compatibility
  client?: string;
}

export interface LocationWithDetails extends Location {
  status: 'disponibil' | 'inchiriat' | 'rezervat';
  disponibilDin?: string;
  disponibilPanaLa?: string;
  perioadaInchiriere?: string;
  perioadaRezervare?: string;
  pretDecorarePerMp?: number;
  costuriDecorare?: number;
  rezervatDe?: string;
  rezervatPentru?: string;
  dataRezervare?: string;
  dataExpirareRezervare?: string;
}

export interface Reservation {
  id: number;
  locatie_id: number;
  client_id: number;
  client_name?: string;
  data_start: string;
  data_end: string;
  pret?: number;
  status: string;
  observatii?: string;
  firma_id?: number;
  firma_name?: string;
}

export interface LocationDowntime {
  id: number;
  location_id: number;
  start_date: string;
  end_date?: string;
  reason: 'maintenance' | 'material_broken' | 'technical_issue' | 'weather' | 'other';
  description: string;
  estimated_resolution_date?: string;
  cost_impact: number;
  client_notified: boolean;
  status: 'active' | 'resolved';
  duration_days?: number;
  reported_by_name?: string;
  created_at: string;
  updated_at: string;
}

export interface Client {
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
  // Billing information
  payment_terms?: number;
  billing_type?: 'end_of_month' | 'beginning_of_month' | 'on_montage' | 'one_time';
  penalty_rate?: number;
  vat_payer?: boolean;
}

export interface ClientContact {
  id: number;
  client_id: number;
  nume: string;
  rol: string;
  email: string;
  phone: string;
}

export interface ClientContract {
  id: number;
  client_id: number;
  contract_number: string;
  contract_date: string;
  payment_terms: number;
  billing_day: number;
  billing_type: 'end_of_month' | 'beginning_of_month';
  vat_payer: boolean;
  status: 'active' | 'inactive' | 'expired';
  created_at: string;
}

export interface Firma {
  id: number;
  nume: string;
  cui?: string;
  adresa?: string;
}

export interface Decoration {
  id: number;
  nume: string;
  descriere?: string;
  pret?: number;
  status: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  client_id: number;
  client_name: string;
  firm_id?: number; // MULTI-FIRM SUPPORT: Optional firm association
  reservation_id?: number;
  amount: number;
  issue_date: string;
  due_date: string;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  type: 'rental' | 'received' | 'penalty';
  description?: string;
  is_overdue: boolean;
  days_overdue: number;
  penalty_amount: number;
  total_with_penalties: number;
}

export interface FinancialBackup {
  metadata: {
    generated_at: string;
    period: {
      start_date: string;
      end_date: string;
    };
    summary: {
      total_invoices: number;
      total_invoiced_amount: number;
      total_penalties: number;
      unbilled_reservations: number;
      unbilled_amount: number;
      total_decoration_costs: number;
      decoration_campaigns: number;
    };
  };
  invoices: Invoice[];
  unbilled_reservations: any[];
  decoration_costs: DecorationCostCampaign[];
  decoration_costs_by_month: DecorationCostMonth[];
}

export interface DecorationCostCampaign {
  campaign: string;
  client_name: string;
  client_cui: string;
  client_address: string;
  total_cost: number;
  tasks: DecorationCostTask[];
}

export interface DecorationCostMonth {
  month: string;
  month_name: string;
  total_cost: number;
  tasks_count: number;
  campaigns: {
    [campaign: string]: {
      campaign: string;
      cost: number;
      tasks: number;
    };
  };
}

export interface DecorationCostTask {
  id: number;
  location_id: number;
  reservation_id?: number;
  task_type: string;
  title: string;
  production_cost: number;
  completed_at?: string;
  assigned_to_name: string;
  location_name: string;
  campaign?: string;
  nume_client?: string;
  nume_firma?: string;
  client_nume?: string;
  client_cui?: string;
  client_address?: string;
  firma_nume?: string;
}

export interface ReceivedInvoice {
  id: number;
  invoice_name: string;
  vendor_name: string;
  firm_id?: number; // MULTI-FIRM SUPPORT: Optional firm association
  amount: number;
  penalty_amount?: number;
  total_with_penalties?: number;
  issue_date: string;
  due_date: string;
  status: 'pending' | 'paid' | 'overdue';
  category?: string;
  description?: string;
  location_id?: number;
  location_name?: string;
  is_overdue: boolean;
  days_overdue: number;
  created_at: string;
}

export interface DashboardStats {
  overdue_invoices: {
    count: number;
    amount: number;
    penalties: number;
  };
  upcoming_invoices: {
    count: number;
    amount: number;
  };
  overdue_received_invoices: {
    count: number;
    amount: number;
  };
  upcoming_received_invoices: {
    count: number;
    amount: number;
  };
  location_stats?: {
    total_locations: number;
    available_locations: number;
    rented_locations: number;
    reserved_locations: number;
    occupancy_rate: number;
    max_sales_potential: number;
    min_sales_potential: number;
  };
  sales_stats?: {
    current_month_sales: number;
    current_month_reservations: number;
    average_rental_value: number;
    sales_growth: number;
    sales_achievement_rate: number;
    yearly_sales: number;
    yearly_reservations: number;
    yearly_decoration_costs: number;
  };
  metadata?: {
    generated_at: string;
    cache_expires_at: string;
    data_freshness: string;
  };
}

// API Methods
export const authAPI = {
  login: async (username: string, password: string) => {
    const response = await api.post('/login', { username, password });
    
    // Salvează token-ul după login reușit
    if (response.data.token) {
      authToken = response.data.token;
      localStorage.setItem('authToken', response.data.token);
    }
    
    return response.data;
  },
  
  logout: async () => {
    const response = await api.post('/logout');
    
    // Șterge token-ul la logout
    localStorage.removeItem('authToken');
    authToken = null;
    
    return response.data;
  },
  
  // Helper pentru a verifica dacă utilizatorul este autentificat
  isAuthenticated: () => {
    return !!(authToken || localStorage.getItem('authToken'));
  },
  
  // Helper pentru a obține informațiile utilizatorului curent
  getCurrentUser: async () => {
    // Check localStorage for token if authToken is not set
    const token = authToken || localStorage.getItem('authToken');
    if (!token) return null;
    
    // Update authToken if it was retrieved from localStorage
    if (!authToken && token) {
      authToken = token;
    }
    
    try {
      const response = await api.get('/me');
      return response.data.user;
    } catch (error) {
      return null;
    }
  },
  
  getCurrentUserPermissions: async (): Promise<UserPermissions> => {
    const response = await api.get('/user/permissions');
    return response.data;
  }
};

export const locationsAPI = {
  getAll: async (queryParams?: URLSearchParams): Promise<Location[] | {data: Location[], pagination: any}> => {
    const url = queryParams ? `/locations?${queryParams.toString()}` : '/locations';
    const response = await api.get(url);
    
    // Check if response has pagination metadata
    if (response.data && typeof response.data === 'object' && 'data' in response.data && 'pagination' in response.data) {
      return response.data; // Return paginated response
    }
    
    return response.data; // Return direct array for backwards compatibility
  },
  
  create: async (location: Partial<Location>) => {
    // Map Romanian field names to English field names expected by backend
    const mappedLocation = {
      name: location.nume,
      city: location.oras,
      address: location.adresa,
      county: location.judet,
      sqm: location.suprafata,
      capacity: location.capacitate || 0,
      ratecard: location.pretRatecard,
      pret_vanzare: location.pretVanzare,
      pret_flotant: location.pretFlotant,
      pret: location.pret || location.pretRatecard || 0,
      status: location.status || 'disponibil',
      observatii: location.observatii,
      type: location.tip,
      client: location.client,
      photo_link: location.linkFoto,
      gps: location.gps,
      code: location.cod,
      size: location.dimensiune,
      illumination: location.iluminare === true ? 1 : 0,
      face: location.fata,
      is_mobile: location.esteMobila === true ? 1 : 0,
      decoration_cost: location.costuriAsociate || 0,
      material: location.material,
      tip_suport: location.tipSuport,
      grup: location.grup
    };
    
    // Remove undefined values to prevent backend issues
    Object.keys(mappedLocation).forEach(key => {
      if ((mappedLocation as any)[key] === undefined) {
        delete (mappedLocation as any)[key];
      }
    });
    
    const response = await api.post('/locations', mappedLocation);
    return response.data;
  },

  update: async (id: number, location: Partial<Location>) => {
    // Map Romanian field names to English field names expected by backend
    const mappedLocation = {
      name: location.nume,
      city: location.oras,
      address: location.adresa,
      county: location.judet,
      sqm: location.suprafata,
      capacity: location.capacitate,
      ratecard: location.pretRatecard,
      pret_vanzare: location.pretVanzare,
      pret_flotant: location.pretFlotant,
      pret: location.pret || location.pretRatecard,
      status: location.status || 'disponibil',
      observatii: location.observatii,
      type: location.tip,
      client: location.client,
      photo_link: location.linkFoto,
      gps: location.gps,
      code: location.cod,
      size: location.dimensiune,
      illumination: location.iluminare === true ? 1 : 0,
      face: location.fata,
      is_mobile: location.esteMobila === true ? 1 : 0,
      decoration_cost: location.costuriAsociate || 0,
      material: location.material,
      tip_suport: location.tipSuport,
      grup: location.grup
    };
    
    // Remove undefined values to prevent backend issues
    Object.keys(mappedLocation).forEach(key => {
      if ((mappedLocation as any)[key] === undefined) {
        delete (mappedLocation as any)[key];
      }
    });
    
    const response = await api.put(`/locations/${id}`, mappedLocation);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/locations/${id}`);
    return response.data;
  },
  
  uploadImage: async (file: File, locationId?: number) => {
    const formData = new FormData();
    formData.append('image', file);
    if (locationId) {
      formData.append('location_id', locationId.toString());
    }
    
    const response = await api.post('/upload-location-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

export const locationDowntimeAPI = {
  getAll: async (locationId: number): Promise<LocationDowntime[]> => {
    const response = await api.get(`/locations/${locationId}/downtime`);
    return response.data;
  },
  
  create: async (downtime: Partial<LocationDowntime>) => {
    const response = await api.post('/location-downtime', downtime);
    return response.data;
  },

  update: async (id: number, downtime: Partial<LocationDowntime>) => {
    const response = await api.put(`/location-downtime/${id}`, downtime);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/location-downtime/${id}`);
    return response.data;
  }
};

export const reservationsAPI = {
  getAll: async (): Promise<Reservation[]> => {
    const response = await api.get('/reservations');
    return response.data;
  },
  
  create: async (reservation: Partial<Reservation>) => {
    const response = await api.post('/reservations', reservation);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/reservations/${id}`);
    return response.data;
  },
};

export const rentalsAPI = {
  getAll: async (): Promise<any[]> => {
    const response = await api.get('/rentals');
    return response.data;
  },
  
  create: async (rental: any) => {
    const response = await api.post('/rentals', rental);
    return response.data;
  },

  update: async (id: number, rental: any) => {
    const response = await api.put(`/rentals/${id}`, rental);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/rentals/${id}`);
    return response.data;
  },

  getStats: async () => {
    const response = await api.get('/rentals/stats');
    return response.data;
  },
};

export const clientsAPI = {
  getAll: async (): Promise<Client[]> => {
    const response = await api.get('/clients');
    return response.data;
  },
  
  create: async (client: Partial<Client>) => {
    const response = await api.post('/clients', client);
    return response.data;
  },

  update: async (id: number, client: Partial<Client>) => {
    const response = await api.put(`/clients/${id}`, client);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/clients/${id}`);
    return response.data;
  },

  search: async (query: string) => {
    const response = await api.get(`/clients/search?q=${encodeURIComponent(query)}`);
    return response.data;
  },

  getContacts: async (clientId: number): Promise<ClientContact[]> => {
    const response = await api.get(`/clients/${clientId}/contacts`);
    return response.data;
  },

  addContact: async (clientId: number, contact: Partial<ClientContact>) => {
    const response = await api.post(`/clients/${clientId}/contacts`, contact);
    return response.data;
  },

  updateContact: async (clientId: number, contactId: number, contact: Partial<ClientContact>) => {
    const response = await api.put(`/clients/${clientId}/contacts/${contactId}`, contact);
    return response.data;
  },

  deleteContact: async (clientId: number, contactId: number) => {
    const response = await api.delete(`/clients/${clientId}/contacts/${contactId}`);
    return response.data;
  },

  getContract: async (clientId: number): Promise<ClientContract> => {
    const response = await api.get(`/clients/${clientId}/contract`);
    return response.data;
  },

  createContract: async (clientId: number, contract: Partial<ClientContract>) => {
    const response = await api.post(`/clients/${clientId}/contract`, contract);
    return response.data;
  }
};

export const firmsAPI = {
  getAll: async (): Promise<Firma[]> => {
    const response = await api.get('/firms');
    return response.data;
  },
  
  create: async (firma: Partial<Firma>) => {
    const response = await api.post('/firms', firma);
    return response.data;
  },

  update: async (id: number, firma: Partial<Firma>) => {
    const response = await api.put(`/firms/${id}`, firma);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/firms/${id}`);
    return response.data;
  },
};

export const decorationsAPI = {
  getAll: async (): Promise<Decoration[]> => {
    const response = await api.get('/decorations');
    return response.data;
  },
  
  create: async (decoration: Partial<Decoration>) => {
    const response = await api.post('/decorations', decoration);
    return response.data;
  },

  update: async (id: number, decoration: Partial<Decoration>) => {
    const response = await api.put(`/decorations/${id}`, decoration);
    return response.data;
  },

  delete: async (id: number) => {
    const response = await api.delete(`/decorations/${id}`);
    return response.data;
  },
};

export const invoicesAPI = {
  getAll: async (): Promise<Invoice[]> => {
    const response = await api.get('/invoices');
    return response.data;
  },
  
  create: async (invoice: Partial<Invoice>) => {
    const response = await api.post('/invoices', invoice);
    return response.data;
  },
  
  update: async (id: number, invoice: Partial<Invoice>) => {
    const response = await api.put(`/invoices/${id}`, invoice);
    return response.data;
  },
  
  delete: async (id: number) => {
    const response = await api.delete(`/invoices/${id}`);
    return response.data;
  },
  
      generateBackup: async (startDate: string, endDate: string, format: 'json' | 'csv' | 'excel' = 'json') => {
        // For Excel format, use dedicated export script
        const endpoint = format === 'excel' ? '/excel_export.php' : '/financial-backup';
        const response = await api.get(endpoint, {
            params: { start_date: startDate, end_date: endDate, format },
            responseType: (format === 'csv' || format === 'excel') ? 'blob' : 'json'
        });
        return response.data;
    },
};

export const receivedInvoicesAPI = {
  getAll: async (): Promise<ReceivedInvoice[]> => {
    const response = await api.get('/received-invoices');
    return response.data;
  },
  
  create: async (invoice: Partial<ReceivedInvoice>) => {
    const response = await api.post('/received-invoices', invoice);
    return response.data;
  },
  
  update: async (id: number, invoice: Partial<ReceivedInvoice>) => {
    const response = await api.put(`/received-invoices/${id}`, invoice);
    return response.data;
  },
  
  delete: async (id: number) => {
    const response = await api.delete(`/received-invoices/${id}`);
    return response.data;
  }
};

export const usersAPI = {
  getAll: async (): Promise<UserForManagement[]> => {
    const response = await api.get('/users');
    return response.data.users;
  },
  
  getAlpinists: async (): Promise<{id: number, username: string}[]> => {
    const response = await api.get('/alpinists');
    return response.data.alpinists;
  },

  create: async (userData: CreateUserData): Promise<{ success: boolean; message: string; user_id: number }> => {
    const response = await api.post('/users', userData);
    return response.data;
  },

  update: async (id: number, userData: UpdateUserData): Promise<{ success: boolean; message: string }> => {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  },

  delete: async (id: number): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  }
};

export const approvalsAPI = {
  getAll: async (): Promise<Approval[]> => {
    const response = await api.get('/approvals');
    return response.data.approvals;
  },

  create: async (request: ApprovalRequest): Promise<{ success: boolean; message: string; approval_id: number }> => {
    const response = await api.post('/approvals', request);
    return response.data;
  },

  approve: async (id: number, reason?: string): Promise<{ success: boolean; message: string }> => {
    const response = await api.post(`/approvals/${id}/approve`, { reason });
    return response.data;
  },

  reject: async (id: number, reason?: string): Promise<{ success: boolean; message: string }> => {
    const response = await api.post(`/approvals/${id}/reject`, { reason });
    return response.data;
  },

  getPendingStats: async (): Promise<PendingApprovalsStats> => {
    const response = await api.get('/dashboard/pending-approvals');
    return response.data;
  }
};

export const dashboardAPI = {
  getStats: async (firmId?: number): Promise<DashboardStats> => {
    // MULTI-FIRM SUPPORT: Add optional firm_id query parameter
    const params = firmId ? { firm_id: firmId } : {};
    const response = await api.get('/dashboard/stats', { params });
    return response.data;
  },
};

// Decorations interfaces
export interface DecorationTask {
  id: number;
  location_id: number;
  location_name: string;
  location_address: string;
  reservation_id?: number;
  assigned_to: number;
  assigned_to_name: string;
  created_by: number;
  created_by_name: string;
  task_type: 'installation' | 'removal' | 'maintenance' | 'monitoring';
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
  scheduled_date?: string;
  start_time?: string;
  end_time?: string;
  estimated_duration?: number;
  actual_duration?: number;
  production_cost: number;
  materials_needed?: string;
  special_requirements?: string;
  weather_conditions?: string;
  access_instructions?: string;
  safety_notes?: string;
  completion_notes?: string;
  client_feedback?: string;
  internal_notes?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  photos_count: number;
  photos?: DecorationPhoto[];
}

export interface DecorationPhoto {
  id: number;
  task_id: number;
  photo_type: 'before' | 'during' | 'after' | 'monitoring' | 'issue' | 'completion';
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  description?: string;
  uploaded_by: number;
  uploaded_by_name: string;
  upload_timestamp: string;
  is_primary: boolean;
  gps_latitude?: number;
  gps_longitude?: number;
  metadata?: any;
}

export interface CreateDecorationTask {
  location_id: number;
  reservation_id?: number;
  assigned_to: number;
  task_type?: 'installation' | 'removal' | 'maintenance' | 'monitoring';
  title: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  scheduled_date?: string;
  start_time?: string;
  end_time?: string;
  estimated_duration?: number;
  production_cost?: number;
  materials_needed?: string;
  special_requirements?: string;
  access_instructions?: string;
  safety_notes?: string;
}

export interface UpdateDecorationTask {
  location_id?: number;
  assigned_to?: number;
  task_type?: 'installation' | 'removal' | 'maintenance' | 'monitoring';
  title?: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  status?: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
  scheduled_date?: string;
  start_time?: string;
  end_time?: string;
  estimated_duration?: number;
  actual_duration?: number;
  production_cost?: number;
  materials_needed?: string;
  special_requirements?: string;
  access_instructions?: string;
  safety_notes?: string;
  completion_notes?: string;
  internal_notes?: string;
  weather_conditions?: string;
}

// Decoration Tasks API
export const decorationTasksAPI = {
  // Get all decoration tasks
  getAll: async (): Promise<DecorationTask[]> => {
    const response = await api.get('/decorations-tasks');
    return response.data;
  },

  // Get specific decoration task
  getById: async (id: number): Promise<DecorationTask> => {
    const response = await api.get(`/decorations-tasks/${id}`);
    return response.data;
  },

  // Create decoration task
  create: async (task: CreateDecorationTask): Promise<{ success: boolean; id: number }> => {
    const response = await api.post('/decorations-tasks', task);
    return response.data;
  },

  // Update decoration task
  update: async (id: number, task: UpdateDecorationTask): Promise<{ success: boolean }> => {
    const response = await api.put(`/decorations-tasks/${id}`, task);
    return response.data;
  },

  // Delete decoration task
  delete: async (id: number): Promise<{ success: boolean }> => {
    const response = await api.delete(`/decorations-tasks/${id}`);
    return response.data;
  },

  // Upload photo for task
  uploadPhoto: async (
    taskId: number, 
    photo: File, 
    photoType: 'before' | 'during' | 'after' | 'monitoring' | 'issue' | 'completion',
    description?: string
  ): Promise<{ success: boolean; photo_id: number; filename: string; file_path: string }> => {
    const formData = new FormData();
    formData.append('photo', photo);
    formData.append('photo_type', photoType);
    if (description) {
      formData.append('description', description);
    }

    const response = await api.post(`/decorations-tasks/${taskId}/upload-photo`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Get photos for task
  getPhotos: async (taskId: number): Promise<DecorationPhoto[]> => {
    const response = await api.get(`/decorations-tasks/${taskId}/photos`);
    return response.data;
  },
};

// Document interfaces
export interface ClientDocument {
  id: number;
  name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  document_type: 'contract' | 'annex' | 'other';
  upload_date: string;
  uploaded_by: number;
  uploaded_by_name?: string;
  description?: string;
  url: string;
}

// Documents API
export const documentsAPI = {
  // Get documents for a client
  getClientDocuments: async (clientId: number): Promise<ClientDocument[]> => {
    if (!clientId || clientId <= 0) {
      throw new Error('Invalid client ID provided');
    }
    
    const response = await api.get('/documents', {
      params: { client_id: clientId }
    });
    return response.data;
  },

  // Upload document
  uploadDocument: async (
    clientId: number, 
    file: File, 
    documentType: 'contract' | 'annex' | 'other' = 'contract',
    description?: string
  ): Promise<{ success: boolean; id: number; message: string; document: ClientDocument }> => {
    if (!clientId || clientId <= 0) {
      throw new Error('Invalid client ID provided');
    }
    
    if (!file) {
      throw new Error('No file provided');
    }
    
    const formData = new FormData();
    formData.append('document', file);
    formData.append('client_id', clientId.toString());
    formData.append('document_type', documentType);
    if (description) {
      formData.append('description', description);
    }

    const response = await api.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Download document
  downloadDocument: async (documentId: number): Promise<void> => {
    const response = await api.get(`/documents/${documentId}/download`, {
      responseType: 'blob'
    });
    
    // Create blob link and trigger download
    const blob = new Blob([response.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `document_${documentId}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Delete document
  deleteDocument: async (documentId: number): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete(`/documents/${documentId}`);
    return response.data;
  },
};

// Location Groups API
export interface LocationGroup {
  id?: number;
  name: string;
  description?: string;
  color?: string;
  location_count: number;
  first_location_id?: number;
  created_at?: string;
  updated_at?: string;
}

export interface LocationGroupDetails extends LocationGroup {
  locations: Location[];
}

export const locationGroupsAPI = {
  // Get all location groups
  getAll: async (): Promise<LocationGroup[]> => {
    const response = await api.get('/location-groups');
    return response.data;
  },

  // Create a new location group
  create: async (name: string): Promise<LocationGroup> => {
    const response = await api.post('/location-groups', { name });
    return response.data;
  },

  // Get group details with locations
  getDetails: async (groupName: string): Promise<LocationGroupDetails> => {
    const encodedName = encodeURIComponent(groupName);
    const response = await api.get(`/location-groups/${encodedName}`);
    return response.data;
  },

  // Delete a group (removes grup field from all locations)
  delete: async (groupName: string): Promise<{ message: string; affected_locations: number }> => {
    const encodedName = encodeURIComponent(groupName);
    const response = await api.delete(`/location-groups/${encodedName}`);
    return response.data;
  },

  // Add locations to a group
  addMembers: async (groupName: string, locationIds: number[]): Promise<{ message: string; affected_locations: number }> => {
    const encodedName = encodeURIComponent(groupName);
    const response = await api.post(`/location-groups/${encodedName}/members`, { location_ids: locationIds });
    return response.data;
  },

  // Remove locations from a group
  removeMembers: async (groupName: string, locationIds: number[]): Promise<{ message: string; affected_locations: number }> => {
    const encodedName = encodeURIComponent(groupName);
    const response = await api.delete(`/location-groups/${encodedName}/members`, { data: { location_ids: locationIds } });
    return response.data;
  },
};

export default api; 