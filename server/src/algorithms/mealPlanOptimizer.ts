import { MealPlan, MealPlanConstraints, PlannedMeal, Recipe, MealPlanOptimizationResult } from '../../../shared/types';
import { RecipeModel } from '../models/Recipe';
import { InventoryModel } from '../models/Inventory';
import { constraintSolver } from './constraintSolver';

export class MealPlanOptimizer {
  /**
   * Generate optimized meal plan
   */
  async generateMealPlan(
    userId: string,
    startDate: Date,
    endDate: Date,
    constraints: MealPlanConstraints
  ): Promise<MealPlanOptimizationResult> {
    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    const inventory = await InventoryModel.find({ userId }).populate('ingredientId');
    const inventoryIngredients = new Set(inventory.map(item => item.ingredientId.toString()));

    const eligibleRecipes = await this.findEligibleRecipes(constraints, inventoryIngredients);

    let bestPlan: PlannedMeal[] = [];
    let bestScore = 0;
    const maxIterations = 100;

    for (let iteration = 0; iteration < maxIterations; iteration++) {
      const candidatePlan = await this.generateCandidatePlan(
        startDate,
        days,
        eligibleRecipes,
        constraints,
        inventoryIngredients
      );

      const recipeMap = new Map<string, Recipe>();
      for (const meal of candidatePlan) {
        const recipe = eligibleRecipes.find(r => r._id!.toString() === meal.recipeId);
        if (recipe) {
          recipeMap.set(meal.recipeId, recipe);
        }
      }

      const score = constraintSolver.calculateOptimizationScore(candidatePlan, recipeMap, constraints);

      if (score > bestScore) {
        bestScore = score;
        bestPlan = candidatePlan;
      }

      if (score >= 90) break;
    }

    const recipeMap = new Map<string, Recipe>();
    for (const meal of bestPlan) {
      const recipe = eligibleRecipes.find(r => r._id!.toString() === meal.recipeId);
      if (recipe) {
        recipeMap.set(meal.recipeId, recipe);
      }
    }

    const validation = constraintSolver.validateConstraints(bestPlan, recipeMap, constraints);
    const suggestions = constraintSolver.suggestImprovements(bestPlan, recipeMap, constraints);

    const mealPlan: MealPlan = {
      userId,
      name: `Meal Plan ${startDate.toISOString().split('T')[0]}`,
      startDate,
      endDate,
      meals: bestPlan,
      totalCost: this.calculateTotalCost(bestPlan, recipeMap),
      nutritionalSummary: this.calculateNutritionalSummary(bestPlan, recipeMap),
      shoppingList: await this.generateShoppingList(bestPlan, recipeMap, inventoryIngredients),
      optimizationScore: bestScore,
      constraints,
    };

    return {
      mealPlan,
      score: bestScore,
      constraintsSatisfied: validation.valid,
      violations: validation.violations,
      suggestions,
    };
  }

  /**
   * Find recipes that meet dietary constraints
   */
  private async findEligibleRecipes(
    constraints: MealPlanConstraints,
    inventoryIngredients: Set<string>
  ): Promise<Recipe[]> {
    const query: any = {
      difficulty: { $lte: constraints.maxComplexity },
      totalTime: { $lte: constraints.maxPrepTime },
    };

    if (constraints.dietaryRestrictions.length > 0) {
      query.dietaryTags = { $all: constraints.dietaryRestrictions };
    }

    if (constraints.preferredCuisines.length > 0) {
      query.cuisine = { $in: constraints.preferredCuisines };
    }

    const recipes = await RecipeModel.find(query)
      .populate('ingredients.ingredientId')
      .limit(200)
      .lean();

    return recipes.filter(recipe => {
      const hasAllergen = recipe.ingredients.some(ing => {
        const ingredient = ing.ingredientId as any;
        return ingredient.allergens?.some((allergen: string) =>
          constraints.allergies.includes(allergen)
        );
      });
      return !hasAllergen;
    }) as Recipe[];
  }

  /**
   * Generate a candidate meal plan
   */
  private async generateCandidatePlan(
    startDate: Date,
    days: number,
    recipes: Recipe[],
    constraints: MealPlanConstraints,
    inventoryIngredients: Set<string>
  ): Promise<PlannedMeal[]> {
    const meals: PlannedMeal[] = [];
    const mealTypes: Array<'breakfast' | 'lunch' | 'dinner'> = ['breakfast', 'lunch', 'dinner'];
    const usedRecipes = new Set<string>();

    for (let day = 0; day < days; day++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + day);

      for (const mealType of mealTypes) {
        const availableRecipes = recipes.filter(r => {
          const recipeId = r._id!.toString();
          const recentlyUsed = usedRecipes.has(recipeId);

          if (recentlyUsed && Math.random() > 0.3) return false;

          const hasInventoryIngredients = r.ingredients.some(ing =>
            inventoryIngredients.has(ing.ingredientId)
          );

          if (hasInventoryIngredients && Math.random() > 0.4) {
            return true;
          }

          return true;
        });

        if (availableRecipes.length === 0) continue;

        const selectedRecipe = availableRecipes[Math.floor(Math.random() * Math.min(availableRecipes.length, 10))];

        meals.push({
          date,
          mealType,
          recipeId: selectedRecipe._id!.toString(),
          servings: 1,
        });

        usedRecipes.add(selectedRecipe._id!.toString());

        if (usedRecipes.size > 15) {
          usedRecipes.clear();
        }
      }
    }

    return meals;
  }

  /**
   * Calculate total cost
   */
  private calculateTotalCost(meals: PlannedMeal[], recipes: Map<string, Recipe>): number {
    let total = 0;
    for (const meal of meals) {
      const recipe = recipes.get(meal.recipeId);
      if (recipe) {
        total += recipe.estimatedCost * (meal.servings / recipe.servings);
      }
    }
    return Math.round(total * 100) / 100;
  }

  /**
   * Calculate nutritional summary
   */
  private calculateNutritionalSummary(meals: PlannedMeal[], recipes: Map<string, Recipe>) {
    const summary = {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0,
      vitamins: {} as { [key: string]: number },
      minerals: {} as { [key: string]: number },
    };

    for (const meal of meals) {
      const recipe = recipes.get(meal.recipeId);
      if (recipe) {
        const multiplier = meal.servings / recipe.servings;
        summary.calories += recipe.nutritionalInfo.calories * multiplier;
        summary.protein += recipe.nutritionalInfo.protein * multiplier;
        summary.carbohydrates += recipe.nutritionalInfo.carbohydrates * multiplier;
        summary.fat += recipe.nutritionalInfo.fat * multiplier;
        summary.fiber += recipe.nutritionalInfo.fiber * multiplier;
        summary.sugar += recipe.nutritionalInfo.sugar * multiplier;
        summary.sodium += recipe.nutritionalInfo.sodium * multiplier;
      }
    }

    return summary;
  }

  /**
   * Generate shopping list
   */
  private async generateShoppingList(
    meals: PlannedMeal[],
    recipes: Map<string, Recipe>,
    inventoryIngredients: Set<string>
  ) {
    const ingredientAmounts = new Map<string, { amount: number; unit: string; price: number }>();

    for (const meal of meals) {
      const recipe = recipes.get(meal.recipeId);
      if (!recipe) continue;

      const multiplier = meal.servings / recipe.servings;

      for (const ing of recipe.ingredients) {
        if (inventoryIngredients.has(ing.ingredientId)) continue;

        const key = `${ing.ingredientId}-${ing.unit}`;
        const existing = ingredientAmounts.get(key);

        if (existing) {
          existing.amount += ing.amount * multiplier;
        } else {
          ingredientAmounts.set(key, {
            amount: ing.amount * multiplier,
            unit: ing.unit,
            price: 0,
          });
        }
      }
    }

    return Array.from(ingredientAmounts.entries()).map(([key, data]) => {
      const ingredientId = key.split('-')[0];
      return {
        ingredientId,
        amount: Math.round(data.amount * 100) / 100,
        unit: data.unit,
        estimatedPrice: data.price,
        priority: 1,
        purchased: false,
      };
    });
  }

  /**
   * Optimize existing meal plan
   */
  async optimizeExistingPlan(
    mealPlan: MealPlan,
    optimizationGoal: 'cost' | 'nutrition' | 'time' | 'variety'
  ): Promise<MealPlanOptimizationResult> {
    const recipes = await RecipeModel.find({
      _id: { $in: mealPlan.meals.map(m => m.recipeId) }
    }).lean();

    const recipeMap = new Map<string, Recipe>(recipes.map(r => [r._id!.toString(), r as Recipe]));

    let optimizedMeals = [...mealPlan.meals];

    switch (optimizationGoal) {
      case 'cost':
        optimizedMeals = await this.optimizeForCost(optimizedMeals, mealPlan.constraints);
        break;
      case 'nutrition':
        optimizedMeals = await this.optimizeForNutrition(optimizedMeals, mealPlan.constraints);
        break;
      case 'time':
        optimizedMeals = await this.optimizeForTime(optimizedMeals, mealPlan.constraints);
        break;
      case 'variety':
        optimizedMeals = await this.optimizeForVariety(optimizedMeals, mealPlan.constraints);
        break;
    }

    const updatedRecipeMap = new Map<string, Recipe>();
    for (const meal of optimizedMeals) {
      const recipe = await RecipeModel.findById(meal.recipeId).lean();
      if (recipe) {
        updatedRecipeMap.set(meal.recipeId, recipe as Recipe);
      }
    }

    const validation = constraintSolver.validateConstraints(optimizedMeals, updatedRecipeMap, mealPlan.constraints);
    const score = constraintSolver.calculateOptimizationScore(optimizedMeals, updatedRecipeMap, mealPlan.constraints);

    return {
      mealPlan: {
        ...mealPlan,
        meals: optimizedMeals,
        optimizationScore: score,
      },
      score,
      constraintsSatisfied: validation.valid,
      violations: validation.violations,
      suggestions: constraintSolver.suggestImprovements(optimizedMeals, updatedRecipeMap, mealPlan.constraints),
    };
  }

  private async optimizeForCost(meals: PlannedMeal[], constraints: MealPlanConstraints): Promise<PlannedMeal[]> {
    return meals;
  }

  private async optimizeForNutrition(meals: PlannedMeal[], constraints: MealPlanConstraints): Promise<PlannedMeal[]> {
    return meals;
  }

  private async optimizeForTime(meals: PlannedMeal[], constraints: MealPlanConstraints): Promise<PlannedMeal[]> {
    return meals;
  }

  private async optimizeForVariety(meals: PlannedMeal[], constraints: MealPlanConstraints): Promise<PlannedMeal[]> {
    return meals;
  }
}

export const mealPlanOptimizer = new MealPlanOptimizer();
