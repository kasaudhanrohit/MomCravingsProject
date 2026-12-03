import { Category } from '../models';

export const SEED_CATEGORIES: Category[] = [
  { id: 'c-regular-thali', name: 'Regular Thali', slug: 'regular-thali', description: 'Complete everyday thalis — dal, sabzi, rice, rotis and more.', imageUrl: 'images/foods/regular-veg-thali.svg', active: true, sortOrder: 1 },
  { id: 'c-special-thali', name: 'Special Thali', slug: 'special-thali', description: 'Festive thalis with paneer, sweets and extra sides.', imageUrl: 'images/foods/special-veg-thali.svg', active: true, sortOrder: 2 },
  { id: 'c-lunch-box', name: 'Lunch Box', slug: 'lunch-box', description: 'Office-friendly tiffins packed in compartment boxes.', imageUrl: 'images/foods/executive-lunch-box.svg', active: true, sortOrder: 3 },
  { id: 'c-dinner-box', name: 'Dinner Box', slug: 'dinner-box', description: 'Hearty dinner tiffins to end the day well.', imageUrl: 'images/foods/special-dinner-box.svg', active: true, sortOrder: 4 },
  { id: 'c-roti-sabzi', name: 'Roti and Sabzi', slug: 'roti-and-sabzi', description: 'Soft phulkas and parathas with seasonal sabzi.', imageUrl: 'images/foods/roti-sabzi-box.svg', active: true, sortOrder: 5 },
  { id: 'c-rice-dal', name: 'Rice and Dal', slug: 'rice-and-dal', description: 'Comforting rice bowls — dal, rajma, chole and khichdi.', imageUrl: 'images/foods/rajma-rice.svg', active: true, sortOrder: 6 },
  { id: 'c-snacks', name: 'Snacks', slug: 'snacks', description: 'Light bites and sweets for in-between cravings.', imageUrl: 'images/foods/samosa-chutney.svg', active: true, sortOrder: 7 },
];
