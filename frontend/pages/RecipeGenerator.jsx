import useGeminiSettings from '../components/useGeminiSettings';
import { GeneratorSource } from '../components/AIConfiguration';
import { Skeleton } from '../components/Loading';
import { usePantry } from '../components/usePantry';
import Mascot from '../components/Mascot';
import ArrowFillButton from '../components/ArrowFillButton';
import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Plus, X, Check, BookOpen, ArrowDown, SlidersHorizontal } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Choices, Page } from '../components/Kitchen';
import DishOrbitCarousel from '../components/DishOrbitCarousel';
import RecipeBody from '../components/RecipeBody';
import { cuisines, diets, dish } from '../components/recipes';

function Cooking() {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % 4), 3200);
    return () => clearInterval(timer);
  }, [reduced]);
  return (
    <div role="status" className="cooking empty">
      <Mascot chef />
      <p>
        {
          [
            'Your chef is cooking…',
            'Exploring your ingredients…',
            'Finding delicious combinations…',
            'Preparing your personalized recipes…',
          ][index]
        }
      </p>
    </div>
  );
}

const times = { quick: 'Under 30 min', medium: '30–60 min', long: 'Over 60 min' };
export default function RecipeGenerator({ generation }) {
  const [state, setState] = generation;
  const { recipes, active, busy, saving, saved, revision, error } = state;
  const update = (patch) => setState((s) => ({ ...s, ...patch }));
  const ai = useGeminiSettings();
  const pantry = usePantry(recipes.length > 0);
  const reduced = useReducedMotion();
  const behavior = reduced ? 'instant' : 'smooth';
  const preparing = ai.pending || !ai.config || ai.failed;
  const [editing, setEditing] = useState(!recipes.length);
  const [form, setForm] = useState(
    state.form || {
      ingredients: [],
      usePantryIngredients: false,
      cuisineType: 'Any',
      servings: 4,
      cookingTime: 'medium',
      dietaryRestrictions: [],
    },
  );
  const change = (patch) => setForm((f) => ({ ...f, ...patch }));
  const [input, setInput] = useState('');
  const [allergy, setAllergy] = useState('');
  const [ready, setReady] = useState(Boolean(state.form));
  const [prefFailed, setPrefFailed] = useState(false);
  const [details, setDetails] = useState(false);

  const alertRef = useRef(null);
  useEffect(() => {
    if (busy || error) alertRef.current?.scrollIntoView({ block: 'center', behavior });
  }, [busy, error, behavior]);
  const lock = useRef(false);
  const resultsRef = useRef(null);
  const detailsRef = useRef(null);
  const dishes = useMemo(() => recipes.map((r, i) => dish(r, i, 'Generated recipe')), [recipes]);
  useEffect(() => {
    if (ready) return;
    let alive = true;
    api
      .get('/users/wants')
      .then((response) => {
        if (!alive) return;
        const p = response.data.data.preferences;
        change({
          dietaryRestrictions: p.dietaryRestrictions || [],
          cuisineType: p.preferredCuisines?.length ? [p.preferredCuisines].flat().join(', ') : 'Any',
          servings: p.defaultServings || 4,
        });
      })
      .catch(() => {
        if (alive) setPrefFailed(true);
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [ready]);

  const add = () => {
    if (input.trim()) change({ ingredients: [...new Set([...form.ingredients, input.trim()])] });
    setInput('');
  };
  const addAllergy = () => {
    if (allergy.trim())
      change({
        dietaryRestrictions: [...new Set([...form.dietaryRestrictions, 'No ' + allergy.trim()])],
      });
    setAllergy('');
  };
  const generate = async (selection = ai.config) => {
    if (lock.current || busy || saving != null || !ready) return;
    if (!selection || ai.failed) return;
    const ingredients = [...new Set([...form.ingredients, input.trim()].filter(Boolean))];
    if (!form.usePantryIngredients && !ingredients.length)
      return toast.error('Please add an ingredient or use your pantry.');
    if (!selection.connected && !selection.promptSeen) {
      ai.open('first');
      return;
    }
    const dietaryRestrictions = allergy.trim()
      ? [...new Set([...form.dietaryRestrictions, 'No ' + allergy.trim()])]
      : form.dietaryRestrictions;
    const requested = { ...form, ingredients, dietaryRestrictions };
    setForm(requested);
    setInput('');
    setAllergy('');
    lock.current = true;
    update({ busy: true, error: null, form: requested });
    try {
      const { data } = await api.post(
        '/recipes/generate',
        {
          ...requested,
          apiSource: selection.source,
          timezoneOffset: new Date().getTimezoneOffset(),
          cuisineType: form.cuisineType === 'Any' ? 'any' : form.cuisineType,
        },
        { timeout: 95000 },
      );
      const legacy = !data.recipes && !Array.isArray(data.data);
      const batch = legacy ? [data.data] : (data.recipes ?? data.data);
      if (
        !Array.isArray(batch) ||
        (!legacy && batch.length !== 3) ||
        batch.some(
          (r) =>
            typeof r?.name !== 'string' ||
            !r.name.trim() ||
            !Array.isArray(r.instructions) ||
            !r.instructions.length ||
            !r.instructions.every((step) => typeof step === 'string') ||
            !Array.isArray(r.ingredients) ||
            !r.ingredients.length ||
            r.ingredients.some((x) => typeof x?.name !== 'string'),
        )
      )
        throw Error('Invalid recipes');
      update({ recipes: batch, revision: revision + 1, active: 0, saved: {} });
      setDetails(false);
      setEditing(false);
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ block: 'start', behavior }));
    } catch (e) {
      if (e.response?.data?.code === 'source_changed') ai.load();
      update({
        error:
          e.response?.status === 429 && selection.source !== 'personal'
            ? 'Recipe limit reached. Please try again later.'
            : e.code === 'ECONNABORTED'
              ? 'Generation timed out. Please try again.'
              : typeof e.response?.data?.message === 'string'
                ? e.response.data.message
                : 'Couldn’t generate recipes. Check your ingredients and try again.',
      });
    } finally {
      lock.current = false;
      update({ busy: false });
    }
  };
  const save = async (i) => {
    if (busy || saving != null || saved[i] || lock.current) return;
    lock.current = true;
    const r = recipes[i];
    update({ saving: i });
    try {
      const response = await api.post('/recipes/recipe', {
        name: r.name,
        description: r.description,
        cuisine_type: r.cuisineType,
        difficulty: r.difficulty,
        prep_time: r.prepTime ?? r.prep_time,
        cook_time: r.cookTime,
        servings: r.servings,
        instructions: r.instructions,
        dietary_tags: r.dietaryTags || [],
        ingredients: r.ingredients,
        nutrition: r.nutrition,
      });
      update({ saved: { ...saved, [i]: response.data.data?.recipe?.id || true } });
      toast.success('Saved to your recipes');
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to save recipe');
    } finally {
      lock.current = false;
      update({ saving: null });
    }
  };
  const saveButton = (i) => (
    <ArrowFillButton disabled={busy || saving != null || !!saved[i]} onClick={() => save(i)}>
      {saved[i] ? (
        <motion.span className="row" initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
          <Check /> Saved
        </motion.span>
      ) : saving === i ? (
        'Saving…'
      ) : (
        'Save recipe'
      )}
    </ArrowFillButton>
  );
  const toggle = (opt) =>
    change({
      dietaryRestrictions: form.dietaryRestrictions.includes(opt)
        ? form.dietaryRestrictions.filter((x) => x !== opt)
        : [...form.dietaryRestrictions, opt],
    });
  const options = [...new Set([...diets, ...form.dietaryRestrictions])];
  return (
    <Page
      title={recipes.length ? 'Your recipe ideas' : 'What’s in your kitchen?'}
      kicker="AI recipe generator"
      action={
        recipes.length > 0 && (
          <button className="btn light" disabled={busy} onClick={() => setEditing(!editing)}>
            <SlidersHorizontal />
            {editing ? 'Hide preferences' : 'Edit ingredients'}
          </button>
        )
      }
    >
      <GeneratorSource ai={ai} busy={busy} onContinue={generate} />
      {editing && !ready && <Skeleton type="generate" />}
      {editing && ready && (
        <fieldset className="generator" disabled={busy || !ready || saving != null}>
          <section className="panel stack">
            <h2>Ingredients</h2>
            <label className="row">
              <input
                type="checkbox"
                checked={form.usePantryIngredients}
                onChange={(e) => change({ usePantryIngredients: e.target.checked })}
              />
              Use ingredients from my pantry
            </label>
            <div className="row">
              <input
                aria-label="Ingredient"
                placeholder="Add an ingredient"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') add();
                }}
              />
              <button className="icon" aria-label="Add ingredient" onClick={add}>
                <Plus />
              </button>
            </div>
            <div className="row wrap">
              {form.ingredients.map((x) => (
                <motion.button
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="tag"
                  key={x}
                  onClick={() => change({ ingredients: form.ingredients.filter((y) => x !== y) })}
                >
                  {x}
                  <X size={15} />
                </motion.button>
              ))}
            </div>
            <div className="ingredientArt">
              <img src="/kitchen/spaghetti.webp" alt="" />
            </div>
          </section>
          <section className="panel stack">
            <h2>Preferences</h2>
            {prefFailed && (
              <p role="alert">
                Couldn’t load your preferences. Review restrictions before generating.{' '}
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    setPrefFailed(false);
                    setReady(false);
                  }}
                >
                  Retry
                </button>
              </p>
            )}
            <div className="pair">
              <label className="field">
                Cuisine
                <select
                  value={form.cuisineType}
                  onChange={(e) => change({ cuisineType: e.target.value })}
                >
                  {[...new Set([...cuisines, form.cuisineType])].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                Servings · {form.servings}
                <input
                  type="range"
                  min="1"
                  max="12"
                  value={form.servings}
                  onChange={(e) => change({ servings: Number(e.target.value) })}
                />
              </label>
            </div>
            <p>Dietary restrictions</p>
            <Choices options={options} selected={form.dietaryRestrictions} onChange={toggle} />
            <div className="row">
              <input
                aria-label="Exclude an ingredient"
                placeholder="Exclude an ingredient, e.g. peanuts"
                value={allergy}
                onChange={(e) => setAllergy(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addAllergy();
                }}
              />
              <button className="icon" aria-label="Add exclusion" onClick={addAllergy}>
                <Plus />
              </button>
            </div>
            <p>Cooking time</p>
            <div className="row wrap">
              {Object.entries(times).map(([v, label]) => (
                <button
                  key={v}
                  className="chip"
                  aria-pressed={form.cookingTime === v}
                  onClick={() => change({ cookingTime: v })}
                >
                  {label}
                </button>
              ))}
            </div>
            <ArrowFillButton className="rust" disabled={preparing} onClick={() => generate()}>
              {busy ? 'Generating…' : recipes.length ? 'Generate 3 new recipes' : 'Generate 3 recipes'}
            </ArrowFillButton>
          </section>
        </fieldset>
      )}
      <div ref={alertRef} className="generation-status">
        <AnimatePresence mode="popLayout">
          {busy && (
            <motion.div
              key="cooking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.18 }}
            >
              <Cooking />
            </motion.div>
          )}
        </AnimatePresence>
        {!busy && error && (
          <div className="tips stack" role="alert">
            <p>{error}</p>
            {ai.config?.source === 'personal' && (
              <div className="row wrap">
                <button className="text-link" disabled={ai.pending} onClick={() => ai.open('manage')}>
                  Update personal key
                </button>
                <button
                  className="btn light"
                  disabled={ai.pending}
                  onClick={async () => {
                    if (await ai.change('default')) update({ error: null });
                  }}
                >
                  Use Shefuシ default
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {recipes.length > 0 && (
        <div ref={resultsRef} className="results stack">
          <DishOrbitCarousel
            key={revision}
            dishes={dishes}
            initialIndex={active}
            onChange={(i) => update({ active: i })}
            tools={
              <Link className="text-link" to="/recipes">
                <BookOpen /> My recipes
              </Link>
            }
            actions={(_, i) => (
              <>
                <button
                  className="text-link"
                  onClick={() => {
                    setDetails(true);
                    requestAnimationFrame(() => detailsRef.current?.scrollIntoView({ behavior }));
                  }}
                >
                  View details <ArrowDown />
                </button>
                {saveButton(i)}
              </>
            )}
          />
          <p className="muted">
            AI-generated recipes can contain mistakes. Check every ingredient and step against your
            dietary needs and allergies.
          </p>
          <div className="split">
            {!editing && (
              <ArrowFillButton
                className="light"
                disabled={busy || saving != null || preparing}
                onClick={() => generate()}
              >
                Generate 3 new recipes
              </ArrowFillButton>
            )}
            {saved[active] && (
              <Link className="text-link" to="/meal-plan">
                Plan a meal
              </Link>
            )}
          </div>
          {details && (
            <motion.section
              key={'details-' + active}
              ref={detailsRef}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="stack detailBlock"
            >
              <div className="split">
                <h2>{recipes[active].name}</h2>
                {saveButton(active)}
              </div>
              <p>{recipes[active].description}</p>
              <RecipeBody pantry={pantry} recipe={recipes[active]} />
              <button
                className="text-link"
                onClick={() => {
                  setDetails(false);
                  resultsRef.current.scrollIntoView({ behavior });
                }}
              >
                Back to results
              </button>
            </motion.section>
          )}
        </div>
      )}
    </Page>
  );
}
