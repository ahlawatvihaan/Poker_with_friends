declare const process: {
  env: {
    EXPO_PUBLIC_TERMS_URL?: string;
    EXPO_PUBLIC_PRIVACY_URL?: string;
  };
};

export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? '';
export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';
