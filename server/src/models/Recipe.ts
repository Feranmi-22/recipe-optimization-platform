import mongoose, { Schema, Document, Types } from 'mongoose';
import { Recipe as IRecipe, RecipeIngredient, RecipeStep, RecipeVariation } from '../../../shared/types';

export interface RecipeDocument extends Omit<IRecipe, '_id'>, Document {}

const RecipeIngredientSchema = new Schema({
  ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  amount: { type: Number, required: true, min: 0 },
  unit: { type: String, required: true },
  preparation: { type: String },
  optional: { type: Boolean, default: false },
});

const RecipeStepSchema = new Schema({
  stepNumber: { type: Number, required: true, min: 1 },
  instruction: { type: String, required: true },
  duration: { type: Number, required: true, min: 0 },
  type: { type: String, enum: ['prep', 'active', 'passive'], required: true },
  temperature: { type: Number },
  equipment: [{ type: String }],
});

const RecipeVariationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  modifications: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5 },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now },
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

const RecipeSchema = new Schema(
  {
    name: { type: String, required: true, index: true },
    description: { type: String, required: true },
    ingredients: { type: [RecipeIngredientSchema], required: true },
    steps: { type: [RecipeStepSchema], required: true },
    servings: { type: Number, required: true, min: 1 },
    prepTime: { type: Number, required: true, min: 0 },
    cookTime: { type: Number, required: true, min: 0 },
    totalTime: { type: Number, required: true, min: 0 },
    difficulty: { type: Number, required: true, min: 1, max: 100 },
    cuisine: { type: String, required: true, index: true },
    dietaryTags: [{ type: String, index: true }],
    nutritionalInfo: { type: NutritionalInfoSchema, required: true },
    estimatedCost: { type: Number, required: true, min: 0 },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    parentRecipeId: { type: Schema.Types.ObjectId, ref: 'Recipe' },
    variations: [{ type: RecipeVariationSchema }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
  }
);

RecipeSchema.index({ name: 'text', description: 'text', cuisine: 'text' });
RecipeSchema.index({ cuisine: 1, difficulty: 1 });
RecipeSchema.index({ 'dietaryTags': 1 });
RecipeSchema.index({ rating: -1, reviewCount: -1 });

export const RecipeModel = mongoose.model<RecipeDocument>('Recipe', RecipeSchema);
