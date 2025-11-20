import dotenv from 'dotenv';
import { connectDatabase } from '../config/database';
import { IngredientModel } from '../models/Ingredient';
import { RecipeModel } from '../models/Recipe';
import { UserModel } from '../models/User';

dotenv.config();

async function seedDatabase() {
  try {
    await connectDatabase();

    console.log('Clearing existing data...');
    await IngredientModel.deleteMany({});
    await RecipeModel.deleteMany({});
    await UserModel.deleteMany({});

    console.log('Creating sample user...');
    const user = await UserModel.create({
      email: 'demo@example.com',
      password: 'password123',
      firstName: 'Demo',
      lastName: 'User',
      preferences: {
        cuisines: ['Italian', 'Mexican', 'Asian'],
        dietaryRestrictions: [],
        allergies: [],
        dislikedIngredients: [],
        spiceLevel: 5,
        sweetnessLevel: 5,
        texturePreferences: [],
      },
      nutritionalProfile: {
        dailyCalorieGoal: 2000,
        proteinGoal: 150,
        carbsGoal: 200,
        fatGoal: 65,
        fiberGoal: 30,
        activityLevel: 'moderate',
        healthGoals: ['maintain weight', 'build muscle'],
      },
      skillLevel: 50,
    });

    console.log('Creating sample ingredients...');

    const flour = await IngredientModel.create({
      name: 'All-Purpose Flour',
      category: 'grains',
      nutritionalInfo: {
        calories: 364,
        protein: 10,
        carbohydrates: 76,
        fat: 1,
        fiber: 3,
        sugar: 0.3,
        sodium: 2,
        vitamins: { 'B1': 0.5, 'B2': 0.3 },
        minerals: { 'Iron': 4.6, 'Magnesium': 22 },
      },
      averagePrice: 3.50,
      priceUnit: 'kg',
      seasonalityScore: 100,
      commonSubstitutes: [],
      chemicalProperties: {
        moistureContent: 12,
        fatContent: 1,
        acidityLevel: 7,
        flavorProfile: { sweet: 1, salty: 0, sour: 0, bitter: 0, umami: 0 },
      },
      allergens: ['gluten'],
    });

    const chicken = await IngredientModel.create({
      name: 'Chicken Breast',
      category: 'poultry',
      nutritionalInfo: {
        calories: 165,
        protein: 31,
        carbohydrates: 0,
        fat: 3.6,
        fiber: 0,
        sugar: 0,
        sodium: 74,
        vitamins: { 'B6': 0.5, 'B12': 0.3 },
        minerals: { 'Phosphorus': 220, 'Selenium': 27 },
      },
      averagePrice: 8.99,
      priceUnit: 'kg',
      seasonalityScore: 100,
      commonSubstitutes: [],
      chemicalProperties: {
        moistureContent: 65,
        fatContent: 3.6,
        proteinType: 'complete',
        acidityLevel: 6.5,
        flavorProfile: { sweet: 0, salty: 1, sour: 0, bitter: 0, umami: 6 },
      },
      allergens: [],
    });

    const tomato = await IngredientModel.create({
      name: 'Tomato',
      category: 'vegetables',
      nutritionalInfo: {
        calories: 18,
        protein: 0.9,
        carbohydrates: 3.9,
        fat: 0.2,
        fiber: 1.2,
        sugar: 2.6,
        sodium: 5,
        vitamins: { 'C': 14, 'A': 833, 'K': 7.9 },
        minerals: { 'Potassium': 237 },
      },
      averagePrice: 4.50,
      priceUnit: 'kg',
      seasonalityScore: 85,
      commonSubstitutes: [],
      chemicalProperties: {
        moistureContent: 95,
        fatContent: 0.2,
        acidityLevel: 4.5,
        flavorProfile: { sweet: 5, salty: 1, sour: 4, bitter: 1, umami: 6 },
      },
      allergens: [],
    });

    const rice = await IngredientModel.create({
      name: 'White Rice',
      category: 'grains',
      nutritionalInfo: {
        calories: 130,
        protein: 2.7,
        carbohydrates: 28,
        fat: 0.3,
        fiber: 0.4,
        sugar: 0.1,
        sodium: 1,
        vitamins: { 'B1': 0.07 },
        minerals: { 'Iron': 0.2 },
      },
      averagePrice: 2.50,
      priceUnit: 'kg',
      seasonalityScore: 100,
      commonSubstitutes: [],
      chemicalProperties: {
        moistureContent: 12,
        fatContent: 0.3,
        acidityLevel: 7,
        flavorProfile: { sweet: 2, salty: 0, sour: 0, bitter: 0, umami: 1 },
      },
      allergens: [],
    });

    const cheese = await IngredientModel.create({
      name: 'Mozzarella Cheese',
      category: 'dairy',
      nutritionalInfo: {
        calories: 280,
        protein: 28,
        carbohydrates: 3,
        fat: 17,
        fiber: 0,
        sugar: 1,
        sodium: 627,
        vitamins: { 'A': 676, 'B12': 2.28 },
        minerals: { 'Calcium': 731, 'Phosphorus': 508 },
      },
      averagePrice: 12.99,
      priceUnit: 'kg',
      seasonalityScore: 100,
      commonSubstitutes: [],
      chemicalProperties: {
        moistureContent: 50,
        fatContent: 17,
        proteinType: 'complete',
        acidityLevel: 5.2,
        flavorProfile: { sweet: 2, salty: 6, sour: 2, bitter: 0, umami: 7 },
      },
      allergens: ['dairy'],
    });

    const oliveoil = await IngredientModel.create({
      name: 'Olive Oil',
      category: 'oils',
      nutritionalInfo: {
        calories: 884,
        protein: 0,
        carbohydrates: 0,
        fat: 100,
        fiber: 0,
        sugar: 0,
        sodium: 2,
        vitamins: { 'E': 14.35, 'K': 60.2 },
        minerals: {},
      },
      averagePrice: 15.99,
      priceUnit: 'l',
      seasonalityScore: 100,
      commonSubstitutes: [],
      chemicalProperties: {
        moistureContent: 0,
        fatContent: 100,
        acidityLevel: 7,
        flavorProfile: { sweet: 1, salty: 0, sour: 1, bitter: 2, umami: 1 },
      },
      allergens: [],
    });

    console.log('Creating sample recipes...');

    await RecipeModel.create({
      name: 'Classic Margherita Pizza',
      description: 'Traditional Italian pizza with tomato sauce, mozzarella, and fresh basil. A simple yet delicious classic.',
      ingredients: [
        { ingredientId: flour._id, amount: 300, unit: 'g', optional: false },
        { ingredientId: tomato._id, amount: 200, unit: 'g', optional: false },
        { ingredientId: cheese._id, amount: 150, unit: 'g', optional: false },
        { ingredientId: oliveoil._id, amount: 30, unit: 'ml', optional: false },
      ],
      steps: [
        { stepNumber: 1, instruction: 'Mix flour with water and yeast to form dough', duration: 10, type: 'prep' },
        { stepNumber: 2, instruction: 'Let dough rise for 1 hour', duration: 60, type: 'passive' },
        { stepNumber: 3, instruction: 'Roll out dough and add toppings', duration: 10, type: 'prep' },
        { stepNumber: 4, instruction: 'Bake in oven at 450°F', duration: 15, type: 'active', temperature: 450, equipment: ['oven'] },
      ],
      servings: 2,
      prepTime: 20,
      cookTime: 75,
      totalTime: 95,
      difficulty: 45,
      cuisine: 'Italian',
      dietaryTags: ['vegetarian'],
      nutritionalInfo: {
        calories: 825,
        protein: 35,
        carbohydrates: 95,
        fat: 35,
        fiber: 5,
        sugar: 6,
        sodium: 850,
        vitamins: {},
        minerals: {},
      },
      estimatedCost: 6.50,
      author: user._id,
      variations: [],
      rating: 4.7,
      reviewCount: 124,
    });

    await RecipeModel.create({
      name: 'Grilled Chicken with Rice',
      description: 'Healthy grilled chicken breast served with fluffy white rice. Perfect for a balanced meal.',
      ingredients: [
        { ingredientId: chicken._id, amount: 400, unit: 'g', optional: false },
        { ingredientId: rice._id, amount: 200, unit: 'g', optional: false },
        { ingredientId: oliveoil._id, amount: 15, unit: 'ml', optional: false },
      ],
      steps: [
        { stepNumber: 1, instruction: 'Season chicken with salt and pepper', duration: 5, type: 'prep' },
        { stepNumber: 2, instruction: 'Grill chicken for 6 minutes per side', duration: 12, type: 'active', temperature: 375, equipment: ['grill'] },
        { stepNumber: 3, instruction: 'Cook rice according to package instructions', duration: 20, type: 'active' },
        { stepNumber: 4, instruction: 'Serve chicken over rice', duration: 2, type: 'prep' },
      ],
      servings: 2,
      prepTime: 5,
      cookTime: 32,
      totalTime: 37,
      difficulty: 30,
      cuisine: 'American',
      dietaryTags: ['high-protein', 'gluten-free'],
      nutritionalInfo: {
        calories: 520,
        protein: 65,
        carbohydrates: 56,
        fat: 8,
        fiber: 0.8,
        sugar: 0.2,
        sodium: 160,
        vitamins: {},
        minerals: {},
      },
      estimatedCost: 8.25,
      author: user._id,
      variations: [],
      rating: 4.5,
      reviewCount: 89,
    });

    await RecipeModel.create({
      name: 'Simple Pasta Pomodoro',
      description: 'Classic Italian pasta with fresh tomato sauce. Light, flavorful, and easy to make.',
      ingredients: [
        { ingredientId: flour._id, amount: 250, unit: 'g', optional: false },
        { ingredientId: tomato._id, amount: 400, unit: 'g', optional: false },
        { ingredientId: oliveoil._id, amount: 40, unit: 'ml', optional: false },
      ],
      steps: [
        { stepNumber: 1, instruction: 'Boil water and cook pasta', duration: 10, type: 'active' },
        { stepNumber: 2, instruction: 'Sauté tomatoes with olive oil and garlic', duration: 8, type: 'active' },
        { stepNumber: 3, instruction: 'Toss pasta with sauce', duration: 2, type: 'prep' },
      ],
      servings: 2,
      prepTime: 5,
      cookTime: 18,
      totalTime: 23,
      difficulty: 25,
      cuisine: 'Italian',
      dietaryTags: ['vegan', 'vegetarian'],
      nutritionalInfo: {
        calories: 480,
        protein: 12,
        carbohydrates: 82,
        fat: 12,
        fiber: 6,
        sugar: 8,
        sodium: 25,
        vitamins: {},
        minerals: {},
      },
      estimatedCost: 4.75,
      author: user._id,
      variations: [],
      rating: 4.3,
      reviewCount: 67,
    });

    await RecipeModel.create({
      name: 'Chicken Parmesan',
      description: 'Breaded chicken breast topped with tomato sauce and melted mozzarella cheese.',
      ingredients: [
        { ingredientId: chicken._id, amount: 500, unit: 'g', optional: false },
        { ingredientId: flour._id, amount: 100, unit: 'g', optional: false },
        { ingredientId: tomato._id, amount: 250, unit: 'g', optional: false },
        { ingredientId: cheese._id, amount: 100, unit: 'g', optional: false },
        { ingredientId: oliveoil._id, amount: 50, unit: 'ml', optional: false },
      ],
      steps: [
        { stepNumber: 1, instruction: 'Bread chicken with flour and seasonings', duration: 10, type: 'prep' },
        { stepNumber: 2, instruction: 'Fry chicken until golden brown', duration: 8, type: 'active' },
        { stepNumber: 3, instruction: 'Top with sauce and cheese, bake', duration: 15, type: 'active', temperature: 375, equipment: ['oven'] },
      ],
      servings: 3,
      prepTime: 15,
      cookTime: 23,
      totalTime: 38,
      difficulty: 55,
      cuisine: 'Italian',
      dietaryTags: [],
      nutritionalInfo: {
        calories: 685,
        protein: 58,
        carbohydrates: 42,
        fat: 28,
        fiber: 3,
        sugar: 5,
        sodium: 780,
        vitamins: {},
        minerals: {},
      },
      estimatedCost: 12.50,
      author: user._id,
      variations: [],
      rating: 4.8,
      reviewCount: 203,
    });

    await RecipeModel.create({
      name: 'Vegetarian Fried Rice',
      description: 'Flavorful fried rice with mixed vegetables. Quick, easy, and delicious.',
      ingredients: [
        { ingredientId: rice._id, amount: 300, unit: 'g', optional: false },
        { ingredientId: tomato._id, amount: 100, unit: 'g', optional: false },
        { ingredientId: oliveoil._id, amount: 25, unit: 'ml', optional: false },
      ],
      steps: [
        { stepNumber: 1, instruction: 'Cook rice and let it cool', duration: 25, type: 'active' },
        { stepNumber: 2, instruction: 'Stir-fry vegetables in hot oil', duration: 5, type: 'active' },
        { stepNumber: 3, instruction: 'Add rice and toss everything together', duration: 5, type: 'active' },
      ],
      servings: 2,
      prepTime: 10,
      cookTime: 35,
      totalTime: 45,
      difficulty: 35,
      cuisine: 'Asian',
      dietaryTags: ['vegan', 'vegetarian'],
      nutritionalInfo: {
        calories: 410,
        protein: 8,
        carbohydrates: 75,
        fat: 10,
        fiber: 2,
        sugar: 3,
        sodium: 15,
        vitamins: {},
        minerals: {},
      },
      estimatedCost: 3.85,
      author: user._id,
      variations: [],
      rating: 4.2,
      reviewCount: 52,
    });

    console.log('Database seeded successfully!');
    console.log(`Created 6 ingredients`);
    console.log(`Created 5 recipes`);
    console.log(`Created 1 user (email: demo@example.com, password: password123)`);

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();
