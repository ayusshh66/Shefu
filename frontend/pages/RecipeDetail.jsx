import { Skeleton, LoadError } from '../components/Loading';
import { usePantry } from '../components/usePantry';
import ArrowFillButton from '../components/ArrowFillButton';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Trash2 } from 'lucide-react';

import RecipeBody from '../components/RecipeBody';
import RecipePhoto from '../components/RecipePhoto';
import { dish } from '../components/recipes';
import api from '../services/api';
function RecipeDetail({ onDelete }) {
  const { id } = useParams();
  const pantry = usePantry();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setRecipe(null);
    api
      .get('/recipes/info/' + id)
      .then(({ data }) => {
        if (active) setRecipe(data.data);
      })
      .catch(() => {
        if (active) setRecipe(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete the recipe?')) return;
    try {
      await api.delete(`/recipes/delete/${id}`);
      onDelete(id);
      toast.success('Recipe has been deleted');
      navigate('/recipes');
    } catch {
      toast.error('failed to delete recipe');
    }
  };

  if (loading || !recipe)
    return (
      <main id="main" className="page stack">
        <Link className="text-link" to="/recipes">
          <ArrowLeft />
          Back to recipes
        </Link>
        {loading ? (
          <Skeleton type="detail" />
        ) : (
          <LoadError label="this recipe" retry={() => setRetry((n) => n + 1)} />
        )}
      </main>
    );
  const minutes = dish(recipe).minutes;
  return (
    <main id="main" className="page">
      <div className="split">
        <Link className="text-link" to="/recipes">
          <ArrowLeft />
          Back to recipes
        </Link>
        <button className="icon danger" aria-label="Delete recipe" onClick={handleDelete}>
          <Trash2 />
        </button>
      </div>
      <div className="cover loaded">
        <div className="stack">
          <p className="eyebrow">My recipes {minutes ? ' · ' + minutes + ' min' : ''}</p>
          <h1>{recipe.name}</h1>
          <p>{recipe.description}</p>
          <ArrowFillButton to="/meal-plan">Meal planner</ArrowFillButton>
        </div>
        <RecipePhoto recipe={recipe} />
      </div>
      <RecipeBody pantry={pantry} recipe={recipe} key={id} />
    </main>
  );
}
export default RecipeDetail;
