// Google Maps key for the Android app (react-native-maps uses Google Maps there).
// app.json can't read environment variables, so the key comes from the EAS environment variable
// GOOGLE_MAPS_ANDROID_API_KEY (environments "production" and "preview", visibility "Sensitive").
// The key is restricted in Google Cloud (project HiveUp) to the Maps SDK for Android and to
// com.hyveup.app signed with the Play app signing key or the upload key. Without a key, Android
// builds crash as soon as the map opens ("API key not found").
export default ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY }],
  ],
});
