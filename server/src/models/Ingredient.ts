import mongoose, { Schema, Document } from 'mongoose';
import { Ingredient as IIngredient, ChemicalProperties, FlavorProfile } from '../../../shared/types';

export interface IngredientDocument extends Omit<IIngredient, '_id'>, Document {}

const FlavorProfileSchema = new Schema<FlavorProfile>({
  sweet: { type: Number, required: true, min: 0, max: 10 },
  salty: { type: Number, required: true, min: 0, max: 10 },
  sour: { type: Number, required: true, min: 0, max: 10 },
  bitter: { type: Number, required: true, min: 0, max: 10 },
  umami: { type: Number, required: true, min: 0, max: 10 },
});

const ChemicalPropertiesSchema = new Schema<ChemicalProperties>({
  moistureContent: { type: Number, required: true, min: 0, max: 100 },
  fatContent: { type: Number, required: true, min: 0, max: 100 },
  proteinType: { type: String },
  acidityLevel: { type: Number, required: true, min: 0, max: 14 },
  flavorProfile: { type: FlavorProfileSchema, required: true },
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

const IngredientSchema = new Schema<IngredientDocument>(
  {
    name: { type: String, required: true, unique: true, index: true },
    category: { type: String, required: true, index: true },
    nutritionalInfo: { type: NutritionalInfoSchema, required: true },
    averagePrice: { type: Number, required: true, min: 0 },
    priceUnit: { type: String, required: true },
    seasonalityScore: { type: Number, required: true, min: 0, max: 100 },
    commonSubstitutes: [{ type: Schema.Types.ObjectId, ref: 'Ingredient' }],
    chemicalProperties: { type: ChemicalPropertiesSchema, required: true },
    allergens: [{ type: String }],
  },
  {
    timestamps: true,
  }
);

IngredientSchema.index({ name: 'text', category: 'text' });
IngredientSchema.index({ category: 1, seasonalityScore: -1 });

export const IngredientModel = mongoose.model<IngredientDocument>('Ingredient', IngredientSchema);
