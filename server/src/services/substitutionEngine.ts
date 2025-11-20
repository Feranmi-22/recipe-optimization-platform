import { Ingredient, SubstitutionMatch, ChemicalProperties, FlavorProfile } from '../../../shared/types';
import { IngredientModel } from '../models/Ingredient';

export class SubstitutionEngine {
 
  private calculateChemicalSimilarity(ing1: ChemicalProperties, ing2: ChemicalProperties): number {
    const moistureDiff = Math.abs(ing1.moistureContent - ing2.moistureContent) / 100;
    const fatDiff = Math.abs(ing1.fatContent - ing2.fatContent) / 100;
    const acidityDiff = Math.abs(ing1.acidityLevel - ing2.acidityLevel) / 14;

    const flavorScore = this.calculateFlavorSimilarity(ing1.flavorProfile, ing2.flavorProfile);

    const chemicalScore = 1 - (moistureDiff + fatDiff + acidityDiff) / 3;

    return (chemicalScore * 0.6) + (flavorScore * 0.4);
  }


  private calculateFlavorSimilarity(flavor1: FlavorProfile, flavor2: FlavorProfile): number {
    const distance = Math.sqrt(
      Math.pow(flavor1.sweet - flavor2.sweet, 2) +
      Math.pow(flavor1.salty - flavor2.salty, 2) +
      Math.pow(flavor1.sour - flavor2.sour, 2) +
      Math.pow(flavor1.bitter - flavor2.bitter, 2) +
      Math.pow(flavor1.umami - flavor2.umami, 2)
    );

    const maxDistance = Math.sqrt(5 * Math.pow(10, 2));
    return 1 - (distance / maxDistance);
  }


  private calculateNutritionalSimilarity(ing1: Ingredient, ing2: Ingredient): number {
    const n1 = ing1.nutritionalInfo;
    const n2 = ing2.nutritionalInfo;

    const calorieDiff = Math.abs(n1.calories - n2.calories) / Math.max(n1.calories, n2.calories, 1);
    const proteinDiff = Math.abs(n1.protein - n2.protein) / Math.max(n1.protein, n2.protein, 1);
    const carbDiff = Math.abs(n1.carbohydrates - n2.carbohydrates) / Math.max(n1.carbohydrates, n2.carbohydrates, 1);
    const fatDiff = Math.abs(n1.fat - n2.fat) / Math.max(n1.fat, n2.fat, 1);

    return 1 - (calorieDiff + proteinDiff + carbDiff + fatDiff) / 4;
  }


  private calculateConversionRatio(original: Ingredient, substitute: Ingredient): number {
    const moistureRatio = original.chemicalProperties.moistureContent / substitute.chemicalProperties.moistureContent;
    const fatRatio = (original.chemicalProperties.fatContent + 1) / (substitute.chemicalProperties.fatContent + 1);

    return (moistureRatio + fatRatio) / 2;
  }


  async findSubstitutes(
    ingredientId: string,
    options: {
      category?: string;
      allergenFree?: string[];
      maxPriceDifference?: number;
      minSimilarity?: number;
    } = {}
  ): Promise<SubstitutionMatch[]> {
    const { category, allergenFree = [], maxPriceDifference, minSimilarity = 0.6 } = options;

    const originalIngredient = await IngredientModel.findById(ingredientId);
    if (!originalIngredient) {
      throw new Error('Original ingredient not found');
    }

    const query: any = {
      _id: { $ne: ingredientId },
      category: category || originalIngredient.category,
    };

    if (allergenFree.length > 0) {
      query.allergens = { $nin: allergenFree };
    }

    if (maxPriceDifference !== undefined) {
      const minPrice = originalIngredient.averagePrice * (1 - maxPriceDifference);
      const maxPrice = originalIngredient.averagePrice * (1 + maxPriceDifference);
      query.averagePrice = { $gte: minPrice, $lte: maxPrice };
    }

    const candidates = await IngredientModel.find(query).limit(50);

    const matches: SubstitutionMatch[] = [];

    for (const candidate of candidates) {
      const chemicalScore = this.calculateChemicalSimilarity(
        originalIngredient.chemicalProperties,
        candidate.chemicalProperties
      );

      const nutritionalScore = this.calculateNutritionalSimilarity(
        originalIngredient.toObject(),
        candidate.toObject()
      );

      const categoryMatch = candidate.category === originalIngredient.category ? 1 : 0.5;

      const similarityScore = (chemicalScore * 0.4) + (nutritionalScore * 0.4) + (categoryMatch * 0.2);

      if (similarityScore >= minSimilarity) {
        const conversionRatio = this.calculateConversionRatio(
          originalIngredient.toObject(),
          candidate.toObject()
        );

        matches.push({
          ingredientId: candidate._id.toString(),
          ingredient: candidate.toObject(),
          similarityScore: Math.round(similarityScore * 100) / 100,
          conversionRatio: Math.round(conversionRatio * 100) / 100,
          notes: this.generateSubstitutionNotes(originalIngredient.toObject(), candidate.toObject(), conversionRatio),
        });
      }
    }

    return matches.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, 10);
  }


  private generateSubstitutionNotes(original: Ingredient, substitute: Ingredient, ratio: number): string {
    const notes: string[] = [];

    if (Math.abs(ratio - 1) > 0.1) {
      notes.push(`Use ${ratio.toFixed(2)}x the amount of ${substitute.name}`);
    }

    const moistureDiff = substitute.chemicalProperties.moistureContent - original.chemicalProperties.moistureContent;
    if (Math.abs(moistureDiff) > 20) {
      if (moistureDiff > 0) {
        notes.push('Substitute has higher moisture - may need to reduce liquid in recipe');
      } else {
        notes.push('Substitute is drier - may need to add extra liquid');
      }
    }

    const fatDiff = substitute.chemicalProperties.fatContent - original.chemicalProperties.fatContent;
    if (Math.abs(fatDiff) > 15) {
      if (fatDiff > 0) {
        notes.push('Substitute has higher fat content - texture will be richer');
      } else {
        notes.push('Substitute has lower fat content - texture may be less rich');
      }
    }

    if (notes.length === 0) {
      notes.push('Direct 1:1 substitution should work well');
    }

    return notes.join('. ');
  }

  async batchFindSubstitutes(
    ingredientIds: string[],
    options: {
      allergenFree?: string[];
      maxPriceDifference?: number;
      minSimilarity?: number;
    } = {}
  ): Promise<Map<string, SubstitutionMatch[]>> {
    const results = new Map<string, SubstitutionMatch[]>();

    for (const ingredientId of ingredientIds) {
      try {
        const substitutes = await this.findSubstitutes(ingredientId, options);
        results.set(ingredientId, substitutes);
      } catch (error) {
        results.set(ingredientId, []);
      }
    }

    return results;
  }
}

export const substitutionEngine = new SubstitutionEngine();
