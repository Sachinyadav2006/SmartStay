const PDFDocument = require('pdfkit');

const invoiceNumber = (booking) => 'SS-' + String(booking._id).toUpperCase();
const currency = (amount) => 'INR ' + Number(amount || 0).toLocaleString('en-IN', {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const date = (value) => value ? new Date(value).toISOString().slice(0, 10) : 'Not recorded';
const isReceiptEligible = (booking) => ['Paid', 'Refunded'].includes(booking.paymentStatus);

function buildInvoicePdf(booking, customer) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 52, info: { Title: invoiceNumber(booking) } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.fillColor('#176b54').font('Helvetica-Bold').fontSize(25).text('SmartStay');
    doc.fillColor('#193b31').fontSize(19).text('Booking invoice / payment receipt');
    doc.moveDown(0.5).font('Helvetica').fontSize(10).fillColor('#52675f');
    doc.text('Receipt: ' + invoiceNumber(booking));
    doc.text('Payment date: ' + date(booking.paidAt));
    doc.moveDown();
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#193b31').text('Guest');
    doc.font('Helvetica').fontSize(11).text(customer?.name || 'Guest');
    if (customer?.email) doc.text(customer.email);
    doc.moveDown().font('Helvetica-Bold').fontSize(13).text('Stay details');
    doc.font('Helvetica').fontSize(11);
    for (const line of [
      'Hotel: ' + (booking.hotelName || 'Hotel'),
      'City: ' + (booking.city || '—'),
      'Check-in: ' + date(booking.checkIn),
      'Check-out: ' + date(booking.checkOut),
      'Room: ' + booking.room + ' x ' + booking.rooms,
      'Guests: ' + booking.guests + '    Nights: ' + booking.nights,
    ]) doc.text(line);
    doc.moveDown().font('Helvetica-Bold').fontSize(13).text('Payment summary');
    doc.font('Helvetica').fontSize(11);
    if (typeof booking.subtotal === 'number') doc.text('Room subtotal: ' + currency(booking.subtotal));
    if (typeof booking.taxAmount === 'number') doc.text('Tax: ' + currency(booking.taxAmount));
    if (booking.discount) doc.text('Discount: -' + currency(booking.discount));
    doc.font('Helvetica-Bold').fontSize(14).text('Total: ' + currency(booking.total));
    doc.font('Helvetica').fontSize(10);
    doc.text('Payment status: ' + booking.paymentStatus);
    if (booking.paymentMethod) doc.text('Method: ' + booking.paymentMethod);
    if (booking.paymentId) doc.text('Payment reference: ' + booking.paymentId);
    doc.moveDown().fillColor('#52675f').text('This receipt records the payment for this reservation.');
    doc.end();
  });
}
module.exports = { invoiceNumber, isReceiptEligible, buildInvoicePdf };
