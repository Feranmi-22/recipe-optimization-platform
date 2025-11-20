import api from './api';
import { Recipe, OptimizationResult } from '../../../shared/types';

export const recipeService = {
  async getRecipes(params?: {
    cuisine?: string;
    difficulty?: number;
    maxTime?: number;
    dietaryTags?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const response = await api.get('/recipes', { params });
    return response.data;
  },

  async getRecipeById(id: string) {
    const response = await api.get(`/recipes/${id}`);
    return response.data;
  },

  async createRecipe(recipe: Partial<Recipe>) {
    const response = await api.post('/recipes', recipe);
    return response.data;
  },

  async updateRecipe(id: string, recipe: Partial<Recipe>) {
    const response = await api.put(`/recipes/${id}`, recipe);
    return response.data;
  },

  async deleteRecipe(id: string) {
    const response = await api.delete(`/recipes/${id}`);
    return response.data;
  },

  async optimizeRecipe(id: string, goals: {
    reduceCalories?: number;
    increaseProtein?: number;
    reduceSugar?: number;
    reduceSodium?: number;
    reduceCost?: number;
    allergenFree?: string[];
    makeVegetarian?: boolean;
    makeVegan?: boolean;
  }): Promise<{ success: boolean; data: OptimizationResult }> {
    const response = await api.post(`/recipes/${id}/optimize`, goals);
    return response.data;
  },

  async forkRecipe(id: string) {
    const response = await api.post(`/recipes/${id}/fork`);
    return response.data;
  },

  async scaleRecipe(id: string, servings: number) {
    const response = await api.post(`/recipes/${id}/scale`, { servings });
    return response.data;
  },
};
