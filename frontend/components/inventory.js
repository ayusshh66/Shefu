import { Apple, Carrot, Milk, Beef, Wheat, Leaf, PackageOpen } from 'lucide-react';
export const categoryIcons = {
  Vegetables: Carrot,
  Fruits: Apple,
  Dairy: Milk,
  Meat: Beef,
  Grains: Wheat,
  Spices: Leaf,
  Other: PackageOpen,
};
export const categories = Object.keys(categoryIcons);
