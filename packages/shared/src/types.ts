export const MAX_STAY_NIGHTS = 90;

export type UserRole = "user" | "admin";

export type UserType = {
  _id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatar?: string;
};

export type HotelStatus = "pending" | "approved" | "rejected";

export type RoomType = { id: string; name: string; roomCount: number; pricePerNight: number; adultCount: number; childCount: number };
export type BlockedDates = { id: string; checkIn: Date; checkOut: Date; roomTypeId?: string; note?: string };
export type HotelType = {
  _id: string;
  userId: string;
  name: string;
  city: string;
  country: string;
  description: string;
  type: string;
  adultCount: number;
  childCount: number;
  facilities: string[];
  pricePerNight: number;
  roomCount?: number;
  roomTypes?: RoomType[];
  blockedDates?: BlockedDates[];
  isPaused?: boolean;
  inventoryVersion?: number;
  starRating: number;
  imageUrls: string[];
  videoUrls: string[];
  status: HotelStatus;
  rejectionReason?: string;
  lastUpdated: Date;
  bookings: BookingType[];
};

export type BookingStatus = "pending" | "approved" | "rejected" | "cancelled" | "expired";

export type MockPayment = {
  amount: number;
  currency: "USD";
  status: "paid" | "refunded";
};

export type StayRange = { checkIn: string; checkOut: string };

export type HotelAvailability = { roomsAvailable: number; roomTypes?: (RoomType & { roomsAvailable: number })[] };

export type BookingType = {
  _id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  adultCount: number;
  childCount: number;
  checkIn: Date;
  checkOut: Date;
  totalCount: number;
  status: BookingStatus;
  payment?: MockPayment;
  rejectionReason?: string;
  roomTypeId?: string;
  roomTypeName?: string;
  nightlyRate?: number;
  createdAt?: Date;
  expiresAt?: Date;
  expiredAt?: Date;
};

export type PublicHotel = Omit<HotelType, "bookings">;

export type HotelSearchResponse = {
  data: PublicHotel[];
  pagination: {
    total: number;
    page: number;
    pages: number;
  };
};

export type PaymentIntentResponse = {
  roomTypeId?: string;
  roomTypeName?: string;
  paymentIntentId: string;
  clientSecret: string;
  totalCost: number;
  currency: "USD";
  nights: number;
};

export type AuditLogType = {
  _id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: string;
  createdAt: Date;
};

export type AccessLogType = {
  _id: string;
  method: string;
  path: string;
  statusCode: number;
  userId?: string;
  ip?: string;
  durationMs?: number;
  createdAt: Date;
};

export type SearchParams = {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  adultCount?: string;
  childCount?: string;
  page?: string;
  facilities?: string[];
  types?: string[];
  stars?: string[];
  maxPrice?: string;
  sortOption?: string;
};

export type BookingDetails = { hotel: PublicHotel; booking: BookingType; reference: string };

export type FavoritesResponse = { hotels: PublicHotel[]; savedHotelIds: string[]; unavailableHotelIds: string[] };

export type AdminPage<T> = { data: T[]; pagination: { total: number; page: number; pages: number } };
