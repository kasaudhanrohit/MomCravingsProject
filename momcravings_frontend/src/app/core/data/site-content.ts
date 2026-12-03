/** Static marketing copy for the customer website. Kept in one place so pages never duplicate it. */

export interface Feature {
  icon: string;
  title: string;
  text: string;
}

export interface Testimonial {
  name: string;
  role: string;
  quote: string;
  rating: number;
  initials: string;
}

export const WHY_CHOOSE: Feature[] = [
  { icon: 'bi-house-heart', title: 'Cooked in a home kitchen', text: 'Every meal is prepared fresh each morning by home cooks — no central factory, no reheated food.' },
  { icon: 'bi-droplet-half', title: 'Less oil, no preservatives', text: 'Cold-pressed oils, hand-ground masalas and zero artificial colours or MSG.' },
  { icon: 'bi-calendar2-week', title: 'A new menu every day', text: 'Seasonal sabzis and rotating specials so you never get bored of your tiffin.' },
  { icon: 'bi-box-seam', title: 'Hygienic, spill-proof packing', text: 'Food-grade compartment boxes that keep dal and sabzi separate and warm.' },
  { icon: 'bi-wallet2', title: 'Honest pricing', text: 'Full thalis from ₹99 and subscriptions that work out cheaper than cooking for one.' },
  { icon: 'bi-clock-history', title: 'On time, every time', text: 'Lunch and dinner slots you can count on — delivered or ready for pickup.' },
];

export const HOW_IT_WORKS: Feature[] = [
  { icon: 'bi-journal-text', title: 'Pick your meal', text: "Browse today's lunch and dinner menu or choose a weekly / monthly tiffin plan." },
  { icon: 'bi-calendar-check', title: 'Choose a slot', text: 'Select home delivery or pickup, a date and a time slot that suits you.' },
  { icon: 'bi-credit-card', title: 'Pay your way', text: 'Pay online or choose cash on delivery — whatever is convenient.' },
  { icon: 'bi-emoji-smile', title: 'Enjoy ghar ka khana', text: 'We cook fresh and deliver it hot. Just like Mom used to make.' },
];

export const TESTIMONIALS: Testimonial[] = [
  { name: 'Ananya Kulkarni', role: 'Software engineer, Sector 62', initials: 'AK', rating: 5, quote: "I've been on the monthly lunch plan for 4 months. The dal tastes exactly like my aai's — and I've stopped ordering junk at work." },
  { name: 'Rohan Desai', role: 'MBA student, Sector 15', initials: 'RD', rating: 5, quote: 'Living in a PG, home food was what I missed most. The rajma rice on Wednesdays is my favourite day of the week!' },
  { name: 'Meera & Vikram Iyer', role: 'Working couple, Sector 50', initials: 'MI', rating: 4, quote: 'The dinner plan saves us so much time on weekdays. Portions are generous and nothing is oily. The paneer thali is a weekend must.' },
  { name: 'Sanjay Patil', role: 'Senior citizen, Sector 37', initials: 'SP', rating: 5, quote: 'They make my meals with less salt and no onion-garlic on request. Very caring team, always on time.' },
];

export const ABOUT_STATS: { value: string; label: string }[] = [
  { value: '1,20,000+', label: 'Meals served' },
  { value: '2,400+', label: 'Happy subscribers' },
  { value: '4.7★', label: 'Average rating' },
  { value: '6', label: 'Home cooks' },
];

export const ABOUT_VALUES: Feature[] = [
  { icon: 'bi-heart', title: 'Cooked with love', text: 'We cook every meal as if it were for our own family.' },
  { icon: 'bi-basket', title: 'Fresh, local ingredients', text: 'Vegetables bought every morning from local mandis and farmers.' },
  { icon: 'bi-shield-check', title: 'Clean kitchen', text: 'FSSAI-registered kitchen, regular hygiene audits and masked, gloved cooks.' },
];
