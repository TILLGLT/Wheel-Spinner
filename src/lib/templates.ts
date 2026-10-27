export interface WheelTemplate {
  id: string;
  name: string;
  description: string;
  entries: string[];
  free?: boolean;
}

export const FREE_TEMPLATE_IDS = new Set(["days", "months", "yes-no", "coin", "numbers-10"]);

export const TEMPLATES: WheelTemplate[] = [
  {
    id: "days",
    name: "Days of the Week",
    description: "All 7 days",
    entries: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    free: true,
  },
  {
    id: "months",
    name: "Months of the Year",
    description: "All 12 months",
    entries: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    free: true,
  },
  {
    id: "yes-no",
    name: "Yes / No",
    description: "Simple binary choice",
    entries: ["Yes", "No"],
    free: true,
  },
  {
    id: "coin",
    name: "Coin Flip",
    description: "Heads or tails",
    entries: ["Heads", "Tails"],
    free: true,
  },
  {
    id: "numbers-10",
    name: "Numbers 1–10",
    description: "Numbers one through ten",
    entries: Array.from({ length: 10 }, (_, i) => String(i + 1)),
    free: true,
  },
  {
    id: "meals",
    name: "Meal Choices",
    description: "Popular meal options",
    entries: ["Pizza", "Sushi", "Tacos", "Burger", "Pasta", "Salad", "Ramen", "Steak", "Thai Food", "Indian Food", "BBQ", "Sandwiches"],
  },
  {
    id: "numbers-100",
    name: "Numbers 1–100",
    description: "Numbers one through one hundred",
    entries: Array.from({ length: 100 }, (_, i) => String(i + 1)),
  },
  {
    id: "numbers-1000",
    name: "Numbers 1–1000",
    description: "Numbers one through one thousand",
    entries: Array.from({ length: 1000 }, (_, i) => String(i + 1)),
  },
  {
    id: "names",
    name: "Popular Names",
    description: "A selection of popular first names",
    entries: ["Emma", "Liam", "Olivia", "Noah", "Ava", "William", "Sophia", "James", "Isabella", "Oliver", "Charlotte", "Elijah", "Amelia", "Lucas", "Mia", "Mason", "Harper", "Ethan", "Evelyn", "Logan", "Abigail", "Aiden", "Emily", "Jackson", "Elizabeth", "Sebastian", "Mila", "Carter", "Ella", "Jayden"],
  },
  {
    id: "rps",
    name: "Rock / Paper / Scissors",
    description: "Classic hand game",
    entries: ["Rock", "Paper", "Scissors"],
  },
  {
    id: "colors",
    name: "Colors",
    description: "Spectrum of colors",
    entries: ["Red", "Orange", "Yellow", "Green", "Blue", "Indigo", "Violet", "Pink", "Gold", "Silver", "Teal", "Magenta"],
  },
  {
    id: "zodiac",
    name: "Zodiac Signs",
    description: "All 12 zodiac signs",
    entries: ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"],
  },
  {
    id: "seasons",
    name: "Seasons",
    description: "Four seasons of the year",
    entries: ["Spring", "Summer", "Fall", "Winter"],
  },
  {
    id: "truth-dare",
    name: "Truth or Dare",
    description: "Classic game choices",
    entries: ["Truth", "Dare"],
  },
  {
    id: "directions",
    name: "Compass Directions",
    description: "Cardinal directions",
    entries: ["North", "South", "East", "West", "Northeast", "Northwest", "Southeast", "Southwest"],
  },
  {
    id: "planets",
    name: "Planets",
    description: "Planets of the solar system",
    entries: ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"],
  },
];
