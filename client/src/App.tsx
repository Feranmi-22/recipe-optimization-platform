import React from 'react';
import { RecipeList } from './components/RecipeList';

const App: React.FC = () => {
  return (
    <div className="app">
      <header>
        <h1>Recipe Optimization Platform</h1>
        <nav>
          <a href="/">Recipes</a>
          <a href="/meal-plans">Meal Plans</a>
          <a href="/inventory">Inventory</a>
        </nav>
      </header>

      <main>
        <RecipeList />
      </main>
    </div>
  );
};

export default App;
