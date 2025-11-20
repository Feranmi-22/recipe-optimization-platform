import express from 'express';
import { recipeController } from '../controllers/recipeController';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.get('/', recipeController.getRecipes);
router.get('/:id', recipeController.getRecipeById);
router.post('/', authenticate, recipeController.createRecipe);
router.put('/:id', authenticate, recipeController.updateRecipe);
router.delete('/:id', authenticate, recipeController.deleteRecipe);
router.post('/:id/optimize', authenticate, recipeController.optimizeRecipe);
router.post('/:id/fork', authenticate, recipeController.forkRecipe);
router.post('/:id/scale', recipeController.scaleRecipe);

export default router;
