import { MealPlanConstraints, PlannedMeal, Recipe, NutritionalInfo } from '../../../shared/types';

interface DayNutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export class ConstraintSolver {
  /**
   * Check if a meal plan satisfies all constraints
   */
  validateConstraints(
    meals: PlannedMeal[],
    recipes: Map<string, Recipe>,
    constraints: MealPlanConstraints
  ): { valid: boolean; violations: string[] } {
    const violations: string[] = [];

    const dailyNutrition = this.calculateDailyNutrition(meals, recipes);

    for (const [date, nutrition] of dailyNutrition.entries()) {
      if (nutrition.calories < constraints.dailyCalories.min) {
        violations.push(`${date}: Calories below minimum (${nutrition.calories} < ${constraints.dailyCalories.min})`);
      }
      if (nutrition.calories > constraints.dailyCalories.max) {
        violations.push(`${date}: Calories above maximum (${nutrition.calories} > ${constraints.dailyCalories.max})`);
      }

      if (nutrition.protein < constraints.protein.min) {
        violations.push(`${date}: Protein below minimum (${nutrition.protein}g < ${constraints.protein.min}g)`);
      }
      if (nutrition.protein > constraints.protein.max) {
        violations.push(`${date}: Protein above maximum (${nutrition.protein}g > ${constraints.protein.max}g)`);
      }

      if (nutrition.carbs < constraints.carbs.min) {
        violations.push(`${date}: Carbs below minimum (${nutrition.carbs}g < ${constraints.carbs.min}g)`);
      }
      if (nutrition.carbs > constraints.carbs.max) {
        violations.push(`${date}: Carbs above maximum (${nutrition.carbs}g > ${constraints.carbs.max}g)`);
      }

      if (nutrition.fat < constraints.fat.min) {
        violations.push(`${date}: Fat below minimum (${nutrition.fat}g < ${constraints.fat.min}g)`);
      }
      if (nutrition.fat > constraints.fat.max) {
        violations.push(`${date}: Fat above maximum (${nutrition.fat}g > ${constraints.fat.max}g)`);
      }
    }

    const totalCost = this.calculateTotalCost(meals, recipes);
    if (totalCost > constraints.budget) {
      violations.push(`Total cost exceeds budget ($${totalCost} > $${constraints.budget})`);
    }

    const dietaryViolations = this.checkDietaryRestrictions(meals, recipes, constraints);
    violations.push(...dietaryViolations);

    return {
      valid: violations.length === 0,
      violations,
    };
  }

  /**
   * Calculate nutrition for each day
   */
  private calculateDailyNutrition(
    meals: PlannedMeal[],
    recipes: Map<string, Recipe>
  ): Map<string, DayNutrition> {
    const dailyNutrition = new Map<string, DayNutrition>();

    for (const meal of meals) {
      const recipe = recipes.get(meal.recipeId);
      if (!recipe) continue;

      const dateKey = meal.date.toISOString().split('T')[0];

      if (!dailyNutrition.has(dateKey)) {
        dailyNutrition.set(dateKey, { calories: 0, protein: 0, carbs: 0, fat: 0 });
      }

      const dayNutrition = dailyNutrition.get(dateKey)!;
      const servingMultiplier = meal.servings / recipe.servings;

      dayNutrition.calories += recipe.nutritionalInfo.calories * servingMultiplier;
      dayNutrition.protein += recipe.nutritionalInfo.protein * servingMultiplier;
      dayNutrition.carbs += recipe.nutritionalInfo.carbohydrates * servingMultiplier;
      dayNutrition.fat += recipe.nutritionalInfo.fat * servingMultiplier;
    }

    return dailyNutrition;
  }

  /**
   * Calculate total cost of meal plan
   */
  private calculateTotalCost(meals: PlannedMeal[], recipes: Map<string, Recipe>): number {
    let totalCost = 0;

    for (const meal of meals) {
      const recipe = recipes.get(meal.recipeId);
      if (!recipe) continue;

      const servingMultiplier = meal.servings / recipe.servings;
      totalCost += recipe.estimatedCost * servingMultiplier;
    }

    return totalCost;
  }

  /**
   * Check dietary restrictions
   */
  private checkDietaryRestrictions(
    meals: PlannedMeal[],
    recipes: Map<string, Recipe>,
    constraints: MealPlanConstraints
  ): string[] {
    const violations: string[] = [];

    for (const meal of meals) {
      const recipe = recipes.get(meal.recipeId);
      if (!recipe) continue;

      for (const restriction of constraints.dietaryRestrictions) {
        if (!recipe.dietaryTags.includes(restriction)) {
          violations.push(`Recipe "${recipe.name}" on ${meal.date.toISOString().split('T')[0]} does not meet ${restriction} requirement`);
        }
      }

      if (recipe.difficulty > constraints.maxComplexity) {
        violations.push(`Recipe "${recipe.name}" complexity (${recipe.difficulty}) exceeds maximum (${constraints.maxComplexity})`);
      }

      if (recipe.totalTime > constraints.maxPrepTime) {
        violations.push(`Recipe "${recipe.name}" prep time (${recipe.totalTime}min) exceeds maximum (${constraints.maxPrepTime}min)`);
      }
    }

    return violations;
  }

  /**
   * Calculate optimization score for a meal plan
   */
  calculateOptimizationScore(
    meals: PlannedMeal[],
    recipes: Map<string, Recipe>,
    constraints: MealPlanConstraints
  ): number {
    let score = 100;

    const { valid, violations } = this.validateConstraints(meals, recipes, constraints);

    score -= violations.length * 10;

    const varietyScore = this.calculateVarietyScore(meals, recipes);
    score += varietyScore * 0.2;

    const efficiencyScore = this.calculateEfficiencyScore(meals, recipes);
    score += efficiencyScore * 0.15;

    const costEfficiency = this.calculateCostEfficiency(meals, recipes, constraints);
    score += costEfficiency * 0.15;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate variety score (cuisine and ingredient diversity)
   */
  private calculateVarietyScore(meals: PlannedMeal[], recipes: Map<string, Recipe>): number {
    const cuisines = new Set<string>();
    const ingredients = new Set<string>();

    for (const meal of meals) {
      const recipe = recipes.get(meal.recipeId);
      if (!recipe) continue;

      cuisines.add(recipe.cuisine);
      recipe.ingredients.forEach(ing => ingredients.add(ing.ingredientId));
    }

    const cuisineVariety = Math.min(cuisines.size / 5, 1) * 50;
    const ingredientVariety = Math.min(ingredients.size / 20, 1) * 50;

    return cuisineVariety + ingredientVariety;
  }

  /**
   * Calculate efficiency score (ingredient reuse, batch cooking potential)
   */
  private calculateEfficiencyScore(meals: PlannedMeal[], recipes: Map<string, Recipe>): number {
    const ingredientUsage = new Map<string, number>();

    for (const meal of meals) {
      const recipe = recipes.get(meal.recipeId);
      if (!recipe) continue;

      recipe.ingredients.forEach(ing => {
        ingredientUsage.set(ing.ingredientId, (ingredientUsage.get(ing.ingredientId) || 0) + 1);
      });
    }

    const reuseCount = Array.from(ingredientUsage.values()).filter(count => count > 1).length;
    const reuseScore = Math.min(reuseCount / 10, 1) * 100;

    return reuseScore;
  }

  /**
   * Calculate cost efficiency
   */
  private calculateCostEfficiency(
    meals: PlannedMeal[],
    recipes: Map<string, Recipe>,
    constraints: MealPlanConstraints
  ): number {
    const totalCost = this.calculateTotalCost(meals, recipes);
    const budgetUsage = totalCost / constraints.budget;

    if (budgetUsage > 1) return 0;
    if (budgetUsage < 0.7) return 100;

    return (1 - budgetUsage) * 100;
  }

  /**
   * Suggest improvements for constraint violations
   */
  suggestImprovements(
    meals: PlannedMeal[],
    recipes: Map<string, Recipe>,
    constraints: MealPlanConstraints
  ): string[] {
    const suggestions: string[] = [];
    const dailyNutrition = this.calculateDailyNutrition(meals, recipes);

    for (const [date, nutrition] of dailyNutrition.entries()) {
      if (nutrition.calories < constraints.dailyCalories.min) {
        suggestions.push(`${date}: Add a snack or increase portion sizes to reach calorie minimum`);
      }
      if (nutrition.protein < constraints.protein.min) {
        suggestions.push(`${date}: Add protein-rich ingredients or a protein snack`);
      }
      if (nutrition.carbs > constraints.carbs.max) {
        suggestions.push(`${date}: Reduce carbohydrate-heavy ingredients or substitute with vegetables`);
      }
    }

    const totalCost = this.calculateTotalCost(meals, recipes);
    if (totalCost > constraints.budget) {
      suggestions.push('Consider substituting expensive ingredients with budget-friendly alternatives');
    }

    return suggestions;
  }
}

export const constraintSolver = new ConstraintSolver();
