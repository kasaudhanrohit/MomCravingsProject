import { DietType, FoodItem, MealType } from '../models';

interface FoodSeed {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  mealType: MealType;
  dietType?: DietType;
  price: number;
  mrp?: number;
  description: string;
  ingredients: string[];
  dietaryInfo: string[];
  calories: number;
  spiceLevel: 0 | 1 | 2 | 3;
  featured?: boolean;
  available?: boolean;
  popularity: number;
  rating: number;
  ratingCount: number;
}

const SEEDS: FoodSeed[] = [
  {
    id: 'f-regular-veg-thali', name: 'Regular Veg Thali', slug: 'regular-veg-thali', categoryId: 'c-regular-thali', mealType: 'BOTH', price: 99, mrp: 120,
    description: 'Our everyday favourite: dal tadka, seasonal sabzi, jeera rice, 4 phulkas, boondi raita, salad and achaar — just like a weekday lunch at home.',
    ingredients: ['Toor dal', 'Seasonal vegetables', 'Basmati rice', 'Whole-wheat phulka', 'Curd', 'Cucumber & tomato', 'Mango pickle'],
    dietaryInfo: ['Contains dairy', 'Contains gluten', 'Cooked in cold-pressed groundnut oil'], calories: 720, spiceLevel: 1, featured: true, popularity: 98, rating: 4.7, ratingCount: 412,
  },
  {
    id: 'f-special-veg-thali', name: 'Special Veg Thali', slug: 'special-veg-thali', categoryId: 'c-special-thali', mealType: 'BOTH', price: 149, mrp: 179,
    description: 'A fuller spread for hungry days: paneer butter masala, dal fry, bhindi masala, jeera rice, 4 phulkas, papad, salad, achaar and a bowl of kheer.',
    ingredients: ['Paneer', 'Toor dal', 'Bhindi', 'Basmati rice', 'Whole-wheat phulka', 'Milk & rice kheer', 'Papad'],
    dietaryInfo: ['Contains dairy', 'Contains gluten', 'Contains nuts (kheer)'], calories: 980, spiceLevel: 2, featured: true, popularity: 92, rating: 4.8, ratingCount: 268,
  },
  {
    id: 'f-dal-rice-box', name: 'Dal Rice Box', slug: 'dal-rice-box', categoryId: 'c-rice-dal', mealType: 'LUNCH', price: 79,
    description: 'Simple and soulful — ghee-tempered dal tadka with steamed jeera rice and a spoon of homemade achaar. The meal every Indian kid grew up on.',
    ingredients: ['Toor dal', 'Moong dal', 'Basmati rice', 'Cumin', 'Ghee', 'Garlic', 'Mango pickle'],
    dietaryInfo: ['Contains dairy (ghee)', 'Gluten-free'], calories: 540, spiceLevel: 1, popularity: 85, rating: 4.6, ratingCount: 305,
  },
  {
    id: 'f-roti-sabzi-box', name: 'Roti Sabzi Box', slug: 'roti-sabzi-box', categoryId: 'c-roti-sabzi', mealType: 'BOTH', price: 89,
    description: '4 soft phulkas with the sabzi of the day (aloo gobi today) and a small bowl of dal — light, balanced and filling.',
    ingredients: ['Whole-wheat flour', 'Potato', 'Cauliflower', 'Toor dal', 'Turmeric', 'Coriander'],
    dietaryInfo: ['Contains gluten', 'No onion-garlic option on request'], calories: 610, spiceLevel: 1, featured: true, popularity: 88, rating: 4.5, ratingCount: 221,
  },
  {
    id: 'f-paneer-thali', name: 'Paneer Thali', slug: 'paneer-thali', categoryId: 'c-special-thali', mealType: 'BOTH', price: 159, mrp: 189,
    description: 'Kadhai paneer in a rich tomato gravy, dal makhani, jeera rice, 4 butter phulkas, raita and a sweet — our most-loved weekend treat.',
    ingredients: ['Fresh paneer', 'Capsicum', 'Whole urad dal', 'Butter', 'Basmati rice', 'Whole-wheat phulka', 'Curd'],
    dietaryInfo: ['Contains dairy', 'Contains gluten'], calories: 1020, spiceLevel: 2, featured: true, popularity: 95, rating: 4.8, ratingCount: 356,
  },
  {
    id: 'f-rajma-rice', name: 'Rajma Rice', slug: 'rajma-rice', categoryId: 'c-rice-dal', mealType: 'LUNCH', price: 99,
    description: 'Slow-cooked Jammu-style rajma in an onion-tomato masala over steamed rice, with onion rings and a wedge of lemon.',
    ingredients: ['Red kidney beans', 'Onion', 'Tomato', 'Ginger-garlic', 'Basmati rice', 'Lemon'],
    dietaryInfo: ['Vegan', 'Gluten-free'], calories: 650, spiceLevel: 2, featured: true, popularity: 90, rating: 4.7, ratingCount: 290,
  },
  {
    id: 'f-chole-rice', name: 'Chole Rice', slug: 'chole-rice', categoryId: 'c-rice-dal', mealType: 'LUNCH', price: 99,
    description: 'Punjabi chole simmered with homemade spice mix, served with jeera rice, sliced onions and lemon.',
    ingredients: ['Chickpeas', 'Onion', 'Tomato', 'Chole masala', 'Basmati rice', 'Lemon'],
    dietaryInfo: ['Vegan', 'Gluten-free'], calories: 680, spiceLevel: 2, popularity: 84, rating: 4.6, ratingCount: 198,
  },
  {
    id: 'f-aloo-paratha-combo', name: 'Aloo Paratha Combo', slug: 'aloo-paratha-combo', categoryId: 'c-roti-sabzi', mealType: 'BOTH', price: 89,
    description: '2 stuffed aloo parathas roasted with a dab of butter, served with fresh curd and spicy mango achaar.',
    ingredients: ['Whole-wheat flour', 'Potato', 'Green chilli', 'Coriander', 'Butter', 'Curd', 'Mango pickle'],
    dietaryInfo: ['Contains dairy', 'Contains gluten'], calories: 690, spiceLevel: 1, popularity: 87, rating: 4.7, ratingCount: 244,
  },
  {
    id: 'f-special-dinner-box', name: 'Special Dinner Box', slug: 'special-dinner-box', categoryId: 'c-dinner-box', mealType: 'DINNER', price: 129, mrp: 149,
    description: 'Laccha paratha with paneer butter masala, palak paneer and a bowl of rice kheer — a proper dinner after a long day.',
    ingredients: ['Paneer', 'Spinach', 'Whole-wheat flour', 'Butter', 'Milk', 'Rice', 'Cardamom'],
    dietaryInfo: ['Contains dairy', 'Contains gluten', 'Contains nuts (kheer)'], calories: 940, spiceLevel: 1, featured: true, popularity: 89, rating: 4.7, ratingCount: 176,
  },
  {
    id: 'f-mini-lunch-box', name: 'Mini Lunch Box', slug: 'mini-lunch-box', categoryId: 'c-lunch-box', mealType: 'LUNCH', price: 69,
    description: '2 phulkas, sabzi of the day and a portion of jeera rice — perfect for a light lunch at your desk.',
    ingredients: ['Whole-wheat phulka', 'Seasonal vegetables', 'Basmati rice', 'Cumin'],
    dietaryInfo: ['Contains gluten'], calories: 450, spiceLevel: 1, popularity: 80, rating: 4.4, ratingCount: 187,
  },
  {
    id: 'f-executive-lunch-box', name: 'Executive Lunch Box', slug: 'executive-lunch-box', categoryId: 'c-lunch-box', mealType: 'LUNCH', price: 119,
    description: 'A 5-compartment tiffin: paneer masala, dal, jeera rice, 4 phulkas and a gulab jamun. Packed spill-proof for office delivery.',
    ingredients: ['Paneer', 'Toor dal', 'Basmati rice', 'Whole-wheat phulka', 'Gulab jamun'],
    dietaryInfo: ['Contains dairy', 'Contains gluten'], calories: 860, spiceLevel: 1, popularity: 83, rating: 4.6, ratingCount: 142,
  },
  {
    id: 'f-egg-curry-thali', name: 'Egg Curry Thali', slug: 'egg-curry-thali', categoryId: 'c-regular-thali', mealType: 'DINNER', dietType: 'NON_VEG', price: 139,
    description: 'Two boiled eggs in a homestyle onion-tomato curry with dal, jeera rice, 4 phulkas and raita.',
    ingredients: ['Eggs', 'Onion', 'Tomato', 'Toor dal', 'Basmati rice', 'Whole-wheat phulka', 'Curd'],
    dietaryInfo: ['Contains egg', 'Contains dairy', 'Contains gluten'], calories: 880, spiceLevel: 2, popularity: 78, rating: 4.5, ratingCount: 121,
  },
  {
    id: 'f-chicken-curry-box', name: 'Chicken Curry Box', slug: 'chicken-curry-box', categoryId: 'c-dinner-box', mealType: 'DINNER', dietType: 'NON_VEG', price: 169, mrp: 189,
    description: 'Mom-style chicken curry (bone-in) with steamed rice, 2 phulkas and kachumber salad.',
    ingredients: ['Chicken', 'Onion', 'Tomato', 'Ginger-garlic', 'Garam masala', 'Basmati rice', 'Whole-wheat phulka'],
    dietaryInfo: ['Contains gluten', 'Halal chicken'], calories: 960, spiceLevel: 3, featured: true, popularity: 91, rating: 4.7, ratingCount: 203,
  },
  {
    id: 'f-khichdi-kadhi-combo', name: 'Khichdi Kadhi Combo', slug: 'khichdi-kadhi-combo', categoryId: 'c-rice-dal', mealType: 'DINNER', price: 89,
    description: 'Moong dal khichdi with a dollop of ghee, Gujarati-style kadhi with pakodas, papad and achaar. Comfort in a bowl.',
    ingredients: ['Moong dal', 'Rice', 'Ghee', 'Curd', 'Besan', 'Papad'],
    dietaryInfo: ['Contains dairy', 'Gluten-free'], calories: 600, spiceLevel: 0, popularity: 76, rating: 4.6, ratingCount: 98,
  },
  {
    id: 'f-veg-poha', name: 'Indori Poha', slug: 'veg-poha', categoryId: 'c-snacks', mealType: 'BOTH', price: 49,
    description: 'Fluffy poha tempered with mustard, curry leaves and peanuts, topped with sev and a squeeze of lemon.',
    ingredients: ['Flattened rice', 'Peanuts', 'Onion', 'Curry leaves', 'Sev', 'Lemon'],
    dietaryInfo: ['Vegan', 'Contains peanuts'], calories: 320, spiceLevel: 1, popularity: 72, rating: 4.5, ratingCount: 134,
  },
  {
    id: 'f-samosa-chutney', name: 'Samosa with Chutney (2 pcs)', slug: 'samosa-chutney', categoryId: 'c-snacks', mealType: 'BOTH', price: 39,
    description: 'Crisp hand-folded samosas with spiced potato-pea filling, served with mint and tamarind chutneys.',
    ingredients: ['Maida', 'Potato', 'Green peas', 'Spices', 'Mint', 'Tamarind'],
    dietaryInfo: ['Vegan', 'Contains gluten', 'Deep fried'], calories: 380, spiceLevel: 2, available: false, popularity: 70, rating: 4.4, ratingCount: 160,
  },
  {
    id: 'f-gulab-jamun', name: 'Gulab Jamun (2 pcs)', slug: 'gulab-jamun', categoryId: 'c-snacks', mealType: 'BOTH', price: 40,
    description: 'Soft khoya gulab jamuns soaked in cardamom-saffron syrup. Best enjoyed warm.',
    ingredients: ['Khoya', 'Sugar', 'Cardamom', 'Saffron', 'Ghee'],
    dietaryInfo: ['Contains dairy', 'Contains gluten'], calories: 300, spiceLevel: 0, popularity: 74, rating: 4.8, ratingCount: 210,
  },
];

const SEED_TIME = '2026-06-01T09:00:00.000Z';

export const SEED_FOODS: FoodItem[] = SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  slug: s.slug,
  description: s.description,
  categoryId: s.categoryId,
  mealType: s.mealType,
  dietType: s.dietType ?? 'VEG',
  price: s.price,
  mrp: s.mrp,
  imageUrl: `images/foods/${s.slug}.svg`,
  gallery: [`images/foods/${s.slug}.svg`, `images/foods/${s.slug}-2.svg`],
  ingredients: s.ingredients,
  dietaryInfo: s.dietaryInfo,
  calories: s.calories,
  spiceLevel: s.spiceLevel,
  available: s.available ?? true,
  featured: s.featured ?? false,
  popularity: s.popularity,
  rating: s.rating,
  ratingCount: s.ratingCount,
  createdAt: SEED_TIME,
  updatedAt: SEED_TIME,
}));
