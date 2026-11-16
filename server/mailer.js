import nodemailer from 'nodemailer';

const mk = (n) => `MK ${Math.round(Number(n) || 0).toLocaleString('en-US')}`;
let transport;
const getTransport = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  return (transport ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  }));
};
const from = () => process.env.MAIL_FROM || process.env.SMTP_USER;
const base = () => (process.env.PUBLIC_URL || process.env.CLIENT_URL || '').replace(/\/$/, '');

// Plain-text emails only, so customer-supplied text can never inject markup.
export async function sendOrderEmails(o) {
  const t = getTransport();
  if (!t) return;
  const itemLines = o.items.map((i) => `  ${i.name} (${i.label}) x ${i.qty}  ${mk(i.price * i.qty)}`).join('\n');
  const how = o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online payment (due once the rider has picked the parcel up)';

  if (process.env.ORDER_NOTIFY_EMAIL) {
    await t.sendMail({
      from: from(),
      to: process.env.ORDER_NOTIFY_EMAIL,
      subject: `New order ${o.orderNo}: ${mk(o.total)}`,
      text: [
        `Order ${o.orderNo} is waiting for a rider.`,
        `Customer: ${o.name}, ${o.phone}${o.email ? ', ' + o.email : ''}`,
        `Area: ${o.area}`,
        `Address: ${o.address}${o.landmark ? ` (near ${o.landmark})` : ''}`,
        `Pin: https://www.openstreetmap.org/?mlat=${o.lat}&mlon=${o.lng}#map=17/${o.lat}/${o.lng}`,
        `Payment: ${how}`,
        o.notes ? `Notes: ${o.notes}` : '',
        '',
        itemLines,
        `Total: ${mk(o.total)}`,
        '',
        `Manage: ${base()}/admin/orders/${o.id}`,
      ].join('\n'),
    });
  }
  if (o.email) {
    await t.sendMail({
      from: from(),
      to: o.email,
      subject: `We received your order ${o.orderNo}`,
      text: [
        `Hello ${o.name},`,
        '',
        `We received your order ${o.orderNo}. A rider will pick it up and bring it to you in ${o.area}.`,
        o.paymentMethod === 'cod' ? 'You will pay cash when it arrives.' : 'When the rider has your parcel, open your order page and tap Pay now. Hand-over happens once the order shows as Paid.',
        '',
        itemLines,
        `Total: ${mk(o.total)}`,
        '',
        `Follow your order: ${base()}/orders/${o.id}`,
      ].join('\n'),
    });
  }
}

export async function sendWaitlistNotice({ to, name, area }) {
  const t = getTransport();
  if (!t) return false;
  await t.sendMail({
    from: from(),
    to,
    subject: `Good news: we now deliver in ${area}`,
    text: `Hello ${name},\n\nAbdul's Halaal Market now delivers in ${area}. Create your account and order here:\n${base()}/register\n`,
  });
  return true;
}
