import { dish } from './recipes';
export default function RecipePhoto({ recipe }) {
  const { image, fallback } = dish(recipe);
  return (
    <img
      className="plate"
      src={image}
      alt=""
      loading="lazy"
      onError={(e) => {
        if (!e.currentTarget.src.endsWith(fallback)) e.currentTarget.src = fallback;
      }}
    />
  );
}
