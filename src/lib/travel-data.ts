import dubaiImage from "@/assets/dubai-travel.webp";
import kyotoImage from "@/assets/kyoto-travel.webp";
import malaysiaImage from "@/assets/malaysia-travel.webp";
import maldivesImage from "@/assets/maldives-travel.webp";
import singaporeImage from "@/assets/singapore-travel.webp";
import swissImage from "@/assets/swiss-travel.webp";
import thailandImage from "@/assets/thailand-travel.webp";

export type Destination = {
  country: string;
  city: string;
  region: string;
  nights: number;
  price: number;
  image: string;
  season: string;
  tagline: string;
};

export type TravelPackage = {
  id: string;
  country: string;
  title: string;
  nights: number;
  days: number;
  price: number;
  bookings: number;
  status: "Published" | "Draft";
  image: string;
  inclusions: string[];
};

export type BookingStatus = "Confirmed" | "Awaiting payment" | "Preparing";

export type Booking = {
  id: string;
  customer: string;
  initials: string;
  destination: string;
  travelDate: string;
  travellers: number;
  amount: number;
  paid: number;
  status: BookingStatus;
};

export type Vendor = {
  id: string;
  name: string;
  company: string;
  email?: string;
  phone?: string;
  rateCard?: {
    hotels?: number;
    food?: number;
    transport?: number;
    activities?: number;
  };
  city: string;
  country: string;
  services: string[];
  currency: string;
  rate: number;
  terms: string;
  pending: number;
  rating: string;
};

export type Customer = {
  id: string;
  name: string;
  initials: string;
  email: string;
  phone: string;
  trips: number;
  spent: number;
  nextTrip: string;
};

export const destinations: Destination[] = [
  {
    country: "Japan",
    city: "Kyoto",
    region: "East Asia",
    nights: 6,
    price: 128000,
    image: kyotoImage,
    season: "Mar – May",
    tagline: "Quiet lanes, old shrines, and spring in bloom.",
  },
  {
    country: "Maldives",
    city: "North Malé Atoll",
    region: "South Asia",
    nights: 3,
    price: 96500,
    image: maldivesImage,
    season: "Nov – Apr",
    tagline: "A little more sky, a little less schedule.",
  },
  {
    country: "United Arab Emirates",
    city: "Dubai",
    region: "Middle East",
    nights: 4,
    price: 78500,
    image: dubaiImage,
    season: "Oct – Apr",
    tagline: "A city of wide horizons and late nights.",
  },
  {
    country: "Switzerland",
    city: "Lauterbrunnen",
    region: "Europe",
    nights: 6,
    price: 164000,
    image: swissImage,
    season: "Jun – Sep",
    tagline: "Alpine air, lake light, and slower mornings.",
  },
  {
    country: "Singapore",
    city: "Singapore",
    region: "Southeast Asia",
    nights: 3,
    price: 68900,
    image: singaporeImage,
    season: "Feb – Apr",
    tagline: "Garden paths meet a skyline made for evenings.",
  },
  {
    country: "Thailand",
    city: "Krabi",
    region: "Southeast Asia",
    nights: 5,
    price: 84200,
    image: thailandImage,
    season: "Nov – Mar",
    tagline: "Longtail boats, warm water, nowhere to rush.",
  },
  {
    country: "Malaysia",
    city: "Kuala Lumpur",
    region: "Southeast Asia",
    nights: 4,
    price: 61400,
    image: malaysiaImage,
    season: "May – Aug",
    tagline: "A city break with a softer tropical edge.",
  },
];

export const initialPackages: TravelPackage[] = [
  {
    id: "PK-204",
    country: "Dubai",
    title: "The city, after hours",
    nights: 4,
    days: 5,
    price: 78500,
    bookings: 18,
    status: "Published",
    image: dubaiImage,
    inclusions: ["Flights", "4-star stay", "Desert evening"],
  },
  {
    id: "PK-198",
    country: "Singapore",
    title: "A garden in the city",
    nights: 3,
    days: 4,
    price: 68900,
    bookings: 12,
    status: "Published",
    image: singaporeImage,
    inclusions: ["Flights", "Boutique hotel", "City pass"],
  },
  {
    id: "PK-186",
    country: "Thailand",
    title: "The Andaman edit",
    nights: 5,
    days: 6,
    price: 84200,
    bookings: 9,
    status: "Published",
    image: thailandImage,
    inclusions: ["Flights", "Beach stay", "Island day"],
  },
  {
    id: "PK-172",
    country: "Switzerland",
    title: "A slower kind of altitude",
    nights: 6,
    days: 7,
    price: 164000,
    bookings: 7,
    status: "Published",
    image: swissImage,
    inclusions: ["Flights", "Rail pass", "Mountain stay"],
  },
  {
    id: "PK-165",
    country: "Malaysia",
    title: "Kuala Lumpur, unhurried",
    nights: 4,
    days: 5,
    price: 61400,
    bookings: 6,
    status: "Draft",
    image: malaysiaImage,
    inclusions: ["Flights", "City hotel", "Food walk"],
  },
  {
    id: "PK-151",
    country: "Maldives",
    title: "Where the water begins",
    nights: 3,
    days: 4,
    price: 96500,
    bookings: 11,
    status: "Published",
    image: maldivesImage,
    inclusions: ["Flights", "Island resort", "Lagoon cruise"],
  },
];

export const initialBookings: Booking[] = [
  {
    id: "SH-2408",
    customer: "Aarav Mehta",
    initials: "AM",
    destination: "Dubai",
    travelDate: "12 Dec 2026",
    travellers: 2,
    amount: 157000,
    paid: 157000,
    status: "Confirmed",
  },
  {
    id: "SH-2407",
    customer: "Diya Kapoor",
    initials: "DK",
    destination: "Kyoto, Japan",
    travelDate: "18 Dec 2026",
    travellers: 4,
    amount: 608000,
    paid: 304000,
    status: "Awaiting payment",
  },
  {
    id: "SH-2406",
    customer: "Ishaan Rao",
    initials: "IR",
    destination: "Maldives",
    travelDate: "22 Dec 2026",
    travellers: 2,
    amount: 193000,
    paid: 96500,
    status: "Preparing",
  },
  {
    id: "SH-2405",
    customer: "Mira Shah",
    initials: "MS",
    destination: "Singapore",
    travelDate: "05 Jan 2027",
    travellers: 3,
    amount: 206700,
    paid: 206700,
    status: "Confirmed",
  },
  {
    id: "SH-2404",
    customer: "Kabir Nair",
    initials: "KN",
    destination: "Switzerland",
    travelDate: "15 Jan 2027",
    travellers: 2,
    amount: 328000,
    paid: 164000,
    status: "Awaiting payment",
  },
];

export const initialVendors: Vendor[] = [
  {
    id: "VD-071",
    name: "Nadia Al Mansoori",
    company: "Palm & Dune Travel",
    city: "Dubai",
    country: "United Arab Emirates",
    services: ["Stays", "Transport", "Activities"],
    currency: "AED",
    rate: 1360,
    terms: "Net 14 days",
    pending: 42800,
    rating: "4.9",
  },
  {
    id: "VD-068",
    name: "Kenji Mori",
    company: "Kizuna Japan",
    city: "Kyoto",
    country: "Japan",
    services: ["Stays", "Dining", "Guides"],
    currency: "JPY",
    rate: 182000,
    terms: "50% on booking",
    pending: 0,
    rating: "5.0",
  },
  {
    id: "VD-063",
    name: "Lara Perera",
    company: "Lagoon House",
    city: "Malé",
    country: "Maldives",
    services: ["Stays", "Transport", "Dining"],
    currency: "USD",
    rate: 820,
    terms: "Net 7 days",
    pending: 680,
    rating: "4.8",
  },
  {
    id: "VD-058",
    name: "Sophie Keller",
    company: "Alpine Passage",
    city: "Lucerne",
    country: "Switzerland",
    services: ["Transport", "Activities", "Guides"],
    currency: "EUR",
    rate: 1250,
    terms: "Net 30 days",
    pending: 0,
    rating: "4.9",
  },
  {
    id: "VD-054",
    name: "Anong Chai",
    company: "Siam Slow Travel",
    city: "Krabi",
    country: "Thailand",
    services: ["Stays", "Dining", "Activities"],
    currency: "THB",
    rate: 32400,
    terms: "Net 14 days",
    pending: 14800,
    rating: "4.7",
  },
];

export const initialCustomers: Customer[] = [
  {
    id: "CU-109",
    name: "Aarav Mehta",
    initials: "AM",
    email: "aarav.mehta@example.com",
    phone: "+91 98765 12040",
    trips: 3,
    spent: 412000,
    nextTrip: "Dubai · 12 Dec",
  },
  {
    id: "CU-104",
    name: "Diya Kapoor",
    initials: "DK",
    email: "diya.kapoor@example.com",
    phone: "+91 98204 33418",
    trips: 2,
    spent: 298000,
    nextTrip: "Kyoto · 18 Dec",
  },
  {
    id: "CU-097",
    name: "Ishaan Rao",
    initials: "IR",
    email: "ishaan.rao@example.com",
    phone: "+91 98450 88210",
    trips: 4,
    spent: 645000,
    nextTrip: "Maldives · 22 Dec",
  },
  {
    id: "CU-091",
    name: "Mira Shah",
    initials: "MS",
    email: "mira.shah@example.com",
    phone: "+91 98190 22550",
    trips: 1,
    spent: 206700,
    nextTrip: "Singapore · 05 Jan",
  },
  {
    id: "CU-083",
    name: "Kabir Nair",
    initials: "KN",
    email: "kabir.nair@example.com",
    phone: "+91 98470 55319",
    trips: 2,
    spent: 375000,
    nextTrip: "Switzerland · 15 Jan",
  },
];

export const monthlyRevenue = [
  { month: "Jun", sales: 84, profit: 31 },
  { month: "Jul", sales: 92, profit: 37 },
  { month: "Aug", sales: 76, profit: 29 },
  { month: "Sep", sales: 108, profit: 42 },
  { month: "Oct", sales: 96, profit: 36 },
  { month: "Nov", sales: 132, profit: 54 },
];

export const packageInclusions = [
  "Round-trip flights",
  "Hotel accommodation",
  "Breakfast & dining",
  "Local transport",
  "Sightseeing & activities",
];
