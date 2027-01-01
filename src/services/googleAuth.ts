import { GOOGLE_DRIVE_SCOPE } from '../config';

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  scope?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClientError {
  type?: string;
  message?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: GoogleTokenClientError) => void;
  }) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleOAuth2;
      };
    };
  }
}

export interface AccessTokenResult {
  accessToken: string;
  expiresAt: number;
}

export function waitForGsi(timeoutMs = 10000): Promise<void> {
  if (typeof window !== 'undefined' && window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const start = Date.now();
    const interval = window.setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        window.clearInterval(interval);
        resolve();
        return;
      }
      if (Date.now() - start >= timeoutMs) {
        window.clearInterval(interval);
        reject(
          new Error(
            'Google Sign-In script could not be loaded. Check your connection or ad blocker and try again.'
          )
        );
      }
    }, 100);
  });
}

export async function requestDriveAccessToken(
  clientId: string,
  prompt: '' | 'select_account' | 'consent' = ''
): Promise<AccessTokenResult> {
  await waitForGsi();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services is unavailable.');
  }

  return new Promise<AccessTokenResult>((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_DRIVE_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description ||
                response.error ||
                'Google authorization was not completed.'
            )
          );
          return;
        }
        const expiresInSec = Number(response.expires_in ?? 3600);
        resolve({
          accessToken: response.access_token,
          expiresAt: Date.now() + Math.max(60, expiresInSec - 60) * 1000,
        });
      },
      error_callback: (err) => {
        if (err.type === 'popup_closed') {
          reject(new Error('Sign-in popup was closed before completing.'));
          return;
        }
        if (err.type === 'popup_failed_to_open') {
          reject(
            new Error(
              'Sign-in popup was blocked by the browser. Please allow popups for this site.'
            )
          );
          return;
        }
        reject(new Error(err.message || 'Google sign-in failed.'));
      },
    });

    tokenClient.requestAccessToken({ prompt });
  });
}
