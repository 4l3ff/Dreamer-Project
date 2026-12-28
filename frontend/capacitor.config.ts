import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dreamer.app',
  appName: 'Dreamer',
  webDir: 'dist-web',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_dreamer',
      presentationOptions: ['sound', 'banner', 'list'],
    },
  },
};

export default config;
