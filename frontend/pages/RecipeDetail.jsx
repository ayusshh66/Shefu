import { usePantry } from '../components/usePantry';
import ArrowFillButton from '../components/ArrowFillButton';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Loading } from '../components/Kitchen';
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

  useEffect(() => {
    const fetchRecipe = async () => {
      setLoading(true);
      try {
        const url = `/recipes/info/${id}`;
        const response = await api.get(url);
        const recipeData = response.data.data;

        setRecipe(recipeData);
      } catch {
        toast.error('Failed to load recipe');
        navigate('/recipes');
      } finally {
        setLoading(false);
      }
    };
    fetchRecipe();
  }, [id, navigate]);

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

  if (loading || !recipe) return <Loading />;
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
      <div className="cover">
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
