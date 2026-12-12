import mongoose from "mongoose";
import { BookingType, HotelType, MockPayment } from "@mern-booking/shared";

const paymentSchema = new mongoose.Schema<MockPayment>(
  {
    amount: { type: Number, required: true },
    currency: { type: String, enum: ["USD"], required: true },
    status: { type: String, enum: ["paid", "refunded"], required: true },
  },
  { _id: false },
);

const bookingSchema = new mongoose.Schema<BookingType>({
  userId: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true },
  adultCount: { type: Number, required: true },
  childCount: { type: Number, required: true },
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
  totalCount: { type: Number, required: true },
  status: { type: String, enum: ["pending", "approved", "rejected", "cancelled", "expired"], default: "pending", required: true },
  payment: paymentSchema,
  rejectionReason: { type: String },
  roomTypeId: String,
  roomTypeName: String,
  nightlyRate: Number,
  createdAt: Date,
  expiresAt: Date,
  expiredAt: Date,
});

const hotelSchema = new mongoose.Schema<HotelType>({
  userId: { type: String, required: true },
  name: { type: String, required: true },
  city: { type: String, required: true },
  country: { type: String, required: true },
  description: { type: String, required: true },
  type: { type: String, required: true },
  adultCount: { type: Number, required: true },
  childCount: { type: Number, required: true },
  facilities: [{ type: String, required: true }],
  pricePerNight: { type: Number, required: true },
  roomCount: { type: Number, default: 1, min: 1, max: 10000 },
  isPaused: { type: Boolean, default: false },
  inventoryVersion: { type: Number, default: 0 },
  roomTypes: { type: [{ _id: false, id: String, name: String, roomCount: Number, pricePerNight: Number, adultCount: Number, childCount: Number }], default: [] },
  blockedDates: { type: [{ _id: false, id: String, checkIn: Date, checkOut: Date, roomTypeId: String, note: String }], default: [] },
  starRating: { type: Number, required: true },
  imageUrls: [{ type: String, required: true }],
  videoUrls: { type: [String], default: [] },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", required: true },
  rejectionReason: { type: String },
  lastUpdated: { type: Date, required: true },
  bookings: [bookingSchema],
});

const Hotel = mongoose.model<HotelType>("Hotel", hotelSchema);
export default Hotel;
