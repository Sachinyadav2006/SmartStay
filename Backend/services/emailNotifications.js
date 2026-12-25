const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { buildInvoicePdf, invoiceNumber, isReceiptEligible } = require('./invoicePdf');

const TYPES = ['booking_confirmed', 'booking_cancelled', 'payment_receipt'];
function notification(type) {
  if (!TYPES.includes(type)) throw new Error('Unknown notification type');
  return { type, state: 'pending', attempts: 0, nextAttemptAt: new Date() };
}

function mailConfig(env = process.env) {
  const port = Number(env.SMTP_PORT || 587);
  if (!env.SMTP_HOST || !env.SMTP_FROM || !Number.isInteger(port) || port < 1 || port > 65535 ||
      Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASS)) return null;
  return { from: env.SMTP_FROM, transport: {
    host: env.SMTP_HOST, port, secure: env.SMTP_SECURE === 'true' || port === 465,
    ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
    connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 30000,
  } };
}

const day = (value) => value ? new Date(value).toISOString().slice(0, 10) : 'Not recorded';
function messageFor(type, booking, user, from) {
  const subjects = {
    booking_confirmed: 'SmartStay booking confirmed',
    booking_cancelled: 'SmartStay booking cancelled',
    payment_receipt: 'SmartStay payment receipt',
  };
  const detail = type === 'booking_cancelled' && booking.expiredAt
    ? 'Your unpaid booking expired and the room hold was released.'
    : type === 'booking_cancelled' ? 'Your booking has been cancelled.'
    : type === 'payment_receipt' ? 'Your payment has been recorded. Your receipt is attached.'
    : 'Your booking is confirmed.';
  return {
    from, to: user.email, subject: subjects[type],
    text: [
      'Hello ' + (user.name || 'Guest') + ',', '', detail, '',
      'Booking: ' + String(booking._id), 'Hotel: ' + booking.hotelName,
      'Check-in: ' + day(booking.checkIn), 'Check-out: ' + day(booking.checkOut),
      'Rooms: ' + booking.rooms + ' x ' + booking.room,
      ...(type === 'payment_receipt' ? ['Total: INR ' + Number(booking.total).toFixed(2)] : []),
      '', 'SmartStay',
    ].join('\n'),
  };
}

const due = (now) => ({ $or: [
  { state: 'pending', nextAttemptAt: { $lte: now } },
  { state: 'processing', leaseUntil: { $lte: now } },
] });
function isDue(event, now) {
  return event.state === 'pending' && event.nextAttemptAt <= now ||
    event.state === 'processing' && event.leaseUntil <= now;
}

async function deliverOne(transport, from) {
  const now = new Date();
  const booking = await Booking.findOne({ notifications: { $elemMatch: due(now) } })
    .select('+notifications').lean();
  if (!booking) return false;
  const event = booking.notifications.find((item) => isDue(item, now));
  if (!event) return false;
  const leaseId = new mongoose.Types.ObjectId();
  const claimed = await Booking.findOneAndUpdate({
    _id: booking._id, notifications: { $elemMatch: { _id: event._id, ...due(now) } },
  }, {
    $set: { 'notifications.$[event].state': 'processing',
      'notifications.$[event].leaseId': leaseId, 'notifications.$[event].leaseUntil': new Date(now.getTime() + 120000) },
    $inc: { 'notifications.$[event].attempts': 1 },
  }, { arrayFilters: [{ 'event._id': event._id }], returnDocument: 'after' }).select('_id').lean();
  if (!claimed) return true;
  const finish = async (state, extra = {}) => Booking.updateOne({
    _id: booking._id, notifications: { $elemMatch: { _id: event._id, leaseId } },
  }, { $set: { 'notifications.$[event].state': state, ...extra },
    $unset: { 'notifications.$[event].leaseId': '', 'notifications.$[event].leaseUntil': '' },
  }, { arrayFilters: [{ 'event._id': event._id, 'event.leaseId': leaseId }] });
  try {
    const user = await User.findById(booking.user).select('name email').lean();
    if (!user?.email || event.type === 'payment_receipt' && !isReceiptEligible(booking)) {
      await finish('failed');
      return true;
    }
    const mail = messageFor(event.type, booking, user, from);
    if (event.type === 'payment_receipt') mail.attachments = [{
      filename: invoiceNumber(booking) + '.pdf', content: await buildInvoicePdf(booking, user),
      contentType: 'application/pdf',
    }];
    await transport.sendMail(mail);
    await finish('sent', { 'notifications.$[event].sentAt': new Date() });
  } catch (error) {
    const attempts = (event.attempts || 0) + 1;
    const delay = Math.min(30 * 60 * 1000, 60000 * 2 ** (attempts - 1));
    await finish(attempts >= 5 ? 'failed' : 'pending', {
      'notifications.$[event].nextAttemptAt': new Date(Date.now() + delay),
    });
  }
  return true;
}

function startEmailWorker() {
  const config = mailConfig();
  if (!config) {
    console.log('Email notifications will remain queued until SMTP is configured.');
    return () => {};
  }
  const transport = nodemailer.createTransport(config.transport);
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      for (let i = 0; i < 20 && await deliverOne(transport, config.from); i++) {}
    } catch (error) {
      console.error('Email queue processing failed.');
    } finally { busy = false; }
  };
  void tick();
  const timer = setInterval(tick, 15000);
  timer.unref();
  return () => { clearInterval(timer); transport.close(); };
}
module.exports = { TYPES, notification, mailConfig, messageFor, deliverOne, startEmailWorker };
