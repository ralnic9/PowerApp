import React, { useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { BrowserRouter as Router, Routes, Route, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PermissionsProvider } from './contexts/PermissionsContext';
import Login from './components/Login';
import Layout from './components/Layout';
import Locations from './components/Locations';
import Reservations from './components/Reservations';
import Clients from './components/Clients';
import Firms from './components/Firms';
import Decorations from './components/Decorations';
import Dashboard from './components/Dashboard';
import Invoices from './components/Invoices';
import ReceivedInvoices from './components/ReceivedInvoices';
import UserManagement from './components/UserManagement';
import Approvals from './components/Approvals';
import DecorationTasks from './components/DecorationTasks';
import LocationPresentation from './components/LocationPresentation';
import { Box, GlobalStyles, CircularProgress, Typography } from '@mui/material';

// Temă ultra-modernă cu glassmorphism și animații
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#667eea',
      light: '#8fa5f3',
      dark: '#4f5ba3',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#764ba2',
      light: '#9a7bb5',
      dark: '#523472',
      contrastText: '#ffffff',
    },
    background: {
      default: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      paper: 'rgba(255, 255, 255, 0.9)',
    },
    text: {
      primary: '#1a202c',
      secondary: '#4a5568',
    },
    success: {
      main: '#48bb78',
      light: '#68d391',
      dark: '#38a169',
    },
    error: {
      main: '#f56565',
      light: '#fc8181',
      dark: '#e53e3e',
    },
    warning: {
      main: '#ed8936',
      light: '#f6ad55',
      dark: '#dd6b20',
    },
    info: {
      main: '#4299e1',
      light: '#63b3ed',
      dark: '#3182ce',
    },
  },
  typography: {
    fontFamily: '"Inter", "SF Pro Display", "Helvetica Neue", "Arial", sans-serif',
    h1: {
      fontWeight: 800,
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
    },
    h2: {
      fontWeight: 700,
      letterSpacing: '-0.01em',
      lineHeight: 1.3,
    },
    h3: {
      fontWeight: 700,
      letterSpacing: '-0.01em',
      lineHeight: 1.4,
    },
    h4: {
      fontWeight: 600,
      letterSpacing: '-0.005em',
      lineHeight: 1.4,
    },
    h5: {
      fontWeight: 600,
      lineHeight: 1.5,
    },
    h6: {
      fontWeight: 600,
      lineHeight: 1.5,
    },
    body1: {
      fontWeight: 400,
      lineHeight: 1.6,
    },
    body2: {
      fontWeight: 400,
      lineHeight: 1.5,
    },
    button: {
      fontWeight: 600,
      letterSpacing: '0.02em',
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 20,
  },
  shadows: [
    'none',
    '0px 2px 4px rgba(0,0,0,0.05)',
    '0px 4px 8px rgba(0,0,0,0.1)',
    '0px 8px 16px rgba(0,0,0,0.1)',
    '0px 12px 24px rgba(0,0,0,0.15)',
    '0px 16px 32px rgba(0,0,0,0.15)',
    '0px 20px 40px rgba(0,0,0,0.2)',
    '0px 24px 48px rgba(0,0,0,0.2)',
    '0px 32px 64px rgba(0,0,0,0.25)',
    '0px 40px 80px rgba(0,0,0,0.3)',
    // Extended shadows for glassmorphism
    '0px 8px 32px rgba(102, 126, 234, 0.15)',
    '0px 12px 40px rgba(102, 126, 234, 0.2)',
    '0px 16px 48px rgba(102, 126, 234, 0.25)',
    '0px 20px 56px rgba(102, 126, 234, 0.3)',
    '0px 24px 64px rgba(102, 126, 234, 0.35)',
    '0px 32px 80px rgba(102, 126, 234, 0.4)',
    '0px 40px 96px rgba(102, 126, 234, 0.45)',
    '0px 48px 112px rgba(102, 126, 234, 0.5)',
    '0px 56px 128px rgba(102, 126, 234, 0.55)',
    '0px 64px 144px rgba(102, 126, 234, 0.6)',
    '0px 72px 160px rgba(102, 126, 234, 0.65)',
    '0px 80px 176px rgba(102, 126, 234, 0.7)',
    '0px 88px 192px rgba(102, 126, 234, 0.75)',
    '0px 96px 208px rgba(102, 126, 234, 0.8)',
    '0px 104px 224px rgba(102, 126, 234, 0.85)',
  ],
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          minHeight: '100vh',
          overflow: 'auto',
        },
        '*': {
          '&::-webkit-scrollbar': {
            width: '8px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '10px',
          },
          '&::-webkit-scrollbar-thumb': {
            background: 'rgba(255, 255, 255, 0.3)',
            borderRadius: '10px',
            '&:hover': {
              background: 'rgba(255, 255, 255, 0.5)',
            },
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          padding: '12px 24px',
          fontWeight: 600,
          fontSize: '0.95rem',
          letterSpacing: '0.02em',
          textTransform: 'none',
          transition: 'transform 0.15s ease-out, box-shadow 0.15s ease-out',
          willChange: 'transform',
          '&:hover': {
            transform: 'translateY(-1px)',
            boxShadow: '0 4px 15px rgba(0, 0, 0, 0.15)',
          },
        },
        contained: {
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
          '&:hover': {
            background: 'linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)',
            boxShadow: '0 8px 25px rgba(102, 126, 234, 0.6)',
          },
        },
        outlined: {
          borderWidth: '2px',
          borderColor: 'rgba(102, 126, 234, 0.5)',
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(10px)',
          '&:hover': {
            borderWidth: '2px',
            borderColor: '#667eea',
            backgroundColor: 'rgba(102, 126, 234, 0.1)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 24,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          transition: 'transform 0.15s ease-out, box-shadow 0.15s ease-out',
          willChange: 'transform',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
        },
        elevation1: {
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        },
        elevation2: {
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12)',
        },
        elevation3: {
          boxShadow: '0 12px 40px rgba(0, 0, 0, 0.15)',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          fontWeight: 600,
          backdropFilter: 'blur(10px)',
        },
        colorSuccess: {
          background: 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)',
          color: 'white',
          boxShadow: '0 4px 15px rgba(72, 187, 120, 0.4)',
        },
        colorError: {
          background: 'linear-gradient(135deg, #f56565 0%, #e53e3e 100%)',
          color: 'white',
          boxShadow: '0 4px 15px rgba(245, 101, 101, 0.4)',
        },
        colorWarning: {
          background: 'linear-gradient(135deg, #ed8936 0%, #dd6b20 100%)',
          color: 'white',
          boxShadow: '0 4px 15px rgba(237, 137, 54, 0.4)',
        },
      },
    },
    MuiFab: {
      styleOverrides: {
        root: {
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          boxShadow: '0 8px 32px rgba(102, 126, 234, 0.4)',
          transition: 'transform 0.15s ease-out, box-shadow 0.15s ease-out',
          willChange: 'transform',
          '&:hover': {
            transform: 'scale(1.02)',
            boxShadow: '0 10px 35px rgba(102, 126, 234, 0.5)',
          },
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          borderRadius: 20,
          overflow: 'hidden',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: 'background 0.15s ease-out',
          '&:hover': {
            background: 'rgba(102, 126, 234, 0.05)',
          },
        },
      },
    },
  },
});

// Global Styles pentru animații și efecte avansate
const globalStyles = (
  <GlobalStyles
    styles={{
      '@keyframes float': {
        '0%, 100%': {
          transform: 'translate3d(0, 0, 0)',
        },
        '50%': {
          transform: 'translate3d(0, -3px, 0)',
        },
      },
      '@keyframes slideInUp': {
        '0%': {
          opacity: 0,
          transform: 'translate3d(0, 15px, 0)',
        },
        '100%': {
          opacity: 1,
          transform: 'translate3d(0, 0, 0)',
        },
      },
      '@keyframes fadeInScale': {
        '0%': {
          opacity: 0,
          transform: 'scale(0.99)',
        },
        '100%': {
          opacity: 1,
          transform: 'scale(1)',
        },
      },
      '@keyframes shimmer': {
        '0%': {
          backgroundPosition: '-100% 0',
        },
        '100%': {
          backgroundPosition: '100% 0',
        },
      },
      '.animated-background': {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        overflow: 'hidden',
        zIndex: -1,
        willChange: 'transform',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: '-50%',
          left: '-50%',
          width: '200%',
          height: '200%',
          background: `
            radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.03) 0%, transparent 50%),
            radial-gradient(circle at 80% 80%, rgba(255, 255, 255, 0.03) 0%, transparent 50%)
          `,
          animation: 'float 40s ease-in-out infinite',
          willChange: 'transform',
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `
            linear-gradient(45deg, transparent 40%, rgba(255, 255, 255, 0.01) 50%, transparent 60%)
          `,
          backgroundSize: '150px 150px',
          animation: 'shimmer 30s linear infinite',
          willChange: 'background-position',
        },
      },
      '.glassmorphism': {
        background: 'rgba(255, 255, 255, 0.25)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.18)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
      },
      '.glassmorphism-strong': {
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(40px)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 25px 60px rgba(0, 0, 0, 0.15)',
      },
    }}
  />
);

// Componentă pentru pagina de prezentare (fără autentificare)
const PresentationPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  
  if (!token) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <Box sx={{ textAlign: 'center', color: 'white' }}>
          <Typography variant="h4" gutterBottom>
            Link invalid
          </Typography>
          <Typography variant="body1">
            Link-ul de prezentare este invalid sau a expirat.
          </Typography>
        </Box>
      </Box>
    );
  }

  return <LocationPresentation token={token} />;
};

const AppContent: React.FC = () => {
  const { user, loading, initialized } = useAuth();
  const [activeTab, setActiveTab] = useState('locations');

  // Show loading spinner while checking authentication
  if (!initialized || loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <CircularProgress size={60} sx={{ color: 'white' }} />
      </Box>
    );
  }

  if (!user) {
    return <Login />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'locations':
        return <Locations />;
      case 'reservations':
        return <Reservations />;
      case 'clients':
        return <Clients />;
      case 'firms':
        return <Firms />;
      case 'decorations':
        return <Decorations />;
      case 'invoices':
        return <Invoices />;
      case 'received-invoices':
        return <ReceivedInvoices />;
      case 'user-management':
        return <UserManagement />;
      case 'approvals':
        return <Approvals />;
      case 'decoration-tasks':
        return <DecorationTasks />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <>
      <div className="animated-background" />
      <Layout activeTab={activeTab} onTabChange={setActiveTab}>
        {renderContent()}
      </Layout>
    </>
  );
};

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {globalStyles}
      <Router>
        <Routes>
          <Route path="/presentation/:token" element={<PresentationPage />} />
          <Route path="*" element={
            <AuthProvider>
              <PermissionsProvider>
                <AppContent />
              </PermissionsProvider>
            </AuthProvider>
          } />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
