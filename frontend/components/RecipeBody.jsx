import { formatAmount } from './ingredients';
import { useState } from 'react';
import MissingIngredients from './MissingIngredients';
import { Minus, Plus, ExternalLink, Check } from 'lucide-react';

export default function RecipeBody({ recipe, pantry }) {
  const base = Number(recipe.servings) || 4;
  const [completed, setCompleted] = useState([]);
  const steps = recipe.instructions || [];
  const [servings, setServings] = useState(base);
  const ingredients = recipe.ingredients || recipe.recipeIngredients || [];
  const nutrition = recipe.nutrition || recipe.recipeNutrition;
  const video =
    'https://www.youtube.com/results?search_query=' + encodeURIComponent(recipe.name + ' recipe');
  return (
    <section className="recipeBody">
      <aside className="stack">
        <div className="panel stack">
          <h2>Ingredients</h2>
          <div className="split">
            <span>
              {servings} {servings === 1 ? 'serving' : 'servings'}
            </span>
            <div className="row">
              <button
                className="icon"
                aria-label="Fewer servings"
                disabled={servings === 1}
                onClick={() => setServings(servings - 1)}
              >
                <Minus />
              </button>
              <button
                className="icon"
                aria-label="More servings"
                onClick={() => setServings(servings + 1)}
              >
                <Plus />
              </button>
            </div>
          </div>
          {ingredients.length === 0 && <p>No ingredients listed.</p>}
          <div>
            {ingredients.map((x, i) => (
              <label className="ingredient row" key={i}>
                <input type="checkbox" />
                <span>
                  <b>
                    {formatAmount(x.quantity == null ? null : (x.quantity * servings) / base, x.unit)}
                  </b>{' '}
                  {x.name || x.ingredientName}
                </span>
              </label>
            ))}
          </div>
        </div>
        {ingredients.length > 0 && (
          <MissingIngredients
            key={servings}
            ingredients={ingredients}
            pantry={pantry}
            multiplier={servings / base}
          />
        )}
        {nutrition && (
          <div className="panel stack">
            <h3>Nutrition per serving</h3>
            {['calories', 'protein', 'carbs', 'fats', 'fiber'].map(
              (k) =>
                nutrition[k] != null && (
                  <div className="split capitalize" key={k}>
                    {k}
                    <strong>
                      {Math.round(nutrition[k] / base)} {k === 'calories' ? 'kcal' : 'g'}
                    </strong>
                  </div>
                ),
            )}
          </div>
        )}
      </aside>
      <article className="stack">
        <div className="row wrap">
          {[
            recipe.cuisine || recipe.cuisine_type || recipe.cuisineType,
            recipe.difficulty,
            ...(recipe.dietaryTags || []),
          ]
            .filter(Boolean)
            .map((v, i) => (
              <span className="tag" key={i}>
                {v}
              </span>
            ))}
        </div>
        <div className="row wrap muted">
          {recipe.prepTime != null && <span>Prep · {recipe.prepTime} min</span>}
          {recipe.cookTime != null && <span>Cook · {recipe.cookTime} min</span>}
          <span>Serves {servings}</span>
        </div>
        <div className="split">
          <h2>Method</h2>
          <span className="tag" role="status">
            {completed.length} of {steps.length} steps completed
          </span>
        </div>
        <ol className="method">
          {steps.map((step, i) => {
            const done = completed.includes(i);
            return (
              <li key={i} data-done={done}>
                <button
                  type="button"
                  className="step-toggle"
                  aria-label={'Step ' + (i + 1) + ' complete'}
                  aria-pressed={done}
                  onClick={() =>
                    setCompleted((prev) => (done ? prev.filter((n) => n !== i) : [...prev, i]))
                  }
                >
                  {done ? <Check size={21} /> : i + 1}
                </button>
                <p>
                  {step
                    .split(/(\*\*.*?\*\*)/g)
                    .map((part, j) =>
                      part.startsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : part,
                    )}
                </p>
              </li>
            );
          })}
        </ol>
        {!!recipe.cookingTips?.length && (
          <div className="tips stack">
            <h3>Cooking tips</h3>
            {recipe.cookingTips.map((tip, i) => (
              <p key={i}>{tip}</p>
            ))}
          </div>
        )}
        <a className="text-link" href={video} target="_blank" rel="noreferrer">
          Search YouTube for this recipe <ExternalLink />
        </a>
      </article>
    </section>
  );
}
