import { Skeleton, LoadError } from '../components/Loading';
import ArrowFillButton from '../components/ArrowFillButton';
import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ArrowUpRight, LayoutGrid, GalleryHorizontalEnd } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { cuisines, dish } from '../components/recipes';
import { Page, SearchBox, Empty } from '../components/Kitchen';
import DishOrbitCarousel from '../components/DishOrbitCarousel';
import RecipePhoto from '../components/RecipePhoto';

export default function MyRecipes({ onDelete }) {
  const [recipes, setRecipes] = useState([]);
  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [featured, setFeatured] = useState(true);
  const [offset, setOffset] = useState(0);
  const [version, refresh] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  useEffect(() => {
    let alive = true;
    const params = { limit: 21, offset };
    if (search) params.search = search;
    if (cuisine) params.cuisine = cuisine;
    if (difficulty) params.difficulty = difficulty;
    setLoading(true);
    setFailed(false);
    api
      .get('/recipes/', { params })
      .then(({ data }) => {
        if (!alive) return;
        setRecipes(data.data.slice(0, 20));
        setHasMore(data.data.length > 20);
      })
      .catch(() => {
        if (alive) {
          setFailed(true);
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [search, cuisine, difficulty, offset, version]);
  async function remove(id) {
    if (!confirm('Are you sure you want to delete this recipe?')) return;
    try {
      await api.delete('/recipes/delete/' + id);
      onDelete(id);
      if (recipes.length === 1 && offset) setOffset(offset - 20);
      setRecipes((list) => list.filter((r) => r.id !== id));
      if (hasMore) refresh((n) => n + 1);
      toast.success('Recipe has been deleted');
    } catch {
      toast.error('Failed to delete recipe');
    }
  }
  const dishes = useMemo(() => recipes.slice(0, 5).map((r, i) => dish(r, i)), [recipes]);
  return (
    <Page
      kicker="Recipe library"
      title="My recipes"
      action={<ArrowFillButton to="/generate">Generate recipes</ArrowFillButton>}
    >
      <section className="library">
        <div className="filters">
          <SearchBox
            value={search}
            onChange={(v) => {
              setSearch(v);
              setOffset(0);
            }}
            placeholder="Search recipes"
          />
          <select
            aria-label="Cuisine"
            value={cuisine}
            onChange={(e) => {
              setCuisine(e.target.value);
              setOffset(0);
            }}
          >
            <option value="">All cuisines</option>
            {cuisines.slice(1).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Difficulty"
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setOffset(0);
            }}
          >
            <option value="">All difficulties</option>
            {['easy', 'medium', 'hard'].map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>
        {failed && <LoadError label="recipes" retry={() => refresh((n) => n + 1)} />}
        {loading && recipes.length > 0 && (
          <span role="status" className="sr-only">
            Updating results…
          </span>
        )}
        {loading && !recipes.length ? (
          <Skeleton type="recipes" />
        ) : failed && !recipes.length ? null : !recipes.length ? (
          <Empty>
            No recipes found.{' '}
            <Link to="/generate" className="text-link">
              Create a recipe <ArrowUpRight />
            </Link>
          </Empty>
        ) : (
          <div className="stack">
            <div className="split">
              <h2>{featured ? 'In the spotlight' : 'Your collection'}</h2>
              <button
                className="text-link"
                aria-pressed={featured}
                onClick={() => setFeatured(!featured)}
              >
                {featured ? (
                  <>
                    <LayoutGrid />
                    Grid only
                  </>
                ) : (
                  <>
                    <GalleryHorizontalEnd />
                    Show spotlight
                  </>
                )}
              </button>
            </div>
            {featured && (
              <DishOrbitCarousel
                key={dishes.map((d) => d.recipe.id).join()}
                dishes={dishes}
                actions={(d) => (
                  <ArrowFillButton to={'/recipes/' + d.recipe.id}>View recipe</ArrowFillButton>
                )}
                tools={
                  <a href="#collection" className="text-link">
                    <LayoutGrid />
                    Collection
                  </a>
                }
              />
            )}
            <div className="libraryGrid" id="collection">
              {recipes.map((r) => (
                <article className="panel libraryCard" key={r.id}>
                  <Link aria-label={'View ' + r.name} className="libraryPhoto" to={'/recipes/' + r.id}>
                    <RecipePhoto recipe={r} />
                  </Link>
                  <div className="stack">
                    <small>
                      {[
                        r.cuisine_type || r.cuisine,
                        r.difficulty,
                        dish(r).minutes && dish(r).minutes + ' min',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                    <h3>
                      <Link to={'/recipes/' + r.id}>{r.name}</Link>
                    </h3>
                    <div className="split">
                      <Link className="text-link" to={'/recipes/' + r.id}>
                        View recipe <ArrowUpRight />
                      </Link>
                      <button
                        className="icon danger"
                        aria-label={'Delete ' + r.name}
                        onClick={() => remove(r.id)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {(hasMore || offset > 0) && (
              <div className="split">
                <button className="btn light" disabled={!offset} onClick={() => setOffset(offset - 20)}>
                  Previous
                </button>
                <span>Page {offset / 20 + 1}</span>
                <button className="btn light" disabled={!hasMore} onClick={() => setOffset(offset + 20)}>
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </Page>
  );
}
