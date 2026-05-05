import { type Configuration, LogLevel } from '@azure/msal-browser';

const redirectUri =
  import.meta.env.VITE_AZURE_REDIRECT_URI || `${window.location.origin}/`;
const postLogoutRedirectUri =
  import.meta.env.VITE_AZURE_POST_LOGOUT_REDIRECT_URI || `${window.location.origin}/auth/login`;

export const msalConfig: Configuration = {
  auth: {
    clientId: import.meta.env.VITE_AZURE_CLIENT_ID || 'your-client-id',
    authority:
      import.meta.env.VITE_AZURE_AUTHORITY ||
      'https://login.microsoftonline.com/your-tenant-id',
    redirectUri,
    postLogoutRedirectUri,
  },
  cache: {
    cacheLocation: 'sessionStorage',
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) {
          return;
        }

        switch (level) {
          case LogLevel.Error:
            console.error(message);
            return;
          case LogLevel.Info:
            console.info(message);
            return;
          case LogLevel.Verbose:
            console.debug(message);
            return;
          case LogLevel.Warning:
            console.warn(message);
            return;
          default:
            return;
        }
      },
    },
  },
};

const apiScopes = (import.meta.env.VITE_API_SCOPES || '')
  .split(',')
  .map((scope: string) => scope.trim())
  .filter(Boolean);

export const loginRequest = {
  scopes: Array.from(new Set(['User.Read', 'email', 'profile', 'openid', ...apiScopes])),
};

export const apiTokenRequest = {
  scopes: apiScopes,
};
