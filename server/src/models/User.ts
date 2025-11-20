import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { User as IUser, UserPreferences, NutritionalProfile } from '../../../shared/types';

export interface UserDocument extends Omit<IUser, '_id'>, Document {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserPreferencesSchema = new Schema<UserPreferences>({
  cuisines: [{ type: String }],
  dietaryRestrictions: [{ type: String }],
  allergies: [{ type: String }],
  dislikedIngredients: [{ type: String }],
  spiceLevel: { type: Number, min: 0, max: 10, default: 5 },
  sweetnessLevel: { type: Number, min: 0, max: 10, default: 5 },
  texturePreferences: [{ type: String }],
});

const NutritionalProfileSchema = new Schema<NutritionalProfile>({
  dailyCalorieGoal: { type: Number, required: true, min: 0 },
  proteinGoal: { type: Number, required: true, min: 0 },
  carbsGoal: { type: Number, required: true, min: 0 },
  fatGoal: { type: Number, required: true, min: 0 },
  fiberGoal: { type: Number, required: true, min: 0 },
  activityLevel: { type: String, required: true },
  healthGoals: [{ type: String }],
});

const UserSchema = new Schema<UserDocument>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    password: { type: String, required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    preferences: { type: UserPreferencesSchema, required: true },
    nutritionalProfile: { type: NutritionalProfileSchema, required: true },
    skillLevel: { type: Number, required: true, min: 1, max: 100, default: 50 },
  },
  {
    timestamps: true,
  }
);

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const UserModel = mongoose.model<UserDocument>('User', UserSchema);
