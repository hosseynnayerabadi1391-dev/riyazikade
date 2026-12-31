import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ir.mathkade.app',
  appName: 'ریاضی‌کده',
  webDir: 'dist',
  android: {
    backgroundColor: '#060a15',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
