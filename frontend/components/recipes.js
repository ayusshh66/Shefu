export const cuisines = [
  'Any',
  'Italian',
  'Mexican',
  'Indian',
  'Chinese',
  'Japanese',
  'Thai',
  'French',
  'Mediterranean',
  'American',
];
export const diets = ['Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Keto', 'Paleo'];
const photos = [
  [/spaghetti|tomato pasta|pasta pomodoro/i, 'spaghetti'],
  [/paneer (masala|tikka|butter)|butter paneer/i, 'paneer'],
  [/teriyaki salmon|salmon (rice|bowl)|salmon teriyaki/i, 'teriyaki'],
  [/salmon salad/i, 'salad'],
  [/fried egg|sunny side up/i, 'egg'],
  [/ribeye|steak frites/i, 'steak'],
  [/sea bass/i, 'fish'],
  [/melon .*salad|melon prosciutto/i, 'orange'],
  [/chickpea salad|greek salad/i, 'chickpea'],
];
const illustrations = [
  [/curry|masala|korma|sabzi|\bdal\b|dhal|aloo|chana/i, 'curry'],
  [/skewer|kebab|tandoori|grilled vegetables|roasted vegetables/i, 'grill'],
  [/toast|avocado sandwich/i, 'toast'],
  [/pasta|penne|linguine|fettuccine/i, 'pasta'],
  [/salad|greens|slaw/i, 'greens'],
  [/rice|biryani|pilaf|pulao|risotto|khichdi/i, 'rice'],
  [/soup|bisque|chowder/i, 'soup'],
  [/cake|berry tart/i, 'cake'],
  [/taco|fajita/i, 'tacos'],
];
const accents = ['#ec9874', '#a8c38f', '#f2d58a', '#dfb3a6', '#a4c7ce'];
export function dish(r, i = 0, eyebrow = 'From your collection') {
  const words = r.name.trim().split(/\s+/);
  let split = 1;
  for (let k = 1; k < words.length; k++)
    if (
      Math.abs(words.slice(0, k).join(' ').length - r.name.length / 2) <
      Math.abs(words.slice(0, split).join(' ').length - r.name.length / 2)
    )
      split = k;
  const match = photos.find(([regex]) => regex.test(r.name));
  const artwork = match || illustrations.find(([regex]) => regex.test(r.name));
  const fallback =
    '/kitchen/' + (artwork ? artwork[1] : 'place-setting') + '.' + (artwork ? 'webp' : 'svg');
  const image = r.imageUrl || r.image_url || r.image || fallback;
  return {
    title: words.length === 1 ? '' : words.slice(0, split).join(' '),
    subtitle: words.length === 1 ? r.name : words.slice(split).join(' '),
    label: r.name,
    image,
    fallback,
    alt:
      match || image !== fallback
        ? r.name
        : artwork
          ? 'Recipe illustration for ' + r.name
          : 'Decorative plate',
    eyebrow,
    accent: accents[i % accents.length],
    minutes:
      Number(r.prepTime ?? r.prep_time ?? 0) +
        Number(r.cookTime ?? r.cook_time ?? r.cookingTime ?? r.cooking_time ?? 0) ||
      r.totalTime ||
      r.time ||
      r.duration,
    cuisine: r.cuisineType || r.cuisine_type || r.cuisine,
    servings: r.servings,
    difficulty: r.difficulty,
    description: r.description,
    ingredients: (r.ingredients || r.recipeIngredients || []).map(
      (x) => x.name || x.ingredientName || x,
    ),
    recipe: r,
  };
}
