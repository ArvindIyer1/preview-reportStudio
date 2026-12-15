import { createTheme } from '@mui/material/styles'

export function createAppTheme(mode = 'light') {
  const dark = mode === 'dark'
  return createTheme({
    palette: {
      mode,
      primary: { main: '#2065D1' },
      text: { primary: dark ? '#F8FAFC' : '#263445', secondary: dark ? '#94A3B8' : '#64748B' },
      heading: { main: dark ? '#F8FAFC' : '#111827' },
      divider: dark ? '#374151' : '#E5EAF2',
      background: { default: dark ? '#171B20' : '#F3F7FD', paper: dark ? '#20252C' : '#FFFFFF' },
    },
    typography: {
      fontFamily: "'Public Sans', 'Montserrat', sans-serif",
      h1: { color: dark ? '#F8FAFC' : '#111827' },
      h2: { color: dark ? '#F8FAFC' : '#111827' },
      h3: { color: dark ? '#F8FAFC' : '#111827' },
    },
    components: {
      MuiButton: { styleOverrides: { root: { textTransform: 'none', minWidth: 0, fontFamily: "'Public Sans', 'Montserrat', sans-serif" } } },
      MuiIconButton: { styleOverrides: { root: { color: dark ? '#94A3B8' : '#627187' } } },
      MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 6, backgroundColor: dark ? '#252B33' : '#FFFFFF', fontSize: 14 }, notchedOutline: { borderColor: dark ? '#4B5563' : '#CFD8E4' }, input: { padding: '10px 11px' }, inputMultiline: { padding: 0 } } },
      MuiMenu: { styleOverrides: { paper: { border: `1px solid ${dark ? '#374151' : '#E5EAF2'}`, boxShadow: '0 8px 24px #17243a18' } } },
      MuiMenuItem: { styleOverrides: { root: { fontSize: 13, minHeight: 36 } } },
      MuiToggleButton: { styleOverrides: { root: { textTransform: 'none' } } },
    },
  })
}
