import type { Team } from "./types";

export const TEAMS: Team[] = [
  { id: "nld", name: "North London", short: "NLD", primary: "#ef4444", secondary: "#f8fafc", rating: 87, attack: 88, defense: 85, style: "High press" },
  { id: "mbl", name: "Manchester Blue", short: "MBL", primary: "#38bdf8", secondary: "#f8fafc", rating: 89, attack: 90, defense: 87, style: "Possession" },
  { id: "mry", name: "Merseyside Red", short: "MRY", primary: "#dc2626", secondary: "#facc15", rating: 88, attack: 89, defense: 86, style: "Gegenpress" },
  { id: "mdw", name: "Madrid White", short: "MDW", primary: "#f1f5f9", secondary: "#f59e0b", rating: 90, attack: 91, defense: 88, style: "Quick counter" },
  { id: "cat", name: "Catalonia FC", short: "CAT", primary: "#7c3aed", secondary: "#ef4444", rating: 88, attack: 89, defense: 84, style: "Tiki-taka" },
  { id: "mil", name: "Milano Blue", short: "MIL", primary: "#1d4ed8", secondary: "#111827", rating: 86, attack: 86, defense: 86, style: "Balanced" },
  { id: "mun", name: "Munich Stern", short: "MST", primary: "#e11d48", secondary: "#f8fafc", rating: 89, attack: 90, defense: 87, style: "Direct attack" },
  { id: "prs", name: "Paris Étoile", short: "PSE", primary: "#172554", secondary: "#ef4444", rating: 88, attack: 90, defense: 84, style: "Fast wingers" },
  { id: "ams", name: "Amsterdam Orange", short: "AMS", primary: "#f97316", secondary: "#111827", rating: 84, attack: 85, defense: 81, style: "Total football" },
  { id: "spg", name: "São Paulo Green", short: "SPG", primary: "#16a34a", secondary: "#facc15", rating: 85, attack: 86, defense: 82, style: "Flair" },
  { id: "bue", name: "Buenos Aires", short: "BAI", primary: "#60a5fa", secondary: "#f8fafc", rating: 85, attack: 85, defense: 83, style: "South American" },
  { id: "tky", name: "Tokyo Blue", short: "TKY", primary: "#2563eb", secondary: "#f43f5e", rating: 82, attack: 82, defense: 80, style: "Disciplined" },
];

export const FIRST_NAMES = [
  "Alex", "Marcus", "Leo", "Kai", "Noah", "Mateo", "Rafael", "Theo", "Lucas", "Jude",
  "Dante", "Hugo", "Enzo", "Finn", "Andre", "Santi", "Milan", "Omar", "Elias", "Rayan",
  "Tomi", "Nico", "Luca", "Ivan", "Samu", "Dario", "Kobe", "Aron", "Emil", "Yuri",
];

export const LAST_NAMES = [
  "Silva", "Santos", "Walker", "Costa", "Bennett", "Rossi", "Müller", "Kane", "Diaz", "Mensah",
  "Laurent", "Vidal", "Novak", "Fischer", "Moreau", "Pereira", "Brooks", "Romano", "Diallo", "Kovac",
  "Sato", "Torres", "Bakker", "Lindberg", "Silva", "Martins", "Okafor", "Reyes", "Nilsen", "Petrov",
];
