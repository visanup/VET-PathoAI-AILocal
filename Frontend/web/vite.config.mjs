import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const proxyTarget = process.env.VITE_DEV_PROXY_TARGET || 'http://localhost:3001';

export default defineConfig({
  cacheDir: '.vite-cache',
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      '@azure/msal-browser',
      '@azure/msal-react',
      '@mui/material',
      'react-router-dom',
      'react-dropzone',
      'recharts',
      'lucide-react',
    ],
  },
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api/v1': {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  },
});
