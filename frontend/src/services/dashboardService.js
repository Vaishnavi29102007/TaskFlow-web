import api from './api';

export const dashboardService = {
  async getStats() {
    const { data } = await api.get('/dashboard/stats');
    return data;
  },
  async getActivities() {
    const { data } = await api.get('/dashboard/activities');
    return data;
  },
};
