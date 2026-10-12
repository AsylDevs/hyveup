import { jest } from '@jest/globals';

// AsyncStorage has no native module in Jest; use the in-memory mock it ships with.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
