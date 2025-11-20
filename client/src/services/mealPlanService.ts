import api from './api';
import { MealPlan, MealPlanConstraints, MealPlanOptimizationResult } from '../../../shared/types';

export const mealPlanService = {
  async getMealPlans(params?: {
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    const response = await api.get('/meal-plans', { params });
    return response.data;
  },

  async getMealPlanById(id: string) {
    const response = await api.get(`/meal-plans/${id}`);
    return response.data;
  },

  async createMealPlan(mealPlan: Partial<MealPlan>) {
    const response = await api.post('/meal-plans', mealPlan);
    return response.data;
  },

  async generateMealPlan(data: {
    startDate: string;
    endDate: string;
    constraints: MealPlanConstraints;
  }): Promise<{ success: boolean; data: MealPlanOptimizationResult }> {
    const response = await api.post('/meal-plans/generate', data);
    return response.data;
  },

  async updateMealPlan(id: string, mealPlan: Partial<MealPlan>) {
    const response = await api.put(`/meal-plans/${id}`, mealPlan);
    return response.data;
  },

  async deleteMealPlan(id: string) {
    const response = await api.delete(`/meal-plans/${id}`);
    return response.data;
  },

  async optimizeMealPlan(id: string, goal: 'cost' | 'nutrition' | 'time' | 'variety') {
    const response = await api.post(`/meal-plans/${id}/optimize`, { goal });
    return response.data;
  },

  async updateShoppingListItem(id: string, ingredientId: string, purchased: boolean) {
    const response = await api.put(`/meal-plans/${id}/shopping-list`, {
      ingredientId,
      purchased,
    });
    return response.data;
  },
};
