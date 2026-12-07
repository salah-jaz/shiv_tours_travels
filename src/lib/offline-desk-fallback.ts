import dubaiImage from "@/assets/dubai-travel.webp";
import malaysiaImage from "@/assets/malaysia-travel.webp";
import maldivesImage from "@/assets/maldives-travel.webp";
import singaporeImage from "@/assets/singapore-travel.webp";
import swissImage from "@/assets/swiss-travel.webp";
import thailandImage from "@/assets/thailand-travel.webp";
import type { DeskSnapshot } from "@/lib/desk-api";

export const OFFLINE_DESK_STORAGE_KEY = "shiv_desk_offline_snapshot_v1";

function formatDayOffset(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function createInitialOfflineSnapshot(): DeskSnapshot {
  const todayLabel = formatDayOffset(0);
  const yesterdayLabel = formatDayOffset(-1);
  const tomorrowLabel = formatDayOffset(1);

  return {
    packages: [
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
    ],
    vendors: [
      {
        id: "VD-101",
        name: "Tariq Al Mansoor",
        company: "Desert Horizon DMC",
        city: "Dubai",
        country: "Dubai",
        email: "tariq@deserthorizon.example",
        phone: "+971 50 400 1122",
        services: ["Hotels", "Desert Safari", "Transfers"],
        currency: "AED",
        rate: 420,
        adultRate: 420,
        childRate: 280,
        sameChildRate: false,
        rateCard: { hotels: 240, food: 60, transport: 50, activities: 70 },
        terms: "Net 14 days",
        pending: 1850,
        rating: "4.9",
      },
      {
        id: "VD-102",
        name: "Lukas Meyer",
        company: "Alpine Rail & Stays",
        city: "Zurich",
        country: "Switzerland",
        email: "lukas@alpinerail.example",
        phone: "+41 44 500 2299",
        services: ["Hotels", "Transfers", "Sightseeing"],
        currency: "CHF",
        rate: 310,
        adultRate: 310,
        childRate: 310,
        sameChildRate: true,
        rateCard: { hotels: 180, food: 45, transport: 50, activities: 35 },
        terms: "Net 21 days",
        pending: 0,
        rating: "4.8",
      },
      {
        id: "VD-103",
        name: "Somchai Charoen",
        company: "Andaman Reef DMC",
        city: "Phuket",
        country: "Thailand",
        email: "somchai@andamanreef.example",
        phone: "+66 81 900 3344",
        services: ["Hotels", "Transfers", "Activities", "Meals"],
        currency: "THB",
        rate: 4500,
        adultRate: 4500,
        childRate: 3000,
        sameChildRate: false,
        rateCard: { hotels: 2200, food: 700, transport: 600, activities: 1000 },
        terms: "Net 7 days",
        pending: 0,
        rating: "4.8",
      },
      {
        id: "VD-104",
        name: "Farhan Lone",
        company: "Chinar Valley Travels",
        city: "Srinagar",
        country: "Kashmir",
        email: "farhan@chinarvalley.example",
        phone: "+91 94190 44556",
        services: ["Hotels", "Transfers", "Sightseeing", "Meals"],
        currency: "INR",
        rate: 4200,
        adultRate: 4200,
        childRate: 2800,
        sameChildRate: false,
        rateCard: { hotels: 2200, food: 800, transport: 700, activities: 500 },
        terms: "50% on booking",
        pending: 0,
        rating: "4.7",
      },
      {
        id: "VD-105",
        name: "Aiman Razak",
        company: "Petronas Horizon Tours",
        city: "Kuala Lumpur",
        country: "Malaysia",
        email: "aiman@petronashorizon.example",
        phone: "+60 12 300 7788",
        services: ["Hotels", "Transfers", "Sightseeing"],
        currency: "MYR",
        rate: 380,
        adultRate: 380,
        childRate: 380,
        sameChildRate: true,
        rateCard: { hotels: 200, food: 60, transport: 60, activities: 60 },
        terms: "Net 14 days",
        pending: 0,
        rating: "4.8",
      },
    ],
    customers: [
      {
        id: "CU-109",
        name: "Aarav Mehta",
        initials: "AM",
        email: "aarav.mehta@example.com",
        phone: "+91 98765 12040",
        nationality: "Indian",
        city: "Mumbai",
        trips: 2,
        spent: 235500,
        nextTrip: "Dubai · 12 Dec",
        leadId: "LD-201",
        members: [
          {
            id: "MEM-1091",
            name: "Aarav Mehta",
            relation: "Self",
            phone: "+91 98765 12040",
            email: "aarav.mehta@example.com",
            nationality: "Indian",
            documents: [],
          },
        ],
      },
    ],
    leads: [
      {
        id: "LD-201",
        name: "Aarav Mehta",
        email: "aarav.mehta@example.com",
        phone: "+91 98765 12040",
        city: "Mumbai",
        destination: "Dubai",
        nights: 4,
        budget: 165000,
        travellers: 2,
        adults: 2,
        source: "Instagram",
        priority: "Hot",
        assignedTo: "Irfan",
        assignedUserId: "USR-101",
        status: "Proposal sent",
        notes: "Marina view hotel + Burj Khalifa evening slots",
        createdAt: yesterdayLabel,
        followUp: todayLabel,
        followUpTime: "11:30",
        followUpType: "Call",
        quoteId: "QT-201",
      },
      {
        id: "LD-202",
        name: "Priya Nair",
        email: "priya.nair@example.com",
        phone: "+91 98400 22019",
        city: "Chennai",
        destination: "Maldives",
        nights: 3,
        budget: 210000,
        travellers: 2,
        adults: 2,
        source: "Website",
        priority: "Hot",
        assignedTo: "Ananya",
        assignedUserId: "USR-102",
        status: "New",
        notes: "Water villa honeymoon package enquiry",
        createdAt: todayLabel,
        followUp: tomorrowLabel,
        followUpTime: "15:00",
        followUpType: "WhatsApp",
      },
      {
        id: "LD-203",
        name: "Rohan Kulkarni",
        email: "rohan.k@example.com",
        phone: "+91 98220 77410",
        city: "Pune",
        destination: "Switzerland",
        nights: 6,
        budget: 340000,
        travellers: 4,
        adults: 2,
        children: 2,
        source: "Referral",
        priority: "Warm",
        assignedTo: "Irfan",
        assignedUserId: "USR-101",
        status: "Qualified",
        notes: "Lucerne + Interlaken scenic train family itinerary",
        createdAt: yesterdayLabel,
        followUp: tomorrowLabel,
        followUpTime: "12:00",
        followUpType: "Call",
      },
    ],
    quotes: [
      {
        id: "QT-201",
        leadId: "LD-201",
        customerName: "Aarav Mehta",
        email: "aarav.mehta@example.com",
        phone: "+91 98765 12040",
        destination: "Dubai",
        travellers: 2,
        travelDate: tomorrowLabel,
        tripTitle: "Dubai Marina & Desert Luxe",
        sellingPrice: 165000,
        costTotal: 132000,
        status: "Sent",
        notes: "4N 5-star Marina stay + private desert dinner",
        createdAt: yesterdayLabel,
      },
    ],
    bookings: [
      {
        id: "SH-1001",
        customer: "Aarav Mehta",
        initials: "AM",
        destination: "Dubai",
        travelDate: tomorrowLabel,
        travellers: 2,
        amount: 157000,
        paid: 50000,
        status: "Partially paid",
        leadId: "LD-201",
        customerId: "CU-109",
        memberIds: ["MEM-1091"],
      },
    ],
    payments: [
      {
        id: "PY-1001",
        bookingId: "SH-1001",
        amount: 50000,
        method: "UPI",
        paidAt: yesterdayLabel,
        note: "Advance deposit",
        accountId: "AC-CASH",
        transactionId: "TX-PY-1001",
      },
    ],
    accounts: [
      {
        id: "AC-CASH",
        name: "Cash",
        type: "Cash",
        balance: 50000,
        createdAt: yesterdayLabel,
      },
    ],
    accountTransactions: [
      {
        id: "TX-PY-1001",
        accountId: "AC-CASH",
        direction: "in",
        amount: 50000,
        note: "SH-1001 · Aarav Mehta · Advance deposit",
        kind: "entry",
        createdAt: yesterdayLabel,
        paymentId: "PY-1001",
      },
    ],
    groupTrips: [],
  };
}

export function loadOfflineDeskSnapshot(): DeskSnapshot {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(OFFLINE_DESK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DeskSnapshot;
        if (parsed && Array.isArray(parsed.leads) && Array.isArray(parsed.packages)) {
          return parsed;
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }
  const seeded = createInitialOfflineSnapshot();
  saveOfflineDeskSnapshot(seeded);
  return seeded;
}

export function saveOfflineDeskSnapshot(snapshot: DeskSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OFFLINE_DESK_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}
