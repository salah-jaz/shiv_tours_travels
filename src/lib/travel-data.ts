import type { ExpenseBreakdown } from "@/lib/travel-finance";
import type { ItineraryDay } from "@/lib/travel-itinerary";

export type Destination = {
  country: string;
  city: string;
  nights: number;
  price: number;
  image: string;
  packageCount: number;
  vendorCount: number;
  bookingCount: number;
};

export type PackageExpenseKey =
  | "flights"
  | "hotels"
  | "food"
  | "transport"
  | "activities"
  | "entryTickets"
  | "railCruise"
  | "visa"
  | "insurance"
  | "guide"
  | "permits"
  | "connectivity"
  | "tips"
  | "dmcCharges"
  | "other";

export type PackageExpenses = Record<PackageExpenseKey, number>;

export type PackageChargeKey =
  | "serviceCharge"
  | "gatewayFee"
  | "gst"
  | "tcs"
  | "discount";

export type PackageCharges = Record<PackageChargeKey, number>;

export type PackageCustomExpense = {
  id: string;
  label: string;
  amount: number;
};

export type PackagePricingBasis = "Per Person" | "Per Couple" | "Family";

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
  category?: string;
  departureCity?: string;
  hotelCategory?: string;
  mealPlan?: string;
  pricingBasis?: PackagePricingBasis;
  minPax?: number;
  exclusions?: string[];
  expenses?: Partial<PackageExpenses>;
  charges?: Partial<PackageCharges>;
  customExpenses?: PackageCustomExpense[];
  costTotal?: number;
  notes?: string;
  itinerary?: ItineraryDay[];
  vendorSelection?: LeadVendorSelection;
};

export type BookingStatus =
  | "Awaiting payment"
  | "Partially paid"
  | "Confirmed"
  | "Closed";

export type DocumentType =
  | "Passport"
  | "Aadhar"
  | "PAN"
  | "Visa"
  | "Photo"
  | "Driving License"
  | "Other";

export const DOCUMENT_TYPES: DocumentType[] = [
  "Passport",
  "Aadhar",
  "PAN",
  "Visa",
  "Photo",
  "Driving License",
  "Other",
];

export const DEFAULT_REQUIRED_DOCS: string[] = ["Passport", "Aadhar", "Photo"];

export const MEMBER_RELATIONS: string[] = [
  "Self",
  "Spouse",
  "Child",
  "Parent",
  "Sibling",
  "Friend",
  "Colleague",
  "Other",
];

export type TravellerDocument = {
  id: string;
  type: DocumentType;
  label?: string;
  number?: string;
  expiryDate?: string;
  fileName?: string;
  mimeType?: string;
  fileUrl?: string;
  uploadedAt: string;
  notes?: string;
};

export type TravellerAgeCategory = "Adult" | "Child";

export type TravellerMember = {
  id: string;
  name: string;
  relation: string;
  passengerType?: TravellerAgeCategory;
  phone?: string;
  email?: string;
  dob?: string;
  gender?: "Male" | "Female" | "Other" | "";
  nationality?: string;
  passportNumber?: string;
  passportExpiry?: string;
  aadharNumber?: string;
  panNumber?: string;
  notes?: string;
  documents: TravellerDocument[];
};

export type Booking = {
  id: string;
  customer: string;
  initials: string;
  destination: string;
  travelDate: string;
  bookedDate?: string;
  returnDate?: string;
  days?: number;
  nights?: number;
  travellers: number;
  amount: number;
  paid: number;
  status: BookingStatus;
  leadId?: string;
  quoteId?: string;
  customerId?: string;
  vendorId?: string;
  adults?: number;
  children?: number;
  vendorPricing?: QuoteVendorPricing;
  charges?: Partial<PackageCharges>;
  groupTripId?: string;
  memberIds?: string[];
  requiredDocs?: string[];
  closedAt?: string;
  createdByUserId?: string;
};

export type VendorCommissionType = "percentage" | "flat";

export type LeadVendorSelection = {
  country: string;
  vendorId: string;
  vendorName?: string;
  vendorCompany?: string;
  rateOptionId?: string;
  rateOptionName?: string;
  currency: string;
  adultRate: number;
  childRate: number;
  sameChildRate?: boolean;
  adults?: number;
  children?: number;
  commissionType: VendorCommissionType;
  commissionValue: number;
  exchangeRate: number;
  conversionPercent?: number;
  conversionAmount?: number;
  updatedAt?: string;
};

export type QuoteVendorPricing = {
  vendorId: string;
  vendorName: string;
  vendorCompany?: string;
  rateOptionId?: string;
  rateOptionName?: string;
  country: string;
  currency: string;
  exchangeRate: number;
  adults: number;
  children: number;
  adultRate: number;
  childRate: number;
  commissionType: VendorCommissionType;
  commissionValue: number;
  adultCostLocal: number;
  childCostLocal: number;
  commissionLocal: number;
  totalVendorCostLocal: number;
  totalWithCommissionLocal?: number;
  adultCostInr: number;
  childCostInr: number;
  commissionInr: number;
  totalVendorCostInr: number;
  totalWithCommissionInr?: number;
  conversionPercent?: number;
  conversionAmountInr?: number;
  totalWithConversionInr?: number;
};

export type VendorRateCard = {
  flights?: number;
  hotels?: number;
  food?: number;
  transport?: number;
  activities?: number;
  sightseeing?: number;
  tourGuide?: number;
  visaPermits?: number;
  desertSafari?: number;
  other?: number;
  [key: string]: number | undefined;
};

export type VendorCustomExpense = {
  id: string;
  label: string;
  amount: number;
  enabled?: boolean;
};

export type VendorRateOption = {
  id: string;
  packageName: string;
  adultRate: number;
  childRate: number;
  sameChildRate?: boolean;
};

export type Vendor = {
  id: string;
  name: string;
  company: string;
  email?: string;
  phone?: string;
  rateCard?: VendorRateCard;
  customRateCard?: VendorCustomExpense[];
  rateOptions?: VendorRateOption[];
  city: string;
  country: string;
  services: string[];
  currency: string;
  rate: number;
  adultRate?: number;
  childRate?: number;
  sameChildRate?: boolean;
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
  dob?: string;
  nationality?: string;
  city?: string;
  address?: string;
  emergencyContact?: string;
  trips: number;
  spent: number;
  nextTrip: string;
  leadId?: string;
  requiredDocs?: string[];
  members?: TravellerMember[];
};

export type LeadStatus =
  | "New"
  | "Contacted"
  | "Qualified"
  | "Proposal sent"
  | "Won"
  | "Lost";

export type LeadSource =
  | "Website"
  | "Referral"
  | "Walk-in"
  | "Instagram"
  | "WhatsApp"
  | "Phone Call"
  | "Google Ads"
  | "Corporate";

export type LeadPriority = "Hot" | "Warm" | "Cold";

export type LeadFollowUpChannel = "Call" | "WhatsApp" | "Email" | "Meeting" | "Note" | "Quote Follow-up";

export type LeadFollowUpOutcome =
  | "Connected"
  | "No Answer"
  | "Callback Requested"
  | "Quote Shared"
  | "Interested"
  | "Price Negotiating"
  | "Confirmed / Ready to Book"
  | "Not Interested";

export type LeadFollowUp = {
  id: string;
  date: string;
  channel: LeadFollowUpChannel;
  outcome: LeadFollowUpOutcome;
  note: string;
  nextFollowUp?: string;
  nextChannel?: LeadFollowUpChannel;
  loggedBy?: string;
};

export type Lead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  city?: string;
  company?: string;
  destination: string;
  departureCity?: string;
  tripType?: string;
  travelDate?: string;
  returnDate?: string;
  nights?: number;
  budget: number;
  budgetType?: "Total Trip" | "Per Person";
  travellers: number;
  adults?: number;
  children?: number;
  infants?: number;
  hotelCategory?: string;
  mealPlan?: string;
  packageId?: string;
  groupTripId?: string;
  roomPreference?: RoomPreference;
  visaRequired?: string;
  flightRequired?: string;
  source: LeadSource;
  priority?: LeadPriority;
  assignedTo?: string;
  assignedUserId?: string;
  createdByUserId?: string;
  status: LeadStatus;
  lostReason?: string;
  notes: string;
  followUps?: LeadFollowUp[];
  createdAt: string;
  followUp: string;
  followUpTime?: string;
  followUpType?: LeadFollowUpChannel;
  quoteId?: string;
  bookingId?: string;
  customerId?: string;
  vendorSelection?: LeadVendorSelection;
};

export type QuoteStatus = "Draft" | "Sent" | "Interested" | "Accepted" | "Declined";
export type QuoteKind = "group" | "package" | "custom";

export type Quote = {
  id: string;
  leadId: string;
  customerName: string;
  email: string;
  phone: string;
  destination: string;
  travellers: number;
  travelDate: string;
  bookedDate?: string;
  returnDate?: string;
  days?: number;
  nights?: number;
  tripTitle: string;
  sellingPrice: number;
  costTotal: number;
  status: QuoteStatus;
  notes: string;
  createdAt: string;
  bookingId?: string;
  packageId?: string;
  quoteKind?: QuoteKind;
  vendorId?: string;
  adults?: number;
  children?: number;
  vendorPricing?: QuoteVendorPricing;
  serviceCharge?: number;
  charges?: Partial<PackageCharges>;
  expenseBreakdown?: ExpenseBreakdown;
  itinerary?: ItineraryDay[];
  groupTripId?: string;
  roomPreference?: RoomPreference;
  pricePerPerson?: number;
  tokenAmount?: number;
  createdByUserId?: string;
};

export type PaymentMethod = "UPI" | "Bank transfer" | "Card" | "Cash";

export type Payment = {
  id: string;
  bookingId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  note: string;
  accountId?: string;
  transactionId?: string;
  incomeId?: string;
};

export type AccountType = "Cash" | "Bank";

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  bankName?: string;
  accountNumber?: string;
  balance: number;
  createdAt: string;
};

export type TransactionDirection = "in" | "out";

export type AccountTransaction = {
  id: string;
  accountId: string;
  direction: TransactionDirection;
  amount: number;
  note: string;
  kind: "opening" | "entry";
  createdAt: string;
  paymentId?: string;
  expenseId?: string;
  incomeId?: string;
  category?: string;
};

export type IncomeStatus = "Received" | "Pending";

export type IncomeCategoryType =
  | "Booking Payment"
  | "Package Margin"
  | "Vendor Commission"
  | "Visa & Service Fee"
  | "Flight & Ticketing Fee"
  | "Forex & Insurance"
  | "Group Trip Collection"
  | "Refund & Cashback"
  | "Other Income";

export type Income = {
  id: string;
  title: string;
  category: IncomeCategoryType;
  amount: number;
  date: string;
  status: IncomeStatus;
  paymentMethod: PaymentMethod;
  accountId?: string;
  customerId?: string;
  customerName?: string;
  bookingId?: string;
  vendorId?: string;
  vendorName?: string;
  reference?: string;
  notes?: string;
  transactionId?: string;
  paymentId?: string;
  createdAt: string;
};

export type ExpenseStatus = "Paid" | "Pending" | "Reimbursable";

export type ExpenseCategoryType =
  | "Flights"
  | "Hotels"
  | "Transport"
  | "Food & Dining"
  | "Activities"
  | "Visa & Permits"
  | "Vendor Payout"
  | "Office & Operations"
  | "Marketing"
  | "Staff & Payroll"
  | "Other";

export type Expense = {
  id: string;
  title: string;
  category: ExpenseCategoryType;
  amount: number;
  date: string;
  status: ExpenseStatus;
  paymentMethod: PaymentMethod;
  accountId?: string;
  vendorId?: string;
  vendorName?: string;
  bookingId?: string;
  reference?: string;
  notes?: string;
  transactionId?: string;
  paymentId?: string;
  createdAt: string;
};

export type GroupTripStatus =
  | "Announced"
  | "Filling Fast"
  | "Confirmed"
  | "Full"
  | "Departed"
  | "Completed"
  | "Cancelled";

export type GroupMemberStatus =
  | "Joined"
  | "Advance Paid"
  | "Confirmed"
  | "Waitlist"
  | "Cancelled";

export type RoomPreference =
  | "Twin Sharing"
  | "Triple Sharing"
  | "Single Supplement"
  | "Any";

export type GroupTripMember = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  city?: string;
  gender?: "Male" | "Female" | "Other" | "";
  age?: number;
  seats: number;
  roomPreference?: RoomPreference;
  totalAmount: number;
  paidAmount: number;
  status: GroupMemberStatus;
  joinedAt: string;
  notes?: string;
  customerId?: string;
  bookingId?: string;
  leadId?: string;
};

export type GroupTrip = {
  id: string;
  title: string;
  destination: string;
  departureCity?: string;
  departureDate: string;
  returnDate?: string;
  nights: number;
  days: number;
  totalSeats: number;
  minSeats?: number;
  pricePerPerson: number;
  tokenAmount?: number;
  captainName?: string;
  captainPhone?: string;
  packageId?: string;
  status: GroupTripStatus;
  announcementText?: string;
  highlights?: string[];
  notes?: string;
  imageKey?: string;
  createdAt: string;
  members: GroupTripMember[];
};
