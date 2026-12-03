import api, { USE_MOCK } from './api';
import { ENDPOINTS } from './endpoints';
import {
  mockGetEmployeeActivity,
  mockGetEmployeeById,
  mockGetEmployees,
} from '../mocks/mockEmployees';

export const employeeService = {
  async getEmployees(params = {}) {
    if (USE_MOCK) {
      return mockGetEmployees(params);
    }
    const { data } = await api.get(ENDPOINTS.EMPLOYEES.LIST, { params });
    return data;
  },

  async getEmployeeById(id) {
    if (USE_MOCK) {
      return mockGetEmployeeById(id);
    }
    const { data } = await api.get(ENDPOINTS.EMPLOYEES.DETAIL(id));
    return data;
  },

  async getEmployeeActivity(id) {
    if (USE_MOCK) {
      return mockGetEmployeeActivity(id);
    }
    const { data } = await api.get(ENDPOINTS.EMPLOYEES.ACTIVITY(id));
    return data;
  },
};
