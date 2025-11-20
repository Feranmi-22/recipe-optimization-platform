import express from 'express';
import { mealPlanController } from '../controllers/mealPlanController';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.use(authenticate);

router.get('/', mealPlanController.getMealPlans);
router.get('/:id', mealPlanController.getMealPlanById);
router.post('/', mealPlanController.createMealPlan);
router.post('/generate', mealPlanController.generateMealPlan);
router.put('/:id', mealPlanController.updateMealPlan);
router.delete('/:id', mealPlanController.deleteMealPlan);
router.post('/:id/optimize', mealPlanController.optimizeMealPlan);
router.put('/:id/shopping-list', mealPlanController.updateShoppingListItem);

export default router;
