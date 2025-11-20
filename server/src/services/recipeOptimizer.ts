import { Recipe, OptimizationResult, RecipeChange, NutritionalInfo, RecipeIngredient } from '../../../shared/types';
import { RecipeModel } from '../models/Recipe';
import { substitutionEngine } from './substitutionEngine';
import { nutritionCalculator } from './nutritionCalculator';

export class RecipeOptimizer {

  async optimizeRecipe(
    recipeId: string,
    goals: {
      reduceCalories?: number;
      increaseProtein?: number;
      reduceSugar?: number;
      reduceSodium?: number;
      reduceCost?: number;
      allergenFree?: string[];
      makeVegetarian?: boolean;
      makeVegan?: boolean;
    }
  ): Promise<OptimizationResult> {
    const recipe = await RecipeModel.findById(recipeId).populate('ingredients.ingredientId');
    if (!recipe) {
      throw new Error('Recipe not found');
    }

    const originalRecipe = recipe.toObject() as Recipe;
    let optimizedRecipe = JSON.parse(JSON.stringify(originalRecipe)) as Recipe;
    const changes: RecipeChange[] = [];

    if (goals.allergenFree && goals.allergenFree.length > 0) {
      const result = await this.replaceAllergens(optimizedRecipe, goals.allergenFree);
      optimizedRecipe = result.recipe;
      changes.push(...result.changes);
    }

    if (goals.makeVegetarian || goals.makeVegan) {
      const result = await this.convertToPlantBased(optimizedRecipe, goals.makeVegan || false);
      optimizedRecipe = result.recipe;
      changes.push(...result.changes);
    }

    if (goals.reduceCalories) {
      const result = await this.reduceNutrient(
        optimizedRecipe,
        'calories',
        goals.reduceCalories
      );
      optimizedRecipe = result.recipe;
      changes.push(...result.changes);
    }

    if (goals.increaseProtein) {
      const result = await this.increaseProtein(optimizedRecipe, goals.increaseProtein);
      optimizedRecipe = result.recipe;
      changes.push(...result.changes);
    }

    if (goals.reduceSugar) {
      const result = await this.reduceNutrient(optimizedRecipe, 'sugar', goals.reduceSugar);
      optimizedRecipe = result.recipe;
      changes.push(...result.changes);
    }

    if (goals.reduceCost) {
      const result = await this.reduceCost(optimizedRecipe, goals.reduceCost);
      optimizedRecipe = result.recipe;
      changes.push(...result.changes);
    }

    const newNutrition = await nutritionCalculator.calculateRecipeNutrition(
      optimizedRecipe.ingredients,
      optimizedRecipe.servings
    );
    optimizedRecipe.nutritionalInfo = newNutrition;

    const nutritionalDelta = this.calculateNutritionalDelta(
      originalRecipe.nutritionalInfo,
      newNutrition
    );

    const costDelta = optimizedRecipe.estimatedCost - originalRecipe.estimatedCost;

    const score = this.calculateOptimizationScore(goals, nutritionalDelta, costDelta);

    return {
      optimizedRecipe,
      changes,
      nutritionalDelta,
      costDelta,
      score,
    };
  }


  private async replaceAllergens(
    recipe: Recipe,
    allergens: string[]
  ): Promise<{ recipe: Recipe; changes: RecipeChange[] }> {
    const changes: RecipeChange[] = [];

    for (let i = 0; i < recipe.ingredients.length; i++) {
      const ingredient = recipe.ingredients[i];
      const ingredientData = ingredient.ingredient;

      if (!ingredientData) continue;

      const hasAllergen = ingredientData.allergens?.some(a => allergens.includes(a));

      if (hasAllergen) {
        const substitutes = await substitutionEngine.findSubstitutes(ingredient.ingredientId, {
          allergenFree: allergens,
          minSimilarity: 0.5,
        });

        if (substitutes.length > 0) {
          const bestSubstitute = substitutes[0];

          changes.push({
            type: 'substitute',
            description: `Replace ${ingredientData.name} with ${bestSubstitute.ingredient.name} (allergen-free)`,
            originalIngredient: ingredient,
            newIngredient: {
              ingredientId: bestSubstitute.ingredientId,
              ingredient: bestSubstitute.ingredient,
              amount: ingredient.amount * bestSubstitute.conversionRatio,
              unit: ingredient.unit,
              preparation: ingredient.preparation,
              optional: ingredient.optional,
            },
          });

          recipe.ingredients[i] = {
            ingredientId: bestSubstitute.ingredientId,
            ingredient: bestSubstitute.ingredient,
            amount: ingredient.amount * bestSubstitute.conversionRatio,
            unit: ingredient.unit,
            preparation: ingredient.preparation,
            optional: ingredient.optional,
          };
        }
      }
    }

    return { recipe, changes };
  }

  private async convertToPlantBased(
    recipe: Recipe,
    vegan: boolean
  ): Promise<{ recipe: Recipe; changes: RecipeChange[] }> {
    const changes: RecipeChange[] = [];
    const animalCategories = ['meat', 'poultry', 'seafood', 'dairy', 'eggs'];
    const veganRestricted = vegan ? animalCategories : ['meat', 'poultry', 'seafood'];

    for (let i = 0; i < recipe.ingredients.length; i++) {
      const ingredient = recipe.ingredients[i];
      const ingredientData = ingredient.ingredient;

      if (!ingredientData) continue;

      if (veganRestricted.includes(ingredientData.category.toLowerCase())) {
        const substitutes = await substitutionEngine.findSubstitutes(ingredient.ingredientId, {
          minSimilarity: 0.4,
        });

        const plantBasedSub = substitutes.find(sub =>
          !veganRestricted.includes(sub.ingredient.category.toLowerCase())
        );

        if (plantBasedSub) {
          changes.push({
            type: 'substitute',
            description: `Replace ${ingredientData.name} with plant-based ${plantBasedSub.ingredient.name}`,
            originalIngredient: ingredient,
            newIngredient: {
              ingredientId: plantBasedSub.ingredientId,
              ingredient: plantBasedSub.ingredient,
              amount: ingredient.amount * plantBasedSub.conversionRatio,
              unit: ingredient.unit,
              preparation: ingredient.preparation,
              optional: ingredient.optional,
            },
          });

          recipe.ingredients[i] = {
            ingredientId: plantBasedSub.ingredientId,
            ingredient: plantBasedSub.ingredient,
            amount: ingredient.amount * plantBasedSub.conversionRatio,
            unit: ingredient.unit,
            preparation: ingredient.preparation,
            optional: ingredient.optional,
          };
        }
      }
    }

    return { recipe, changes };
  }

  private async reduceNutrient(
    recipe: Recipe,
    nutrient: 'calories' | 'sugar' | 'sodium',
    targetReduction: number
  ): Promise<{ recipe: Recipe; changes: RecipeChange[] }> {
    const changes: RecipeChange[] = [];

    const highestContributors = this.findHighestNutrientContributors(recipe, nutrient);

    for (const ingredient of highestContributors.slice(0, 3)) {
      const reductionAmount = 0.7;

      changes.push({
        type: 'adjust',
        description: `Reduce ${ingredient.ingredient?.name} by ${(1 - reductionAmount) * 100}% to lower ${nutrient}`,
        originalIngredient: ingredient,
        newIngredient: {
          ...ingredient,
          amount: ingredient.amount * reductionAmount,
        },
      });

      const index = recipe.ingredients.findIndex(i => i.ingredientId === ingredient.ingredientId);
      if (index !== -1) {
        recipe.ingredients[index].amount *= reductionAmount;
      }
    }

    return { recipe, changes };
  }


  private async increaseProtein(
    recipe: Recipe,
    targetIncrease: number
  ): Promise<{ recipe: Recipe; changes: RecipeChange[] }> {
    const changes: RecipeChange[] = [];

    return { recipe, changes };
  }

  private async reduceCost(
    recipe: Recipe,
    targetReduction: number
  ): Promise<{ recipe: Recipe; changes: RecipeChange[] }> {
    const changes: RecipeChange[] = [];

    const expensiveIngredients = recipe.ingredients
      .filter(i => i.ingredient)
      .sort((a, b) => {
        const costA = (a.ingredient?.averagePrice || 0) * a.amount;
        const costB = (b.ingredient?.averagePrice || 0) * b.amount;
        return costB - costA;
      });

    for (const ingredient of expensiveIngredients.slice(0, 3)) {
      const substitutes = await substitutionEngine.findSubstitutes(ingredient.ingredientId, {
        maxPriceDifference: 0.5,
        minSimilarity: 0.6,
      });

      const cheaperSub = substitutes.find(
        sub => sub.ingredient.averagePrice < (ingredient.ingredient?.averagePrice || 0) * 0.8
      );

      if (cheaperSub) {
        changes.push({
          type: 'substitute',
          description: `Replace ${ingredient.ingredient?.name} with cheaper ${cheaperSub.ingredient.name}`,
          originalIngredient: ingredient,
          newIngredient: {
            ingredientId: cheaperSub.ingredientId,
            ingredient: cheaperSub.ingredient,
            amount: ingredient.amount * cheaperSub.conversionRatio,
            unit: ingredient.unit,
            preparation: ingredient.preparation,
            optional: ingredient.optional,
          },
        });
      }
    }

    return { recipe, changes };
  }

  private findHighestNutrientContributors(
    recipe: Recipe,
    nutrient: 'calories' | 'sugar' | 'sodium'
  ): RecipeIngredient[] {
    return recipe.ingredients
      .filter(i => i.ingredient)
      .sort((a, b) => {
        const valueA = (a.ingredient?.nutritionalInfo[nutrient] || 0) * a.amount;
        const valueB = (b.ingredient?.nutritionalInfo[nutrient] || 0) * b.amount;
        return valueB - valueA;
      });
  }


  private calculateNutritionalDelta(
    original: NutritionalInfo,
    optimized: NutritionalInfo
  ): Partial<NutritionalInfo> {
    return {
      calories: optimized.calories - original.calories,
      protein: optimized.protein - original.protein,
      carbohydrates: optimized.carbohydrates - original.carbohydrates,
      fat: optimized.fat - original.fat,
      fiber: optimized.fiber - original.fiber,
      sugar: optimized.sugar - original.sugar,
      sodium: optimized.sodium - original.sodium,
    };
  }

  private calculateOptimizationScore(
    goals: any,
    nutritionalDelta: Partial<NutritionalInfo>,
    costDelta: number
  ): number {
    let score = 50;

    if (goals.reduceCalories && nutritionalDelta.calories! < 0) {
      score += 15;
    }
    if (goals.increaseProtein && nutritionalDelta.protein! > 0) {
      score += 15;
    }
    if (goals.reduceSugar && nutritionalDelta.sugar! < 0) {
      score += 10;
    }
    if (goals.reduceCost && costDelta < 0) {
      score += 10;
    }

    return Math.min(100, score);
  }
}

export const recipeOptimizer = new RecipeOptimizer();
