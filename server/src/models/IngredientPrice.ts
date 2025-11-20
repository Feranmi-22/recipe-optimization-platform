import mongoose, { Schema, Document, Types } from 'mongoose';
import { IngredientPrice as IIngredientPrice } from '../../../shared/types';

export interface IngredientPriceDocument extends Omit<IIngredientPrice, '_id'>, Document {}

const IngredientPriceSchema = new Schema(
  {
    ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true, index: true },
    store: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    timestamp: { type: Date, required: true, default: Date.now, index: true },
    url: { type: String },
  },
  {
    timestamps: false,
  }
);

IngredientPriceSchema.index({ ingredientId: 1, store: 1, timestamp: -1 });
IngredientPriceSchema.index({ timestamp: -1 });

export const IngredientPriceModel = mongoose.model<IngredientPriceDocument>('IngredientPrice', IngredientPriceSchema);
