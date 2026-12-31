import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

// Optional filters are represented by empty form controls in the UI. Do not
// send those values to the API: an empty string is still a value to Zod and
// fails validation for enum and ObjectId query fields.
export const compactParams = (params = {}) => Object.fromEntries(
  Object.entries(params).flatMap(([key, value]) => {
    if (value === undefined || value === null) return [];
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed ? [[key, trimmed]] : [];
    }
    return [[key, value]];
  }),
);

api.interceptors.request.use((config) => {
  if (config.params) config.params = compactParams(config.params);
  return config;
});

export const unwrap = (response) => response.data?.data ?? response.data;

export const getApiError = (error) => {
  const validationErrors = error?.response?.data?.errors;
  if (Array.isArray(validationErrors) && validationErrors.length) {
    return validationErrors.map((entry) => entry.message || entry).join(', ');
  }
  return error?.response?.data?.message || error?.message || 'Something went wrong. Please try again.';
};

