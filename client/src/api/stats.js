import { apiRequest } from './client.js';

export const statsApi = {
  get: () => apiRequest('/stats'),
};
