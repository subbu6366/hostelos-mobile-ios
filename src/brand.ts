import Constants from 'expo-constants';

/** Product name, read from app.config.js so iOS, Android and in-app text always match. */
export const APP_NAME: string = Constants.expoConfig?.name || 'GenStayX';
