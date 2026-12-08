
const IS_PROD = process.env.APP_ENV === 'production';

module.exports = {
  expo: {
    name: 'HostelOS',
    slug: 'hostelos-mobile',
    scheme: 'hostelos',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',

    ios: {
      bundleIdentifier: 'com.genignite.hostelos',
      supportsTablet: true,
      infoPlist: {
        NSCameraUsageDescription:
          'HostelOS uses the camera to scan QR passes at the gate and to capture student photos and ID proofs during admission.',
        NSPhotoLibraryUsageDescription:
          'HostelOS lets you choose a hostel logo or ID document image from your photos.',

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
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#f07a14',
      },
      permissions: ['CAMERA'],
    },

    plugins: [
      'expo-secure-store',

      [
        'expo-splash-screen',
        {
          image: './assets/splash-icon.png',
          imageWidth: 200,
          backgroundColor: '#b9500a',
        },
      ],

      [
        'expo-camera',
        {
          cameraPermission:
            'HostelOS uses the camera to scan QR passes at the gate and to capture student photos and ID proofs during admission.',
        },
      ],

      [
        'expo-image-picker',
        {
          photosPermission: 'HostelOS lets you choose a hostel logo or ID document image from your photos.',
          cameraPermission: 'HostelOS uses the camera to capture student photos and ID proofs during admission.',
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
