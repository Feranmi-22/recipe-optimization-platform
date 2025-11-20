import mongoose, { Schema, Document, Types } from 'mongoose';
import { InventoryItem as IInventoryItem } from '../../../shared/types';

export interface InventoryDocument extends Omit<IInventoryItem, '_id'>, Document {}

const InventorySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ingredientId: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true },
    amount: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    purchaseDate: { type: Date, required: true },
    expirationDate: { type: Date },
    predictedSpoilageDate: { type: Date, required: true, index: true },
    location: { type: String, required: true },
    isOpened: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

InventorySchema.index({ userId: 1, ingredientId: 1 });
InventorySchema.index({ userId: 1, predictedSpoilageDate: 1 });

export const InventoryModel = mongoose.model<InventoryDocument>('Inventory', InventorySchema);
