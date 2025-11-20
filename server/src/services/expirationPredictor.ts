import { Ingredient } from '../../../shared/types';

interface SpoilageFactors {
  baseShelfLife: number;
  temperatureFactor: number;
  openedFactor: number;
  moistureFactor: number;
}

export class ExpirationPredictor {

  predictSpoilageDate(
    ingredient: Ingredient,
    purchaseDate: Date,
    storage: {
      location: 'refrigerator' | 'freezer' | 'pantry' | 'counter';
      isOpened: boolean;
    },
    expirationDate?: Date
  ): Date {
    const factors = this.getSpoilageFactors(ingredient, storage);

    let predictedDays = factors.baseShelfLife;

    predictedDays *= factors.temperatureFactor;

    if (storage.isOpened) {
      predictedDays *= factors.openedFactor;
    }

    predictedDays *= factors.moistureFactor;

    if (expirationDate) {
      const daysUntilExpiration = Math.ceil(
        (expirationDate.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      predictedDays = Math.min(predictedDays, daysUntilExpiration);
    }

    const spoilageDate = new Date(purchaseDate);
    spoilageDate.setDate(spoilageDate.getDate() + Math.floor(predictedDays));

    return spoilageDate;
  }


  private getSpoilageFactors(
    ingredient: Ingredient,
    storage: { location: string; isOpened: boolean }
  ): SpoilageFactors {
    const baseShelfLife = this.getBaseShelfLife(ingredient.category);

    const temperatureFactor = this.getTemperatureFactor(storage.location, ingredient.category);

    const openedFactor = storage.isOpened ? this.getOpenedFactor(ingredient.category) : 1;

    const moistureFactor = this.getMoistureFactor(ingredient.chemicalProperties.moistureContent);

    return {
      baseShelfLife,
      temperatureFactor,
      openedFactor,
      moistureFactor,
    };
  }


  private getBaseShelfLife(category: string): number {
    const shelfLives: { [key: string]: number } = {
      'dairy': 7,
      'meat': 3,
      'poultry': 2,
      'seafood': 2,
      'eggs': 21,
      'vegetables': 7,
      'fruits': 5,
      'leafy greens': 5,
      'grains': 365,
      'legumes': 730,
      'nuts': 180,
      'oils': 365,
      'spices': 730,
      'condiments': 180,
      'baked goods': 7,
      'frozen': 90,
    };

    return shelfLives[category.toLowerCase()] || 14;
  }

  private getTemperatureFactor(location: string, category: string): number {
    const factors: { [key: string]: { [key: string]: number } } = {
      'freezer': {
        'meat': 20,
        'poultry': 20,
        'seafood': 15,
        'vegetables': 8,
        'fruits': 8,
        'default': 10,
      },
      'refrigerator': {
        'meat': 1,
        'poultry': 1,
        'seafood': 1,
        'dairy': 1,
        'vegetables': 1.2,
        'fruits': 1.5,
        'default': 1,
      },
      'pantry': {
        'grains': 1,
        'legumes': 1,
        'nuts': 1,
        'oils': 1,
        'spices': 1,
        'condiments': 1,
        'default': 0.5,
      },
      'counter': {
        'fruits': 1,
        'vegetables': 0.8,
        'baked goods': 1,
        'default': 0.3,
      },
    };

    return factors[location.toLowerCase()]?.[category.toLowerCase()] ||
           factors[location.toLowerCase()]?.['default'] || 0.5;
  }


  private getOpenedFactor(category: string): number {
    const factors: { [key: string]: number } = {
      'dairy': 0.5,
      'condiments': 0.7,
      'oils': 0.8,
      'nuts': 0.6,
      'grains': 0.8,
      'spices': 0.9,
    };

    return factors[category.toLowerCase()] || 0.7;
  }


  private getMoistureFactor(moistureContent: number): number {
    if (moistureContent >= 80) return 0.6;
    if (moistureContent >= 60) return 0.8;
    if (moistureContent >= 40) return 0.9;
    if (moistureContent >= 20) return 1.0;
    return 1.2;
  }


  calculateShelfLifePercentage(purchaseDate: Date, predictedSpoilageDate: Date, currentDate: Date = new Date()): number {
    const totalShelfLife = predictedSpoilageDate.getTime() - purchaseDate.getTime();
    const remainingTime = predictedSpoilageDate.getTime() - currentDate.getTime();

    const percentage = (remainingTime / totalShelfLife) * 100;

    return Math.max(0, Math.min(100, Math.round(percentage)));
  }


  getUrgencyLevel(shelfLifePercentage: number): 'urgent' | 'soon' | 'moderate' | 'fresh' {
    if (shelfLifePercentage <= 20) return 'urgent';
    if (shelfLifePercentage <= 40) return 'soon';
    if (shelfLifePercentage <= 70) return 'moderate';
    return 'fresh';
  }


  getExpiringItems(
    inventory: Array<{
      ingredientId: string;
      predictedSpoilageDate: Date;
      purchaseDate: Date;
    }>,
    daysThreshold: number = 3
  ): string[] {
    const currentDate = new Date();
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);

    return inventory
      .filter(item => {
        const spoilageDate = new Date(item.predictedSpoilageDate);
        return spoilageDate <= thresholdDate && spoilageDate >= currentDate;
      })
      .map(item => item.ingredientId);
  }
}

export const expirationPredictor = new ExpirationPredictor();
