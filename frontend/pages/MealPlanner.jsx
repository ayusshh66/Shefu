import { Skeleton, LoadError } from '../components/Loading';
import ArrowFillButton from '../components/ArrowFillButton';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, startOfWeek, format, parseISO, isToday } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../services/api';
import { Page, Modal, SearchBox, Empty } from '../components/Kitchen';
import RecipePhoto from '../components/RecipePhoto';
import './inventory.css';

const mealTypes = ['breakfast', 'lunch', 'dinner'];
const hasText = (value) => typeof value === 'string' && value.trim().length > 0;
const hasId = (value) => hasText(value) || Number.isInteger(value);
function plannerRecipe({ id, name, imageUrl, image_url, image }) {
  // RecipePhoto only needs these fields, not the full ingredient collection.
  return { id, name, imageUrl: [imageUrl, image_url, image].find(hasText) };
}
const isRecipe = (recipe) => hasId(recipe?.id) && hasText(recipe.name);
const isMeal = (meal) =>
  hasId(meal?.id) &&
  hasId(meal.recipeId) &&
  hasText(meal.recipeName) &&
  hasText(meal.mealDate) &&
  /^\d{4}-\d{2}-\d{2}$/.test(meal.mealDate) &&
  mealTypes.includes(meal.mealType);

function readList(body, validItem) {
  if (
    (body?.status != null && body.status !== 'success') ||
    !Array.isArray(body?.data) ||
    !body.data.every(validItem)
  ) {
    throw new Error('Invalid meal planner response');
  }
  return body.data;
}

export default function MealPlanner() {
  const [start, setStart] = useState(() => startOfWeek(new Date()));
  const [meals, setMeals] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [recipeStatus, setRecipeStatus] = useState('loading');
  const [attempt, retry] = useState(0);
  const [loadedDate, setLoadedDate] = useState(null);
  const [slot, setSlot] = useState(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const date = format(start, 'yyyy-MM-dd');
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setFailed(false);
    api
      .get('/meal-plans/weekly?weekStartDate=' + date)
      .then((r) => {
        if (alive) {
          setMeals(readList(r.data, isMeal));
          setLoadedDate(date);
        }
      })
      .catch(() => {
        if (alive) setFailed(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [date, revision]);
  useEffect(() => {
    let alive = true;
    setRecipeStatus('loading');
    api
      .get('/recipes/all-recipe')
      .then((r) => {
        if (!alive) return;
        setRecipes(readList(r.data, isRecipe).map(plannerRecipe));
        setRecipeStatus('ready');
      })
      .catch((e) => {
        if (!alive) return;
        // The saved-recipes endpoint returns HTTP 400 for an empty collection.
        const body = e.response?.data;
        if (
          e.response?.status === 400 &&
          body?.status === 'success' &&
          Array.isArray(body.data) &&
          body.data.length === 0
        ) {
          setRecipes([]);
          setRecipeStatus('ready');
        } else setRecipeStatus('error');
      });
    return () => {
      alive = false;
    };
  }, [attempt]);
  const refresh = () => setRevision((v) => v + 1);
  async function remove(id) {
    if (!confirm('Are you sure you want to remove this meal?')) return;
    try {
      await api.delete('/meal-plans/delete/' + id);
      refresh();
      toast.success('Meal removed');
    } catch {
      toast.error('Failed to remove meal');
    }
  }
  return (
    <Page
      wide
      title="Meal planner"
      kicker={format(start, 'MMM d, yyyy') + ' – ' + format(addDays(start, 6), 'MMM d, yyyy')}
      action={
        <div className="row">
          <button
            className="icon"
            aria-label="Previous week"
            onClick={() => setStart(addDays(start, -7))}
          >
            <ChevronLeft />
          </button>
          <button className="btn light" onClick={() => setStart(startOfWeek(new Date()))}>
            This week
          </button>
          <button className="icon" aria-label="Next week" onClick={() => setStart(addDays(start, 7))}>
            <ChevronRight />
          </button>
        </div>
      }
    >
      {failed && <LoadError label="the calendar" retry={refresh} />}
      {loadedDate === date && !failed && !loading && meals.length === 0 && (
        <p role="status">No meals planned this week. Choose a slot to add a recipe.</p>
      )}
      {loadedDate !== date ? (
        failed ? null : (
          <Skeleton type="meal-plan" />
        )
      ) : (
        <motion.div
          aria-busy={loading}
          className="week"
          key={date}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
        >
          {Array.from({ length: 7 }, (_, i) => {
            const day = addDays(start, i),
              key = format(day, 'yyyy-MM-dd');
            return (
              <section className="day" key={key}>
                <h2 className={isToday(day) ? 'today' : ''}>
                  {format(day, 'EEE')} <span>{format(day, 'd')}</span>
                </h2>
                {mealTypes.map((type) => {
                  const meal = meals.find((m) => m.mealDate === key && m.mealType === type);
                  return (
                    <div key={type} className="slot">
                      <small>{type}</small>
                      {meal ? (
                        <div className="planned">
                          <Link to={'/recipes/' + meal.recipeId}>
                            <RecipePhoto
                              recipe={
                                recipes.find((r) => r.id === meal.recipeId) || { name: meal.recipeName }
                              }
                            />
                            <strong>{meal.recipeName}</strong>
                          </Link>
                          <button
                            className="icon danger"
                            aria-label={'Remove ' + meal.recipeName}
                            onClick={() => remove(meal.id)}
                          >
                            <X />
                          </button>
                        </div>
                      ) : (
                        <button
                          className="addSlot"
                          aria-label={'Add ' + type + ' on ' + key}
                          onClick={() => setSlot({ mealDate: key, mealType: type })}
                        >
                          <Plus size={18} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </section>
            );
          })}
        </motion.div>
      )}
      {slot && recipeStatus !== 'ready' && (
        <Modal title={'Add ' + slot.mealType} onClose={() => setSlot(null)}>
          {recipeStatus === 'error' ? (
            <LoadError label="saved recipes" retry={() => retry((n) => n + 1)} />
          ) : (
            <Skeleton type="picker" />
          )}
        </Modal>
      )}
      {slot && recipeStatus === 'ready' && (
        <Picker recipes={recipes} slot={slot} close={() => setSlot(null)} refresh={refresh} />
      )}
    </Page>
  );
}
function Picker({ recipes, slot, close, refresh }) {
  const [query, setQuery] = useState('');
  const [id, setId] = useState('');
  const [saving, setSaving] = useState(false);
  const filtered = recipes.filter((r) => r.name.toLowerCase().includes(query.toLowerCase()));
  async function submit(e) {
    e.preventDefault();
    if (!id) return toast.error('Please select a recipe');
    setSaving(true);
    try {
      await api.post('/meal-plans/create', { recipeId: id, ...slot });
      toast.success('Meal added successfully');
      refresh();
      close();
    } catch {
      toast.error('Failed to add meal');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Modal title={'Add ' + slot.mealType} onClose={close}>
      <p>{format(parseISO(slot.mealDate), 'EEEE, MMMM d, yyyy')}</p>
      <SearchBox
        placeholder="Search recipes"
        value={query}
        onChange={(v) => {
          setQuery(v);
          setId('');
        }}
      />
      <form className="stack" onSubmit={submit}>
        <div className="picker">
          {filtered.length ? (
            filtered.map((r) => (
              <label key={r.id} className="recipeRow">
                <input
                  type="radio"
                  name="recipe"
                  value={r.id}
                  checked={id === r.id}
                  onChange={() => setId(r.id)}
                />
                <RecipePhoto recipe={r} />
                <strong>{r.name}</strong>
              </label>
            ))
          ) : (
            <Empty>
              No recipes found.{' '}
              <Link className="text-link" to="/generate">
                Generate recipes
              </Link>
            </Empty>
          )}
        </div>
        <div className="split">
          <button type="button" className="btn light" onClick={close}>
            Cancel
          </button>
          <ArrowFillButton disabled={saving || !id}>{saving ? 'Adding…' : 'Add meal'}</ArrowFillButton>
        </div>
      </form>
    </Modal>
  );
}
