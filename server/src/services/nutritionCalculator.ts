import { Recipe, NutritionalInfo, RecipeIngredient, Ingredient } from '../../../shared/types';
import { IngredientModel } from '../models/Ingredient';

export class NutritionCalculator {
  async calculateRecipeNutrition(ingredients: RecipeIngredient[], servings: number): Promise<NutritionalInfo> {
    const nutrition: NutritionalInfo = {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
      vitamins: {},
      minerals: {},
    };

    for (const recipeIng of ingredients) {
      const ingredient = await IngredientModel.findById(recipeIng.ingredientId);
      if (!ingredient) continue;

      const multiplier = this.calculateMultiplier(recipeIng.amount, recipeIng.unit, ingredient);

      nutrition.calories += ingredient.nutritionalInfo.calories * multiplier;
      nutrition.protein += ingredient.nutritionalInfo.protein * multiplier;
      nutrition.carbohydrates += ingredient.nutritionalInfo.carbohydrates * multiplier;
      nutrition.fat += ingredient.nutritionalInfo.fat * multiplier;
      nutrition.fiber += ingredient.nutritionalInfo.fiber * multiplier;
      nutrition.sugar += ingredient.nutritionalInfo.sugar * multiplier;
      nutrition.sodium += ingredient.nutritionalInfo.sodium * multiplier;

      for (const [vitamin, amount] of Object.entries(ingredient.nutritionalInfo.vitamins)) {
        nutrition.vitamins[vitamin] = (nutrition.vitamins[vitamin] || 0) + (amount as number) * multiplier;
      }

      for (const [mineral, amount] of Object.entries(ingredient.nutritionalInfo.minerals)) {
        nutrition.minerals[mineral] = (nutrition.minerals[mineral] || 0) + (amount as number) * multiplier;
      }
    }

    for (const key in nutrition) {
      if (typeof nutrition[key as keyof NutritionalInfo] === 'number') {
        (nutrition as any)[key] = Math.round((nutrition as any)[key] * 100) / 100;
      }
    }

    return nutrition;
  }

  private calculateMultiplier(amount: number, unit: string, ingredient: any): number {
    const baseUnit = ingredient.priceUnit;

    const conversionRates: { [key: string]: { [key: string]: number } } = {
      'g': { 'kg': 1000, 'g': 1, 'mg': 0.001, 'oz': 28.35, 'lb': 453.59 },
      'ml': { 'l': 1000, 'ml': 1, 'cup': 240, 'tbsp': 15, 'tsp': 5, 'fl oz': 29.57 },
      'unit': { 'unit': 1 },
    };

    const normalizedUnit = this.normalizeUnit(unit);
    const normalizedBaseUnit = this.normalizeUnit(baseUnit);

    if (conversionRates[normalizedBaseUnit] && conversionRates[normalizedBaseUnit][normalizedUnit]) {
      return amount / conversionRates[normalizedBaseUnit][normalizedUnit];
    }

    return amount;
  }

  private normalizeUnit(unit: string): string {
    const unitMap: { [key: string]: string } = {
      'gram': 'g',
      'grams': 'g',
      'kilogram': 'kg',
      'kilograms': 'kg',
      'milligram': 'mg',
      'milligrams': 'mg',
      'ounce': 'oz',
      'ounces': 'oz',
      'pound': 'lb',
      'pounds': 'lb',
      'milliliter': 'ml',
      'milliliters': 'ml',
      'liter': 'l',
      'liters': 'l',
      'cup': 'cup',
      'cups': 'cup',
      'tablespoon': 'tbsp',
      'tablespoons': 'tbsp',
      'teaspoon': 'tsp',
      'teaspoons': 'tsp',
    };

    return unitMap[unit.toLowerCase()] || unit;
  }

  scaleNutrition(nutrition: NutritionalInfo, originalServings: number, newServings: number): NutritionalInfo {
    const multiplier = newServings / originalServings;

    return {
      calories: Math.round(nutrition.calories * multiplier * 100) / 100,
      protein: Math.round(nutrition.protein * multiplier * 100) / 100,
      carbohydrates: Math.round(nutrition.carbohydrates * multiplier * 100) / 100,
      fat: Math.round(nutrition.fat * multiplier * 100) / 100,
      fiber: Math.round(nutrition.fiber * multiplier * 100) / 100,
      sugar: Math.round(nutrition.sugar * multiplier * 100) / 100,
      sodium: Math.round(nutrition.sodium * multiplier * 100) / 100,
      vitamins: Object.fromEntries(
        Object.entries(nutrition.vitamins).map(([k, v]) => [k, Math.round(v * multiplier * 100) / 100])
      ),
      minerals: Object.fromEntries(
        Object.entries(nutrition.minerals).map(([k, v]) => [k, Math.round(v * multiplier * 100) / 100])
      ),
    };
  }

  compareNutrition(nutrition1: NutritionalInfo, nutrition2: NutritionalInfo): {
    [key: string]: { diff: number; percentChange: number };
  } {
    const comparison: any = {};

    const keys: Array<keyof NutritionalInfo> = [
      'calories',
      'protein',
      'carbohydrates',
      'fat',
      'fiber',
      'sugar',
      'sodium',
    ];

    for (const key of keys) {
      const val1 = nutrition1[key] as number;
      const val2 = nutrition2[key] as number;
      const diff = val2 - val1;
      const percentChange = val1 !== 0 ? (diff / val1) * 100 : 0;

      comparison[key] = {
        diff: Math.round(diff * 100) / 100,
        percentChange: Math.round(percentChange * 100) / 100,
      };
    }

    return comparison;
  }

  meetsRequirements(
    nutrition: NutritionalInfo,
    requirements: {
      calories: { min: number; max: number };
      protein: { min: number; max: number };
      carbs: { min: number; max: number };
      fat: { min: number; max: number };
    }
  ): { meets: boolean; gaps: string[] } {
    const gaps: string[] = [];

    if (nutrition.calories < requirements.calories.min) {
      gaps.push(`Calories too low: ${nutrition.calories} < ${requirements.calories.min}`);
    }
    if (nutrition.calories > requirements.calories.max) {
      gaps.push(`Calories too high: ${nutrition.calories} > ${requirements.calories.max}`);
    }

    if (nutrition.protein < requirements.protein.min) {
      gaps.push(`Protein too low: ${nutrition.protein}g < ${requirements.protein.min}g`);
    }
    if (nutrition.protein > requirements.protein.max) {
      gaps.push(`Protein too high: ${nutrition.protein}g > ${requirements.protein.max}g`);
    }

    if (nutrition.carbohydrates < requirements.carbs.min) {
      gaps.push(`Carbs too low: ${nutrition.carbohydrates}g < ${requirements.carbs.min}g`);
    }
    if (nutrition.carbohydrates > requirements.carbs.max) {
      gaps.push(`Carbs too high: ${nutrition.carbohydrates}g > ${requirements.carbs.max}g`);
    }

    if (nutrition.fat < requirements.fat.min) {
      gaps.push(`Fat too low: ${nutrition.fat}g < ${requirements.fat.min}g`);
    }
    if (nutrition.fat > requirements.fat.max) {
      gaps.push(`Fat too high: ${nutrition.fat}g > ${requirements.fat.max}g`);
    }

    return {
      meets: gaps.length === 0,
      gaps,
    };
  }
}

export const nutritionCalculator = new NutritionCalculator();
