// Une application distribuée doit parler à un serveur en https. Le http reste permis tant que
// EXPO_PUBLIC_API_URL n'est pas une adresse https (essais, serveur local d'une école).
const https = (process.env.EXPO_PUBLIC_API_URL ?? '').startsWith('https://');

module.exports = {
  expo: {
    name: 'NANYA SCHOOL',
    slug: 'nanya-school',
    scheme: 'nanyaschool',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'light',
    icon: './assets/images/icon.png',
    ios: { bundleIdentifier: 'com.nanya.school', supportsTablet: true, infoPlist: https ? {} : { NSAppTransportSecurity: { NSAllowsArbitraryLoads: true } } },
    android: {
      package: 'com.nanya.school',
      versionCode: 1,
      // Les données de l'élève ne partent pas dans la sauvegarde Google du téléphone.
      allowBackup: false,
      adaptiveIcon: { foregroundImage: './assets/images/adaptive-icon.png', backgroundColor: '#ffffff' },
    },
    web: { bundler: 'metro', output: 'single', favicon: './assets/images/icon.png' },
    plugins: [
      'expo-router',
      'expo-secure-store',
      'expo-font',
      ['expo-splash-screen', { image: './assets/images/logo.png', imageWidth: 180, backgroundColor: '#ffffff' }],
      ['expo-build-properties', { android: { usesCleartextTraffic: !https } }],
      './plugins/stockage',
    ],
  },
};
