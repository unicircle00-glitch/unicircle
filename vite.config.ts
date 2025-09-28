import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    cssCodeSplit: true, // Enable CSS code splitting to reduce render blocking
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Core React libraries - always needed
          if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
            return 'vendor';
          }
          
          // Supabase - backend functionality
          if (id.includes('@supabase/supabase-js')) {
            return 'supabase';
          }
          
          // Form handling - only for pages with forms
          if (id.includes('react-hook-form') || id.includes('@hookform/resolvers') || id.includes('zod')) {
            return 'forms';
          }
          
          // Maps functionality - only for location-based features
          if (id.includes('@googlemaps/') || id.includes('google')) {
            return 'maps';
          }
          
          // Charts and data visualization
          if (id.includes('recharts') || id.includes('date-fns')) {
            return 'charts';
          }
          
          // Core UI components that are used everywhere
          if (id.includes('@radix-ui/react-toast') || id.includes('@radix-ui/react-tooltip') || 
              id.includes('@radix-ui/react-slot') || id.includes('lucide-react')) {
            return 'ui-core';
          }
          
          // Advanced UI components - dialogs, popovers, selects, etc.
          if (id.includes('@radix-ui/')) {
            return 'ui-advanced';
          }
          
          // Query and state management
          if (id.includes('@tanstack/react-query')) {
            return 'query';
          }
          
          // Utilities and smaller libraries
          if (id.includes('clsx') || id.includes('tailwind-merge') || id.includes('class-variance-authority')) {
            return 'utils';
          }
        },
        assetFileNames: (assetInfo) => {
          if (!assetInfo.name) return `assets/[name]-[hash][extname]`;
          const info = assetInfo.name.split('.');
          const ext = info[info.length - 1];
          if (/\.(png|jpe?g|svg|gif|tiff|bmp|ico)$/i.test(assetInfo.name)) {
            return `assets/images/[name]-[hash][extname]`;
          }
          if (/\.(css)$/i.test(assetInfo.name)) {
            return `assets/css/[name]-[hash][extname]`;
          }
          return `assets/[name]-[hash][extname]`;
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
      },
    },
  },
}));
