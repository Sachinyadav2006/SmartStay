const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Room = require('../models/Room');
const { notification } = require('./emailNotifications');

const TYPES = ['Standard', 'Deluxe', 'Suite'];
const DAY = 86400000;
const HOLD_MS = 15 * 60 * 1000;

function withinHold(now = new Date()) {
  return { $or: [
    { holdExpiresAt: { $gt: now } },
    { holdExpiresAt: null, createdAt: { $gt: new Date(now.getTime() - HOLD_MS) } },
  ] };
}

async function expirePendingBookings(now = new Date()) {
  await Booking.updateMany({
    status: 'Pending Payment', paymentStatus: { $in: ['Pending', null] },
    $or: [{ holdExpiresAt: { $lte: now, $ne: null } },
      { holdExpiresAt: null, createdAt: { $lte: new Date(now.getTime() - HOLD_MS) } }],
  }, { $set: { status: 'Cancelled', expiredAt: now },
    $push: { notifications: notification('booking_cancelled') } });
  // Retry releases if a previous cleanup stopped between the two writes.
  while (true) {
    const expired = await Booking.find({ status: 'Cancelled', expiredAt: { $ne: null }, roomsReleasedAt: null })
      .select('_id').limit(500).lean();
    if (!expired.length) break;
    const ids = expired.map((b) => b._id);
    await Room.updateMany({ 'reservations.bookingId': { $in: ids } },
      { $pull: { reservations: { bookingId: { $in: ids } } } });
    await Booking.updateMany({ _id: { $in: ids }, status: 'Cancelled' }, { $set: { roomsReleasedAt: now } });
  }
}
const roomTypes = (type) => type === 'Deluxe' ? ['Deluxe', 'Premium'] : [type];
const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

class BookingError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

function bookingDates(checkIn, checkOut) {
  const start = parseDate(checkIn), end = parseDate(checkOut);
  if (!start || !end || end <= start) throw new BookingError(400, 'Select valid check-in and check-out dates.');
  return { start, end, nights: (end - start) / DAY };
}

function priceFor(rates, nights, coupon) {
  const code = String(coupon || '').trim().toUpperCase();
  const subtotal = roundMoney(rates.reduce((sum, rate) => sum + rate, 0) * nights);
  const taxAmount = Math.round(subtotal * 0.12);
  const beforeDiscount = roundMoney(subtotal + taxAmount);
  if (code && (code !== 'SMARTSTAY10' || beforeDiscount < 1000))
    throw new BookingError(400, 'SMARTSTAY10 requires a booking total of at least ₹1,000.');
  const discount = code ? Math.min(500, Math.round(beforeDiscount * 0.1)) : 0;
  return { subtotal, taxAmount, couponCode: code, discount, total: roundMoney(beforeDiscount - discount) };
}

function overlaps(reservation, start, end) {
  return new Date(reservation.checkIn) < end && new Date(reservation.checkOut) > start;
}

async function candidates(hotelId, type, start, end) {
  const [rooms, legacy] = await Promise.all([
    Room.find({ hotelId, type: { $in: roomTypes(type) }, status: 'Available' })
      .select('_id type rate +reservations').sort({ _id: 1 }).lean(),
    Booking.aggregate([
      { $match: { hotelId: String(hotelId), room: type, checkIn: { $lt: end }, checkOut: { $gt: start },
        status: { $in: ['Confirmed', 'Pending Payment', 'Completed'] }, 'allocatedRoomIds.0': { $exists: false } } },
      { $group: { _id: null, count: { $sum: '$rooms' } } },
    ]),
  ]);
  // Older bookings have a room category but no physical room IDs. Reserve capacity for them.
  const legacyCount = legacy[0]?.count || 0;
  return rooms.slice(legacyCount)
    .filter((room) => !(room.reservations || []).some((r) => overlaps(r, start, end)))
    .sort((a, b) => a.rate - b.rate || String(a._id).localeCompare(String(b._id)));
}

async function availability(hotelId, checkIn, checkOut, count = 1) {
  const { start, end, nights } = bookingDates(checkIn, checkOut);
  count = Number(count);
  if (!Number.isInteger(count) || count < 1 || count > 100) throw new BookingError(400, 'Select between 1 and 100 rooms.');
  await expirePendingBookings();
  const options = await Promise.all(TYPES.map(async (type) => {
    const rooms = await candidates(hotelId, type, start, end);
    return { type, available: rooms.length, startingRate: rooms[0]?.rate || 0,
      nightlyTotal: rooms.length >= count ? roundMoney(rooms.slice(0, count).reduce((sum, r) => sum + r.rate, 0)) : null };
  }));
  return { nights, options };
}

async function releaseRooms(bookingId) {
  await Room.updateMany({ 'reservations.bookingId': bookingId }, { $pull: { reservations: { bookingId } } });
}

async function createReservation({ hotel, userId, room, rooms, guests, checkIn, checkOut, couponCode }) {
  if (!TYPES.includes(room)) throw new BookingError(400, 'Select a supported room type.');
  const count = Number(rooms), guestCount = Number(guests);
  if (!Number.isInteger(count) || count < 1 || count > 100 || !Number.isInteger(guestCount) || guestCount < 1)
    throw new BookingError(400, 'Select valid guest and room counts.');
  const { start, end, nights } = bookingDates(checkIn, checkOut);
  await expirePendingBookings();
  const available = await candidates(hotel._id, room, start, end);
  if (available.length < count) throw new BookingError(409, 'Not enough rooms are available for those dates.');
  const bookingId = new mongoose.Types.ObjectId();
  const claimed = [];
  let inserting = false;
  try {
    for (const candidate of available) {
      if (claimed.length === count) break;
      const result = await Room.findOneAndUpdate({ _id: candidate._id, hotelId: hotel._id,
        type: { $in: roomTypes(room) }, status: 'Available',
        reservations: { $not: { $elemMatch: { checkIn: { $lt: end }, checkOut: { $gt: start } } } },
      }, { $push: { reservations: { bookingId, checkIn: start, checkOut: end } } },
      { returnDocument: 'after' }).select('_id rate').lean();
      if (result) claimed.push(result);
    }
    if (claimed.length !== count) throw new BookingError(409, 'Availability changed. Please select your rooms again.');
    const rates = claimed.map((r) => r.rate);
    const price = priceFor(rates, nights, couponCode);
    inserting = true;
    return await Booking.create({ _id: bookingId, user: userId, hotelId: String(hotel._id),
      hotelName: hotel.hotelName, city: hotel.city, image: hotel.image || '', checkIn: start, checkOut: end,
      guests: guestCount, room, rooms: count, nights, allocatedRoomIds: claimed.map((r) => r._id),
      nightlyRates: rates, ...price, holdExpiresAt: new Date(Date.now() + HOLD_MS),
      status: 'Pending Payment', paymentStatus: 'Pending' });
  } catch (error) {
    // If the insert outcome is uncertain, keep the claims until the database can be checked.
    if (inserting && await Booking.exists({ _id: bookingId })) throw error;
    await releaseRooms(bookingId);
    throw error;
  }
}

module.exports = { BookingError, TYPES, HOLD_MS, withinHold, expirePendingBookings, bookingDates, priceFor, overlaps, availability, createReservation, releaseRooms };
