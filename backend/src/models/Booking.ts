import { Schema, Types, model } from 'mongoose';

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface IBooking {
  user: Types.ObjectId;
  event: Types.ObjectId;
  tickets: number;
  // Ticket price at the time of booking multiplied by the number of tickets.
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt?: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    tickets: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Tickets must be a whole number' },
    },
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: BOOKING_STATUSES, required: true, default: 'confirmed' },
    cancelledAt: { type: Date },
  },
  { timestamps: true },
);

export const Booking = model<IBooking>('Booking', bookingSchema);