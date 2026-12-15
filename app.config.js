
const fs = require('fs');
const path = require('path');

const IS_PROD = process.env.APP_ENV === 'production';

// Single source of the product name (the app reads it back through src/brand.ts).
const APP_NAME = process.env.EXPO_PUBLIC_APP_NAME || 'GenStayX';

// Keeps your own artwork when present, otherwise uses the bundled GenStayX logo.
const asset = (file, fallback) => (fs.existsSync(path.join(__dirname, file)) ? file : fallback);

module.exports = {
  expo: {
    name: APP_NAME,
    slug: 'hostelos-mobile',
    scheme: 'hostelos',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/brand/app-icon.png',
    userInterfaceStyle: 'light',
    backgroundColor: '#081130',

    ios: {
      bundleIdentifier: 'com.genignite.hostelos',
      icon: './assets/brand/app-icon.png',
      supportsTablet: true,
      infoPlist: {
        NSCameraUsageDescription:
          `${APP_NAME} uses the camera to scan QR passes at the gate and to capture student photos and ID proofs during admission.`,
        NSPhotoLibraryUsageDescription:
          `${APP_NAME} lets you choose a hostel logo or ID document image from your photos.`,

        ...(IS_PROD
          ? {}
          : {
              NSAppTransportSecurity: {
                NSAllowsArbitraryLoads: true,
              },
            }),
      },
    },

    android: {
      package: 'com.genignite.hostelos',
      adaptiveIcon: {
        foregroundImage: asset('./assets/adaptive-icon.png', './assets/brand/adaptive-icon.png'),
        backgroundColor: '#081130',
        monochromeImage: asset('./assets/adaptive-icon-monochrome.png', './assets/brand/adaptive-icon-monochrome.png'),
      },
      permissions: ['CAMERA'],
    },

    web: {
      favicon: './assets/favicon.png',
      backgroundColor: '#081130',
    },

    plugins: [
      'expo-secure-store',

      [
        'expo-splash-screen',
        {
          image: asset('./assets/splash-icon.png', './assets/brand/splash-icon.png'),
          imageWidth: 240,
          backgroundColor: '#081130',
          // Android 12+ crops the splash icon to a circle, which cut the wordmark in half.
          // The mark-only image fits inside that circle; iOS keeps the full logo.
          android: {
            image: asset('./assets/splash-icon-android.png', './assets/brand/splash-icon-android.png'),
            imageWidth: 240,
            backgroundColor: '#081130',
          },
        },
      ],

      [
        'expo-camera',
        {
          cameraPermission:
            `${APP_NAME} uses the camera to scan QR passes at the gate and to capture student photos and ID proofs during admission.`,
        },
      ],

      [
        'expo-image-picker',
        {
          photosPermission: `${APP_NAME} lets you choose a hostel logo or ID document image from your photos.`,
          cameraPermission: `${APP_NAME} uses the camera to capture student photos and ID proofs during admission.`,
        },
      ],

      [
        'expo-build-properties',
        {
          android: {
            usesCleartextTraffic: !IS_PROD,
          },
        },
      ],
    ],

    extra: {
      apiUrl:
        process.env.EXPO_PUBLIC_API_URL ||
        'https://api-hostelos.genignitetechnologies.in',

      eas: {
        projectId: '58e13bca-dd44-4ffa-b8e7-1ca919235725',
      },
    },
  },
};
