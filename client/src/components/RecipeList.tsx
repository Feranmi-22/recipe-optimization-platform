import React, { useState, useEffect } from 'react';
import { Recipe } from '../../../shared/types';
import { recipeService } from '../services/recipeService';

export const RecipeList: React.FC = () => {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    cuisine: '',
    difficulty: '',
    maxTime: '',
  });

  useEffect(() => {
    loadRecipes();
  }, [filters]);

  const loadRecipes = async () => {
    try {
      setLoading(true);
      const params = {
        ...(filters.search && { search: filters.search }),
        ...(filters.cuisine && { cuisine: filters.cuisine }),
        ...(filters.difficulty && { difficulty: parseInt(filters.difficulty) }),
        ...(filters.maxTime && { maxTime: parseInt(filters.maxTime) }),
      };
      const response = await recipeService.getRecipes(params);
      setRecipes(response.data);
    } catch (error) {
      console.error('Error loading recipes:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="recipe-list-container">
      <div className="filters">
        <input
          type="text"
          placeholder="Search recipes..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          value={filters.cuisine}
          onChange={(e) => setFilters({ ...filters, cuisine: e.target.value })}
        >
          <option value="">All Cuisines</option>
          <option value="Italian">Italian</option>
          <option value="Mexican">Mexican</option>
          <option value="Asian">Asian</option>
          <option value="American">American</option>
        </select>
        <input
          type="number"
          placeholder="Max Difficulty"
          value={filters.difficulty}
          onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}
        />
        <input
          type="number"
          placeholder="Max Time (minutes)"
          value={filters.maxTime}
          onChange={(e) => setFilters({ ...filters, maxTime: e.target.value })}
        />
      </div>

      {loading ? (
        <div>Loading recipes...</div>
      ) : (
        <div className="recipes-grid">
          {recipes.map((recipe) => (
            <div key={recipe._id} className="recipe-card">
              <h3>{recipe.name}</h3>
              <p>{recipe.description}</p>
              <div className="recipe-meta">
                <span>Difficulty: {recipe.difficulty}/100</span>
                <span>Time: {recipe.totalTime}min</span>
                <span>Rating: {recipe.rating}/5</span>
              </div>
              <div className="recipe-nutrition">
                <span>Calories: {recipe.nutritionalInfo.calories}</span>
                <span>Protein: {recipe.nutritionalInfo.protein}g</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
