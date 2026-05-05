import { useMemo } from 'react';
import axios, { AxiosHeaders, type AxiosInstance } from 'axios';
import { useMsal } from '@azure/msal-react';
import { apiTokenRequest } from '../authConfig';
import { isMockAuthMode } from '../utils/mock-auth';

export const useApiClient = (): AxiosInstance => {
  const { instance, accounts } = useMsal();
  const mockAuth = isMockAuthMode();

  return useMemo(() => {
    const client = axios.create();

    client.interceptors.request.use(async (config) => {
      if (mockAuth || apiTokenRequest.scopes.length === 0) {
        return config;
      }

      const account = accounts[0];
      if (!account) {
        return config;
      }

      const token = await instance.acquireTokenSilent({
        ...apiTokenRequest,
        account,
      });

      const headers = AxiosHeaders.from(config.headers || {});
      headers.set('Authorization', `Bearer ${token.accessToken}`);
      config.headers = headers;

      return config;
    });

    return client;
  }, [accounts, instance, mockAuth]);
};
