import ArrowFillButton from '../components/ArrowFillButton';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowDown,
  ChefHat,
  Refrigerator,
  CalendarDays,
  ShoppingBasket,
  Mail,
} from 'lucide-react';
import { FaGithub, FaTwitter } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import SushiConveyorMenu from '../components/SushiConveyorMenu';
import DishOrbitCarousel from '../components/DishOrbitCarousel';
import './home.css';

const menu = [
  [
    'spaghetti',
    'Basil',
    'Spaghetti',
    25,
    1,
    'Italian',
    'Sweet cherry tomatoes, fresh basil and a generous twist of black pepper.',
    ['Spaghetti', 'Tomatoes', 'Basil', 'Parmesan'],
  ],
  [
    'teriyaki',
    'Teriyaki',
    'Salmon',
    35,
    2,
    'Japanese',
    'Glazed salmon, rice, edamame and crisp cucumber with toasted sesame.',
    ['Salmon', 'Rice', 'Edamame', 'Cucumber', 'Sesame'],
  ],
  [
    'paneer',
    'Paneer',
    'Masala',
    40,
    3,
    'Indian',
    'Golden paneer simmered in a spiced tomato sauce with a swirl of cream.',
    ['Paneer', 'Tomato', 'Coriander', 'Cream'],
  ],
  [
    'chickpea',
    'Chickpea',
    'Salad',
    15,
    4,
    'Mediterranean',
    'Chickpeas, cucumber and salty feta tossed with mint and lemon.',
    ['Chickpeas', 'Feta', 'Lemon', 'Cucumber', 'Mint'],
  ],
  [
    'steak',
    'Grilled',
    'Ribeye',
    45,
    5,
    'American',
    'Seared ribeye with golden fries, broccoli and a smoky tomato dip.',
    ['Ribeye', 'Potatoes', 'Broccoli', 'Ketchup'],
  ],
  [
    'orange',
    'Melon',
    'Prosciutto',
    10,
    1,
    'Italian',
    'Ripe melon, ribbons of cured ham and peppery rocket with lime.',
    ['Cantaloupe', 'Prosciutto', 'Rocket', 'Lime'],
  ],
  [
    'fish',
    'Sesame',
    'Sea bass',
    35,
    2,
    'Japanese',
    'Crisp sea bass on black lentils with a jammy egg and glazed carrots.',
    ['Sea bass', 'Lentils', 'Egg', 'Carrots', 'Sesame'],
  ],
  [
    'salad',
    'Garden',
    'Salmon',
    20,
    4,
    'Mediterranean',
    'Cured salmon with avocado, cucumber ribbons and a lemon dill dressing.',
    ['Salmon', 'Rocket', 'Avocado', 'Dill', 'Cucumber'],
  ],
].map(([id, title, subtitle, minutes, tier, cuisine, description, ingredients], i) => ({
  id,
  title,
  subtitle,
  minutes,
  tier,
  cuisine,
  description,
  ingredients,
  image: '/kitchen/' + id + '.webp',
  name: title + ' ' + subtitle,
  time: minutes + ' min',
  eyebrow: 'Sample recipe',
  details: ['Sample recipe', cuisine, '2 servings'],
  servings: 2,
  accent: ['#ed9976', '#aac999', '#f2d58a', '#e9ac9e', '#91bbb0'][i % 5],
}));
const featured = menu.slice(0, 5);
const legend = { 1: 'Italian', 2: 'Japanese', 3: 'Indian', 4: 'Mediterranean', 5: 'American' };
const features = [
  [
    Refrigerator,
    'Pantry',
    'See what needs using first.',
    'Keep track of quantities and see which ingredients expire in the next seven days.',
    '/pantry',
  ],
  [
    ChefHat,
    'AI recipes',
    'One pantry, three ideas.',
    'Choose your ingredients, dietary needs and cooking time. Compare three recipes and keep your favourites.',
    '/generate',
  ],
  [
    CalendarDays,
    'Meal plan',
    'Give each recipe a day.',
    'Pick breakfast, lunch and dinner from your collection and see the week at a glance.',
    '/meal-plan',
  ],
  [
    ShoppingBasket,
    'Shopping',
    'From basket to pantry.',
    'Check off groceries as you shop, then move the checked items into your pantry.',
    '/shopping-list',
  ],
];
function Walkthrough() {
  const [tab, setTab] = useState(0);
  const [checked, setChecked] = useState(['Basil']);
  const [, label, title, copy, route] = features[tab];
  const { user } = useAuth();
  return (
    <motion.section
      className="walk"
      id="kitchen"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
    >
      <div className="stack">
        <p className="eyebrow">The living kitchen</p>
        <h2 className="display">A week in your kitchen.</h2>
        <div className="row wrap">
          {features.map(([Icon, name], i) => (
            <button key={name} className="chip" aria-pressed={tab === i} onClick={() => setTab(i)}>
              <Icon size={16} />
              {name}
            </button>
          ))}
        </div>
        <h3>{title}</h3>
        <p>{copy}</p>
        <Link className="text-link" to={user ? route : '/signup'}>
          {user ? 'Open ' + label : 'Get started'} <ArrowRight />
        </Link>
      </div>
      <motion.div
        key={tab}
        className="demo"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <img src={menu[tab].image} alt="" />
        <div className="panel">
          <div className="eyebrow">Sample · {label}</div>
          {tab === 3
            ? menu[0].ingredients.map((x) => (
                <label key={x} className="row">
                  <input
                    type="checkbox"
                    checked={checked.includes(x)}
                    onChange={() =>
                      setChecked(checked.includes(x) ? checked.filter((y) => y !== x) : [...checked, x])
                    }
                  />
                  {x}
                </label>
              ))
            : [
                [
                  ['Basil', 'Use soon'],
                  ['Tomatoes', '6 pieces'],
                  ['Spaghetti', '250 g'],
                ],
                menu.slice(0, 3).map((x) => [x.name, x.time]),
                [
                  ['Monday', 'Basil spaghetti'],
                  ['Tuesday', 'Teriyaki salmon'],
                  ['Wednesday', 'Paneer masala'],
                ],
              ][tab].map(([a, b]) => (
                <div key={a} className="split">
                  <strong>{a}</strong>
                  <small>{b}</small>
                </div>
              ))}
        </div>
      </motion.div>
    </motion.section>
  );
}
export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const destination = user ? '/generate' : '/signup';

  return (
    <main id="main" className="home">
      <SushiConveyorMenu
        className="hero"
        items={menu}
        legend={legend}
        autoplay
        eyebrow="Sample recipes · Pick a plate"
        heading={
          <>
            What’s for
            <br />
            <em>dinner?</em>
          </>
        }
        caption="Turn what’s in your kitchen into three AI recipes, a weekly meal plan and a shopping list."
        action={
          <div className="row wrap">
            <ArrowFillButton to={destination} className="rust">
              Create recipes
            </ArrowFillButton>
            <Link to="#discover" className="text-link explore-dishes">
              Explore dishes <ArrowDown />
            </Link>
          </div>
        }
        onAdd={() => navigate(destination)}
      />
      <section id="discover" aria-label="Sample recipes">
        <DishOrbitCarousel
          scroll
          dishes={featured}
          tools={
            <Link to="#kitchen" className="text-link explore-dishes">
              Skip to features <ArrowDown />
            </Link>
          }
          actions={(dish) => (
            <>
              <a
                className="text-link"
                target="_blank"
                rel="noreferrer"
                href={
                  'https://www.youtube.com/results?search_query=' +
                  encodeURIComponent(dish.name + ' recipe')
                }
              >
                Find videos
              </a>
              <ArrowFillButton to={destination}>Create recipes</ArrowFillButton>
            </>
          )}
        />
      </section>
      <Walkthrough />
      <footer id="about">
        <div className="split">
          <strong>© {new Date().getFullYear()} Shefuシ by Ayush</strong>
          <div className="row">
            <a href="https://github.com/ayusshh66" aria-label="GitHub">
              <FaGithub />
            </a>
            <a href="https://x.com/AyushDevlps" aria-label="X">
              <FaTwitter />
            </a>
            <a href="mailto:hemdaniayush2007@gmail.com" aria-label="Email">
              <Mail />
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
