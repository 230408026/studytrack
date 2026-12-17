import { apiRequest } from './client.js';

function toQueryString(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, value);
    }
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const tasksApi = {
  list: (filters) => apiRequest(`/tasks${toQueryString(filters)}`).then((data) => data.tasks),
  get: (id) => apiRequest(`/tasks/${id}`).then((data) => data.task),
  create: (payload) =>
    apiRequest('/tasks', { method: 'POST', body: payload }).then((data) => data.task),
  update: (id, payload) =>
    apiRequest(`/tasks/${id}`, { method: 'PUT', body: payload }).then((data) => data.task),
  setStatus: (id, status) =>
    apiRequest(`/tasks/${id}/status`, { method: 'PATCH', body: { status } }).then(
      (data) => data.task
    ),
  remove: (id) => apiRequest(`/tasks/${id}`, { method: 'DELETE' }),
};
