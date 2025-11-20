import { Request, Response } from 'express';
import { RecipeModel } from '../models/Recipe';
import { recipeOptimizer } from '../services/recipeOptimizer';
import { nutritionCalculator } from '../services/nutritionCalculator';

export class RecipeController {
  async createRecipe(req: Request, res: Response) {
    try {
      const recipeData = req.body;
      recipeData.author = (req as any).user.id;

      const nutrition = await nutritionCalculator.calculateRecipeNutrition(
        recipeData.ingredients,
        recipeData.servings
      );
      recipeData.nutritionalInfo = nutrition;

      const recipe = await RecipeModel.create(recipeData);
      res.status(201).json({ success: true, data: recipe });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async getRecipes(req: Request, res: Response) {
    try {
      const {
        cuisine,
        difficulty,
        maxTime,
        dietaryTags,
        search,
        page = 1,
        limit = 20,
      } = req.query;

      const query: any = {};

      if (cuisine) query.cuisine = cuisine;
      if (difficulty) query.difficulty = { $lte: Number(difficulty) };
      if (maxTime) query.totalTime = { $lte: Number(maxTime) };
      if (dietaryTags) {
        const tags = (dietaryTags as string).split(',');
        query.dietaryTags = { $all: tags };
      }
      if (search) {
        query.$text = { $search: search as string };
      }

      const recipes = await RecipeModel.find(query)
        .populate('author', 'firstName lastName')
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit))
        .sort({ rating: -1, createdAt: -1 });

      const total = await RecipeModel.countDocuments(query);

      res.json({
        success: true,
        data: recipes,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async getRecipeById(req: Request, res: Response) {
    try {
      const recipe = await RecipeModel.findById(req.params.id)
        .populate('author', 'firstName lastName')
        .populate('ingredients.ingredientId');

      if (!recipe) {
        return res.status(404).json({ success: false, error: 'Recipe not found' });
      }

      res.json({ success: true, data: recipe });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async updateRecipe(req: Request, res: Response) {
    try {
      const recipe = await RecipeModel.findById(req.params.id);

      if (!recipe) {
        return res.status(404).json({ success: false, error: 'Recipe not found' });
      }

      if (recipe.author.toString() !== (req as any).user.id) {
        return res.status(403).json({ success: false, error: 'Not authorized' });
      }

      if (req.body.ingredients) {
        const nutrition = await nutritionCalculator.calculateRecipeNutrition(
          req.body.ingredients,
          req.body.servings || recipe.servings
        );
        req.body.nutritionalInfo = nutrition;
      }

      const updatedRecipe = await RecipeModel.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      );

      res.json({ success: true, data: updatedRecipe });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async deleteRecipe(req: Request, res: Response) {
    try {
      const recipe = await RecipeModel.findById(req.params.id);

      if (!recipe) {
        return res.status(404).json({ success: false, error: 'Recipe not found' });
      }

      if (recipe.author.toString() !== (req as any).user.id) {
        return res.status(403).json({ success: false, error: 'Not authorized' });
      }

      await RecipeModel.findByIdAndDelete(req.params.id);

      res.json({ success: true, data: {} });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async optimizeRecipe(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const goals = req.body;

      const result = await recipeOptimizer.optimizeRecipe(id, goals);

      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async forkRecipe(req: Request, res: Response) {
    try {
      const originalRecipe = await RecipeModel.findById(req.params.id);

      if (!originalRecipe) {
        return res.status(404).json({ success: false, error: 'Recipe not found' });
      }

      const forkedRecipe = originalRecipe.toObject();
      delete forkedRecipe._id;
      forkedRecipe.name = `${forkedRecipe.name} (Fork)`;
      forkedRecipe.author = (req as any).user.id;
      forkedRecipe.parentRecipeId = req.params.id;
      forkedRecipe.variations = [];

      const newRecipe = await RecipeModel.create(forkedRecipe);

      res.status(201).json({ success: true, data: newRecipe });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async scaleRecipe(req: Request, res: Response) {
    try {
      const recipe = await RecipeModel.findById(req.params.id);

      if (!recipe) {
        return res.status(404).json({ success: false, error: 'Recipe not found' });
      }

      const { servings } = req.body;
      const multiplier = servings / recipe.servings;

      const scaledIngredients = recipe.ingredients.map(ing => ({
        ...(ing as any).toObject ? (ing as any).toObject() : ing,
        amount: ing.amount * multiplier,
      }));

      const scaledNutrition = nutritionCalculator.scaleNutrition(
        recipe.nutritionalInfo,
        recipe.servings,
        servings
      );

      res.json({
        success: true,
        data: {
          servings,
          ingredients: scaledIngredients,
          nutritionalInfo: scaledNutrition,
        },
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
}

export const recipeController = new RecipeController();
