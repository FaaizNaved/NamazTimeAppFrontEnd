import Constants, { ExecutionEnvironment } from 'expo-constants';

export const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** The version set in app.json. */
export const appVersion = Constants.expoConfig?.version ?? '';
