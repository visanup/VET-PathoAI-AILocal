import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#4d8500',
      light: '#f4f9e7',
      dark: '#3e6a00',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#6b7280',
      light: '#ecfeff',
      dark: '#51289e',
      contrastText: '#ffffff',
    },
    background: {
      default: '#f9fafb',
      paper: '#ffffff',
    },
    text: {
      primary: '#111827',
      secondary: '#6b7280',
    },
    error: {
      main: '#ba1a1a',
    },
    divider: 'rgba(17, 24, 39, 0.08)',
  },
  typography: {
    fontFamily: '"Inter", sans-serif',
    h1: { fontFamily: '"Manrope", sans-serif', fontWeight: 700, letterSpacing: '-0.02em' },
    h2: { fontFamily: '"Manrope", sans-serif', fontWeight: 700, letterSpacing: '-0.01em' },
    h3: { fontFamily: '"Manrope", sans-serif', fontWeight: 600 },
    h4: { fontFamily: '"Manrope", sans-serif', fontWeight: 600 },
    h5: { fontFamily: '"Manrope", sans-serif', fontWeight: 600 },
    h6: { fontFamily: '"Manrope", sans-serif', fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#f9fafb',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '8px 24px',
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
        },
        containedPrimary: {
          backgroundColor: '#4d8500',
          '&:hover': {
            backgroundColor: '#3e6a00',
          },
        },
        containedSecondary: {
          backgroundColor: '#ecfeff',
          color: '#0891b2',
          '&:hover': {
            backgroundColor: '#d5f5f8',
          },
        },
        contained: {
          '&.Mui-disabled': {
            backgroundColor: '#c2c2c2',
            color: '#5e5e5e',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          border: 'none', // No borders
          backgroundColor: '#ffffff', // Level 2: Surface container lowest
          borderRadius: 12,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
        },
        elevation1: {
          backgroundColor: '#f8fafc', // Level 1: Surface container low
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: '1px solid #e5e7eb', // Ghost border
        },
        head: {
          color: '#6b7280',
          fontWeight: 600,
          textTransform: 'uppercase',
          fontSize: '0.75rem',
          letterSpacing: '0.05em',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 999, // Bead look
        },
        colorSuccess: {
          backgroundColor: '#f4f9e7',
          color: '#4d8500',
        },
        colorError: {
          backgroundColor: '#ffedf6',
          color: '#d43f87',
        },
      },
    },
  },
});

export default theme;
