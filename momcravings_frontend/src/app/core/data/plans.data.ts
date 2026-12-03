import { SubscriptionPlan } from '../models';

/** Illustrative prices; editable from the admin panel (Phase 5). */
export const SEED_PLANS: SubscriptionPlan[] = [
  {
    id: 'p-weekly-lunch', name: 'Weekly Lunch Plan', description: 'Try us for a week — fresh lunch delivered Monday to Saturday.',
    mealType: 'LUNCH', duration: 'WEEKLY', validityDays: 7, totalMeals: 6, price: 549, mrp: 594,
    benefits: ['Regular Veg Thali every day', 'Free delivery', 'Skip a day anytime before cutoff'], popular: false, active: true,
  },
  {
    id: 'p-weekly-dinner', name: 'Weekly Dinner Plan', description: 'Hot dinner at your door after work, six days a week.',
    mealType: 'DINNER', duration: 'WEEKLY', validityDays: 7, totalMeals: 6, price: 549, mrp: 594,
    benefits: ['Rotating dinner menu', 'Free delivery', 'Skip a day anytime before cutoff'], popular: false, active: true,
  },
  {
    id: 'p-monthly-lunch', name: 'Monthly Lunch Plan', description: 'Our most popular plan for working professionals and students.',
    mealType: 'LUNCH', duration: 'MONTHLY', validityDays: 30, totalMeals: 26, price: 2199, mrp: 2574,
    benefits: ['26 home-style lunches', 'Free delivery', 'Pause up to 5 days', 'Sweet every Saturday'], popular: true, active: true,
  },
  {
    id: 'p-monthly-dinner', name: 'Monthly Dinner Plan', description: 'Never worry about dinner again this month.',
    mealType: 'DINNER', duration: 'MONTHLY', validityDays: 30, totalMeals: 26, price: 2199, mrp: 2574,
    benefits: ['26 home-style dinners', 'Free delivery', 'Pause up to 5 days', 'Special Sunday menu on request'], popular: false, active: true,
  },
  {
    id: 'p-monthly-both', name: 'Monthly Lunch + Dinner Plan', description: 'Both meals sorted for the whole month — best value.',
    mealType: 'LUNCH_DINNER', duration: 'MONTHLY', validityDays: 30, totalMeals: 52, price: 4199, mrp: 5148,
    benefits: ['52 meals (lunch + dinner)', 'Free delivery', 'Pause up to 7 days', 'Priority support on WhatsApp', 'Free sweet twice a week'], popular: false, active: true,
  },
];
