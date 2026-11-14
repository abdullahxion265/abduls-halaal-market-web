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

// Plain-text emails only, so customer-supplied text can never inject markup.
export async function sendOrderEmails(o) {
  const t = getTransport();
  if (!t) return;
  const from = process.env.MAIL_FROM || process.env.SMTP_USER;
  const itemLines = o.items.map((i) => `  ${i.name} (${i.label}) x ${i.qty}  ${mk(i.price * i.qty)}`).join('\n');
  const base = process.env.CLIENT_URL || '';

  if (process.env.ORDER_NOTIFY_EMAIL) {
    await t.sendMail({
      from,
      to: process.env.ORDER_NOTIFY_EMAIL,
      subject: `New order ${o.orderNo}: ${mk(o.subtotal)}`,
      text: [
        `Order ${o.orderNo}`,
        `Customer: ${o.name}, ${o.phone}${o.email ? ', ' + o.email : ''}`,
        `Location: ${o.address}, ${o.city}`,
        `Payment: ${o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Mobile money (waiting for reference)'}`,
        o.notes ? `Notes: ${o.notes}` : '',
        '',
        itemLines,
        `Total: ${mk(o.subtotal)}`,
        '',
        o.delivery.join('\n'),
        '',
        `Manage: ${base}/admin/orders/${o.id}`,
      ].join('\n'),
    });
  }

  if (o.email) {
    await t.sendMail({
      from,
      to: o.email,
      subject: `Your order ${o.orderNo} at Abdul's Halaal Market`,
      text: [
        `Hello ${o.name},`,
        '',
        `We received your order ${o.orderNo}.`,
        '',
        itemLines,
        `Total: ${mk(o.subtotal)} (transport or courier costs are extra and paid by you)`,
        '',
        o.delivery.join('\n'),
        '',
        `Track your order any time: ${base}/track`,
        'Use your order number and the phone number you gave us.',
      ].join('\n'),
    });
  }
}
