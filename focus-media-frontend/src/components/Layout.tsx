import React, { useState } from 'react';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Chip,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Menu as MenuIcon,
  LocationOn,
  EventNote,
  People,
  Business,
  Palette,
  AccountCircle,
  Logout,
  Dashboard,
  Receipt,
  AccountBalance,
  Assignment,
  Build,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions, PermissionGuard } from '../contexts/PermissionsContext';
import SyncNotification from './SyncNotification';

const drawerWidth = 280;

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, onTabChange }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const { user, logout } = useAuth();
  const { hasPermission, userRole, loading: permissionsLoading } = usePermissions();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleClose();
  };

  const menuItems = [
    { 
      id: 'dashboard', 
      label: 'Dashboard', 
      icon: <Dashboard />,
      permission: 'dashboard.view'
    },
    { 
      id: 'locations', 
      label: 'Locații', 
      icon: <LocationOn />,
      permission: 'locations.view'
    },
    { 
      id: 'reservations', 
      label: 'Rezervări', 
      icon: <EventNote />,
      permission: 'reservations.view'
    },
    { 
      id: 'clients', 
      label: 'Clienți', 
      icon: <People />,
      permission: 'clients.view'
    },
    { 
      id: 'firms', 
      label: 'Firme', 
      icon: <Business />,
      permission: 'firms.view'
    },
    { 
      id: 'decorations', 
      label: 'Decorări', 
      icon: <Palette />,
      permission: 'decorations.view'
    },
    { 
      id: 'invoices', 
      label: 'Facturi Clienți', 
      icon: <Receipt />,
      permission: 'invoices.view'
    },
    { 
      id: 'received-invoices', 
      label: 'Facturi Furnizori', 
      icon: <AccountBalance />,
      permission: 'received_invoices.view'
    },
    { 
      id: 'user-management', 
      label: 'Utilizatori', 
      icon: <People />,
      permission: 'users.view'
    },
    { 
      id: 'approvals', 
      label: 'Aprobări', 
      icon: <Assignment />,
      permission: 'approvals.request'
    },
    { 
      id: 'decoration-tasks', 
      label: 'Task-uri Alpiniști', 
      icon: <Build />,
      permission: 'decorations.view'
    },
  ].filter(item => !permissionsLoading && hasPermission(item.permission));

  const drawer = (
    <Box
      sx={{
        background: 'linear-gradient(180deg, #667eea 0%, #764ba2 100%)',
        height: '100%',
        color: 'white',
      }}
    >
      <Box
        sx={{
          p: 3,
          textAlign: 'center',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <Business sx={{ fontSize: 40, mb: 1 }} />
        <Typography variant="h6" fontWeight="bold">
          Focus Media
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.8 }}>
          Management System
        </Typography>
      </Box>

      <List sx={{ pt: 2 }}>
        {menuItems.map((item) => (
          <ListItem key={item.id} disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton
              onClick={() => {
                onTabChange(item.id);
                if (isMobile) setMobileOpen(false);
              }}
              sx={{
                mx: 2,
                borderRadius: 2,
                background: activeTab === item.id ? 'rgba(255, 255, 255, 0.2)' : 'transparent',
                '&:hover': {
                  background: 'rgba(255, 255, 255, 0.1)',
                },
                transition: 'all 0.3s ease',
              }}
            >
              <ListItemIcon sx={{ color: 'white', minWidth: 40 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText 
                primary={item.label}
                primaryTypographyProps={{
                  fontWeight: activeTab === item.id ? 600 : 400,
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          color: 'text.primary',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, fontWeight: 600 }}>
            {menuItems.find(item => item.id === activeTab)?.label || 'Dashboard'}
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Chip
              icon={<AccountCircle />}
              label={permissionsLoading ? `${user?.username} (...)` : `${user?.username} (${userRole || 'N/A'})`}
              variant="outlined"
              sx={{
                borderColor: 'primary.main',
                color: 'primary.main',
                fontWeight: 500,
              }}
            />

            <IconButton
              size="large"
              aria-label="account of current user"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              onClick={handleMenu}
              color="inherit"
            >
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                }}
              >
                {user?.username.charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>

            <Menu
              id="menu-appbar"
              anchorEl={anchorEl}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              keepMounted
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              open={Boolean(anchorEl)}
              onClose={handleClose}
              sx={{
                '& .MuiPaper-root': {
                  borderRadius: 2,
                  minWidth: 180,
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12)',
                },
              }}
            >
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <Logout fontSize="small" />
                </ListItemIcon>
                <ListItemText>Deconectare</ListItemText>
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              border: 'none',
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              border: 'none',
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { md: `calc(100% - ${drawerWidth}px)` },
          background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
          minHeight: '100vh',
        }}
      >
        <Toolbar />
        {children}
        
        {/* Multi-user sync notifications */}
        <SyncNotification 
          dataTypes={['locations', 'clients', 'reservations', 'dashboard']}
        />
      </Box>
    </Box>
  );
};

export default Layout; 