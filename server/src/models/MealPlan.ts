import mongoose, { Schema, Document, Types } from 'mongoose';
import { MealPlan as IMealPlan, PlannedMeal, ShoppingListItem, MealPlanConstraints } from '../../../shared/types';

export interface MealPlanDocument extends Omit<IMealPlan, '_id'>, Document {}

const PlannedMealSchema = new Schema({
  date: { type: Date, required: true },
  mealType: { type: String, enum: ['breakfast', 'lunch', 'dinner', 'snack'], required: true },
  recipeId: { type: Schema.Types.ObjectId, ref: 'Recipe', required: true },
  servings: { type: Number, required: true, min: 1 },
  notes: { type: String },
});

const ShoppingListItemSchema = new Schema({
  ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  amount: { type: Number, required: true, min: 0 },
  unit: { type: String, required: true },
  estimatedPrice: { type: Number, required: true, min: 0 },
  priority: { type: Number, required: true, min: 1, max: 5 },
  store: { type: String },
  purchased: { type: Boolean, default: false },
});

const MealPlanConstraintsSchema = new Schema({
  dailyCalories: {
    min: { type: Number, required: true },
    max: { type: Number, required: true },
  },
  protein: {
    min: { type: Number, required: true },
    max: { type: Number, required: true },
  },
  carbs: {
    min: { type: Number, required: true },
    max: { type: Number, required: true },
  },
  fat: {
    min: { type: Number, required: true },
    max: { type: Number, required: true },
  },
  budget: { type: Number, required: true, min: 0 },
  dietaryRestrictions: [{ type: String }],
  allergies: [{ type: String }],
  preferredCuisines: [{ type: String }],
  maxComplexity: { type: Number, required: true, min: 1, max: 100 },
  maxPrepTime: { type: Number, required: true, min: 0 },
});

const NutritionalInfoSchema = new Schema({
  calories: { type: Number, required: true, min: 0 },
  protein: { type: Number, required: true, min: 0 },
  carbohydrates: { type: Number, required: true, min: 0 },
  fat: { type: Number, required: true, min: 0 },
  fiber: { type: Number, required: true, min: 0 },
  sugar: { type: Number, required: true, min: 0 },
  sodium: { type: Number, required: true, min: 0 },
  vitamins: { type: Map, of: Number, default: {} },
  minerals: { type: Map, of: Number, default: {} },
});

const MealPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true },
    meals: { type: [PlannedMealSchema], required: true },
    totalCost: { type: Number, required: true, min: 0 },
    nutritionalSummary: { type: NutritionalInfoSchema, required: true },
    shoppingList: { type: [ShoppingListItemSchema], required: true },
    optimizationScore: { type: Number, required: true, min: 0, max: 100 },
    constraints: { type: MealPlanConstraintsSchema, required: true },
  },
  {
    timestamps: true,
  }
);

MealPlanSchema.index({ userId: 1, startDate: -1 });
MealPlanSchema.index({ startDate: 1, endDate: 1 });

export const MealPlanModel = mongoose.model<MealPlanDocument>('MealPlan', MealPlanSchema);
