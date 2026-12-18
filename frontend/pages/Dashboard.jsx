import ArrowFillButton from '../components/ArrowFillButton';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { animate, useReducedMotion, motion } from 'framer-motion';
import { ArrowUpRight, ArrowRight, ChefHat, Refrigerator, CalendarDays } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Page, Empty, Loading } from '../components/Kitchen';
import RecipePhoto from '../components/RecipePhoto';
import { dish } from '../components/recipes';
import api from '../services/api';
function Counter({ value }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || value == null) return;
    const stop = animate(0, Number(value), {
      duration: 0.7,
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = Math.round(n);
      },
    });
    return () => stop.stop();
  }, [value, reduced]);
  return <span ref={ref}>{value ?? '—'}</span>;
}
export default function Dashboard() {
  const { user } = useAuth();
  const first = (user?.user?.name || user?.name)?.split(' ')[0];
  const [failed, setFailed] = useState(false);

  const [stats, setStats] = useState({
    totalRecipes: 0,
    pantryItems: 0,
    mealsThisWeek: 0,
    recipeTime: 0,
  });
  const [recentRecipes, setRecentRecipes] = useState([]);
  const [upcomingMeals, setUpcomingMeals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetching dashboard data from api
  useEffect(() => {
    fetchDashBoardData();
  }, []);

  const fetchDashBoardData = async () => {
    try {
      const [recentRes, upcomingRes, pantryRes, recipesStatsRes, mealPlanStatsRes] = await Promise.all([
        api.get('/recipes/recent?limit=5'),
        api.get('/meal-plans/upcoming?limit=5'),
        api.get('/pantry/stats'),
        api.get('/recipes/stats'),
        api.get('/meal-plans/stats'),
      ]);

      setStats({
        totalRecipes: recipesStatsRes.data.data.total_recipes,
        pantryItems: pantryRes.data.results,
        mealsThisWeek: mealPlanStatsRes.data.data.this_week_count,
        recipeTime: recipesStatsRes.data.data.avg_prep_time,
      });

      setRecentRecipes(recentRes.data.data || []);
      setUpcomingMeals(upcomingRes.data.data || []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const metrics = [
    [stats.totalRecipes, 'Saved recipes', '/recipes', ChefHat],
    [stats.pantryItems, 'Pantry items', '/pantry', Refrigerator],
    [stats.mealsThisWeek, 'Meals · next 7 days', '/meal-plan', CalendarDays],
  ];
  return (
    <Page
      title={'Welcome back' + (first ? ', ' + first : '') + '.'}
      kicker="Kitchen dashboard"
      action={
        <ArrowFillButton className="light" to="/shopping-list">
          {' '}
          Shopping list
        </ArrowFillButton>
      }
    >
      {loading ? (
        <Loading />
      ) : failed ? (
        <Empty>
          Couldn’t load your kitchen.{' '}
          <ArrowFillButton
            onClick={() => {
              setLoading(true);
              setFailed(false);
              fetchDashBoardData();
            }}
          >
            Try again
          </ArrowFillButton>
        </Empty>
      ) : (
        <div className="bento">
          <section className="feature panel">
            <h2>
              What’s on
              <br />
              the menu?
            </h2>
            <ArrowFillButton to="/generate"> Generate recipes</ArrowFillButton>
            <img src="/kitchen/chickpea.webp" alt="" />
          </section>
          <div className="metrics">
            {metrics.map(([value, label, url, Icon], i) => (
              <motion.div
                key={url}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.09 }}
              >
                <Link to={url} className="split">
                  <Icon />
                  <strong>{label}</strong>
                  <Counter value={value} />
                  <ArrowUpRight size={18} />
                </Link>
              </motion.div>
            ))}
          </div>
          <section className="panel stack">
            <div className="split">
              <h2>Recent recipes</h2>
              <Link className="text-link" to="/recipes">
                View all <ArrowRight />
              </Link>
            </div>
            {recentRecipes.length ? (
              recentRecipes.map((r) => (
                <Link className="recipeRow" key={r.id} to={'/recipes/' + r.id}>
                  <RecipePhoto recipe={r} />
                  <strong>{r.name}</strong>
                  {dish(r).minutes && <small>{dish(r).minutes} min</small>}
                  <ArrowUpRight size={18} />
                </Link>
              ))
            ) : (
              <Empty>
                <Link to="/generate">Generate your first recipe</Link>
              </Empty>
            )}
          </section>
          <section className="panel stack">
            <div className="split">
              <h2>Upcoming meals</h2>
              <Link className="text-link" to="/meal-plan">
                Plan week <ArrowRight />
              </Link>
            </div>
            {upcomingMeals.length ? (
              upcomingMeals.map((m) => (
                <Link key={m.id} className="recipeRow" to="/meal-plan">
                  <CalendarDays />
                  <div>
                    <strong>{m.recipeName || m.recipe_name || m.title}</strong>
                    <p className="muted capitalize">
                      {m.mealType || m.meal_type} · {m.mealDate}
                    </p>
                  </div>
                </Link>
              ))
            ) : (
              <Empty icon={CalendarDays}>No meals planned yet.</Empty>
            )}
          </section>
        </div>
      )}
    </Page>
  );
}
