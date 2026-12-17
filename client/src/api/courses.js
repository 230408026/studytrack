import { apiRequest } from './client.js';

export const coursesApi = {
  list: () => apiRequest('/courses').then((data) => data.courses),
  create: (payload) =>
    apiRequest('/courses', { method: 'POST', body: payload }).then((data) => data.course),
  update: (id, payload) =>
    apiRequest(`/courses/${id}`, { method: 'PUT', body: payload }).then((data) => data.course),
  remove: (id) => apiRequest(`/courses/${id}`, { method: 'DELETE' }),
};
