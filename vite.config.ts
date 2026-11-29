import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Version 2 is published below the repository project path on GitHub Pages.
// Keeping this path explicit prevents assets from resolving against the
// repository root or the production Fiction Streams domain.
export default defineConfig({
  plugins: [react()],
  base: '/fictionstreams-70e64178/Version-2_Siddharth/',
});
