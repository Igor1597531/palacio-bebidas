import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.palaciobebidas.web',
  appName: 'Palácio Bebidas',
  webDir: 'dist',
  backgroundColor: '#050505',
  server: {
    androidScheme: 'https',
  },
};

export default config;
