import { Request, Response } from 'express';
import { MealPlanModel } from '../models/MealPlan';
import { mealPlanOptimizer } from '../algorithms/mealPlanOptimizer';

export class MealPlanController {
  async createMealPlan(req: Request, res: Response) {
    try {
      const mealPlanData = req.body;
      mealPlanData.userId = (req as any).user.id;

      const mealPlan = await MealPlanModel.create(mealPlanData);
      res.status(201).json({ success: true, data: mealPlan });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async generateMealPlan(req: Request, res: Response) {
    try {
      const { startDate, endDate, constraints } = req.body;
      const userId = (req as any).user.id;

      const result = await mealPlanOptimizer.generateMealPlan(
        userId,
        new Date(startDate),
        new Date(endDate),
        constraints
      );

      const savedMealPlan = await MealPlanModel.create(result.mealPlan);

      res.status(201).json({
        success: true,
        data: {
          mealPlan: savedMealPlan,
          score: result.score,
          constraintsSatisfied: result.constraintsSatisfied,
          violations: result.violations,
          suggestions: result.suggestions,
        },
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async getMealPlans(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const { startDate, endDate, page = 1, limit = 10 } = req.query;

      const query: any = { userId };

      if (startDate || endDate) {
        query.startDate = {};
        if (startDate) query.startDate.$gte = new Date(startDate as string);
        if (endDate) query.startDate.$lte = new Date(endDate as string);
      }

      const mealPlans = await MealPlanModel.find(query)
        .populate('meals.recipeId')
        .skip((Number(page) - 1) * Number(limit))
        .limit(Number(limit))
        .sort({ startDate: -1 });

      const total = await MealPlanModel.countDocuments(query);

      res.json({
        success: true,
        data: mealPlans,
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

  async getMealPlanById(req: Request, res: Response) {
    try {
      const mealPlan = await MealPlanModel.findById(req.params.id)
        .populate('meals.recipeId')
        .populate('shoppingList.ingredientId');

      if (!mealPlan) {
        return res.status(404).json({ success: false, error: 'Meal plan not found' });
      }

      if (mealPlan.userId.toString() !== (req as any).user.id) {
        return res.status(403).json({ success: false, error: 'Not authorized' });
      }

      res.json({ success: true, data: mealPlan });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async updateMealPlan(req: Request, res: Response) {
    try {
      const mealPlan = await MealPlanModel.findById(req.params.id);

      if (!mealPlan) {
        return res.status(404).json({ success: false, error: 'Meal plan not found' });
      }

      if (mealPlan.userId.toString() !== (req as any).user.id) {
        return res.status(403).json({ success: false, error: 'Not authorized' });
      }

      const updatedMealPlan = await MealPlanModel.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      );

      res.json({ success: true, data: updatedMealPlan });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async deleteMealPlan(req: Request, res: Response) {
    try {
      const mealPlan = await MealPlanModel.findById(req.params.id);

      if (!mealPlan) {
        return res.status(404).json({ success: false, error: 'Meal plan not found' });
      }

      if (mealPlan.userId.toString() !== (req as any).user.id) {
        return res.status(403).json({ success: false, error: 'Not authorized' });
      }

      await MealPlanModel.findByIdAndDelete(req.params.id);

      res.json({ success: true, data: {} });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async optimizeMealPlan(req: Request, res: Response) {
    try {
      const mealPlan = await MealPlanModel.findById(req.params.id);

      if (!mealPlan) {
        return res.status(404).json({ success: false, error: 'Meal plan not found' });
      }

      if (mealPlan.userId.toString() !== (req as any).user.id) {
        return res.status(403).json({ success: false, error: 'Not authorized' });
      }

      const { goal } = req.body;

      const result = await mealPlanOptimizer.optimizeExistingPlan(mealPlan, goal);

      await MealPlanModel.findByIdAndUpdate(req.params.id, result.mealPlan);

      res.json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async updateShoppingListItem(req: Request, res: Response) {
    try {
      const mealPlan = await MealPlanModel.findById(req.params.id);

      if (!mealPlan) {
        return res.status(404).json({ success: false, error: 'Meal plan not found' });
      }

      if (mealPlan.userId.toString() !== (req as any).user.id) {
        return res.status(403).json({ success: false, error: 'Not authorized' });
      }

      const { ingredientId, purchased } = req.body;

      const item = mealPlan.shoppingList.find(
        item => item.ingredientId.toString() === ingredientId
      );

      if (!item) {
        return res.status(404).json({ success: false, error: 'Shopping list item not found' });
      }

      item.purchased = purchased;

      await mealPlan.save();

      res.json({ success: true, data: mealPlan });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
}

export const mealPlanController = new MealPlanController();
