// Shared types used across frontend and backend

export interface NutritionalInfo {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  vitamins: { [key: string]: number };
  minerals: { [key: string]: number };
}

export interface Ingredient {
  _id?: string;
  name: string;
  category: string;
  nutritionalInfo: NutritionalInfo;
  averagePrice: number;
  priceUnit: string;
  seasonalityScore: number;
  commonSubstitutes: string[];
  chemicalProperties: ChemicalProperties;
  allergens: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ChemicalProperties {
  moistureContent: number;
  fatContent: number;
  proteinType?: string;
  acidityLevel: number;
  flavorProfile: FlavorProfile;
}

export interface FlavorProfile {
  sweet: number;
  salty: number;
  sour: number;
  bitter: number;
  umami: number;
}

export interface RecipeIngredient {
  ingredientId: string;
  ingredient?: Ingredient;
  amount: number;
  unit: string;
  preparation?: string;
  optional: boolean;
}

export interface RecipeStep {
  stepNumber: number;
  instruction: string;
  duration: number;
  type: 'prep' | 'active' | 'passive';
  temperature?: number;
  equipment?: string[];
}

export interface Recipe {
  _id?: string;
  name: string;
  description: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  servings: number;
  prepTime: number;
  cookTime: number;
  totalTime: number;
  difficulty: number;
  cuisine: string;
  dietaryTags: string[];
  nutritionalInfo: NutritionalInfo;
  estimatedCost: number;
  author: string;
  parentRecipeId?: string;
  variations: RecipeVariation[];
  rating: number;
  reviewCount: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface RecipeVariation {
  _id?: string;
  userId: string;
  modifications: string;
  rating: number;
  notes: string;
  createdAt: Date;
}

export interface MealPlan {
  _id?: string;
  userId: string;
  name: string;
  startDate: Date;
  endDate: Date;
  meals: PlannedMeal[];
  totalCost: number;
  nutritionalSummary: NutritionalInfo;
  shoppingList: ShoppingListItem[];
  optimizationScore: number;
  constraints: MealPlanConstraints;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PlannedMeal {
  date: Date;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  recipeId: string;
  recipe?: Recipe;
  servings: number;
  notes?: string;
}

export interface ShoppingListItem {
  ingredientId: string;
  ingredient?: Ingredient;
  amount: number;
  unit: string;
  estimatedPrice: number;
  priority: number;
  store?: string;
  purchased: boolean;
}

export interface MealPlanConstraints {
  dailyCalories: { min: number; max: number };
  protein: { min: number; max: number };
  carbs: { min: number; max: number };
  fat: { min: number; max: number };
  budget: number;
  dietaryRestrictions: string[];
  allergies: string[];
  preferredCuisines: string[];
  maxComplexity: number;
  maxPrepTime: number;
}

export interface InventoryItem {
  _id?: string;
  userId: string;
  ingredientId: string;
  ingredient?: Ingredient;
  amount: number;
  unit: string;
  purchaseDate: Date;
  expirationDate?: Date;
  predictedSpoilageDate: Date;
  location: string;
  isOpened: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface User {
  _id?: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  preferences: UserPreferences;
  nutritionalProfile: NutritionalProfile;
  skillLevel: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserPreferences {
  cuisines: string[];
  dietaryRestrictions: string[];
  allergies: string[];
  dislikedIngredients: string[];
  spiceLevel: number;
  sweetnessLevel: number;
  texturePreferences: string[];
}

export interface NutritionalProfile {
  dailyCalorieGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
  fiberGoal: number;
  activityLevel: string;
  healthGoals: string[];
}

export interface IngredientPrice {
  _id?: string;
  ingredientId: string;
  store: string;
  price: number;
  unit: string;
  timestamp: Date;
  url?: string;
}

export interface SubstitutionMatch {
  ingredientId: string;
  ingredient: Ingredient;
  similarityScore: number;
  conversionRatio: number;
  notes: string;
}

export interface OptimizationResult {
  optimizedRecipe: Recipe;
  changes: RecipeChange[];
  nutritionalDelta: Partial<NutritionalInfo>;
  costDelta: number;
  score: number;
}

export interface RecipeChange {
  type: 'substitute' | 'adjust' | 'remove' | 'add';
  description: string;
  originalIngredient?: RecipeIngredient;
  newIngredient?: RecipeIngredient;
}

export interface MealPlanOptimizationResult {
  mealPlan: MealPlan;
  score: number;
  constraintsSatisfied: boolean;
  violations: string[];
  suggestions: string[];
}
