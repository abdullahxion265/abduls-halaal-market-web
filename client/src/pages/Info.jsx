import { Link } from 'react-router-dom';
import { Page } from '../components/ui';
import { useStore } from '../store';
import { waLink } from '../lib';

// REVIEW before launch: this wording is a starting draft built from your delivery and payment rules.
// It is not legal advice. Have the Returns, Terms and Privacy pages checked against Malawian law.
export const INFO = {
  about: {
    title: 'About us',
    body: [
      "Abdul's Halaal Market is a Malawian online market built on trust and honest trade.",
      'We sell halaal food items such as dates, fresh fruit, flours and staples, and we add other items where our customers need them.',
      'Every product page tells you where the stock is held, what sizes are available, and anything you should know before you buy.',
    ],
  },
  delivery: {
    title: 'Delivery',
    body: [
      'Each product is dispatched from the place shown on its page, for example Blantyre or Ntcheu.',
      'Stock held in Blantyre: if you are in Blantyre we deliver to your home, and you cover the two-way transport fare. Outside Blantyre we send it by nationwide courier, and you cover the courier cost.',
      'Stock held in Ntcheu: we send it by courier to anywhere outside Ntcheu, and you cover the courier cost. If you are in Ntcheu, we call you to arrange handover.',
      'Transport and courier costs are not included in your order total. We confirm the exact cost with you by phone or WhatsApp before we dispatch your order.',
      'Some items, such as soursop, are sent unripe. The product page says so.',
      'Payment: pay by Airtel Money or TNM Mpamba after you place your order, or pay cash on delivery for home delivery in Blantyre. Courier orders are paid by mobile money.',
    ],
  },
  returns: {
    title: 'Returns and problems',
    body: [
      'Most of what we sell is food, so we cannot take items back once they are delivered.',
      'If something arrives damaged or is not what you ordered, contact us as soon as you receive it. Send your order number and clear photos. We review every case and reply to you.',
    ],
  },
  terms: {
    title: 'Terms of sale',
    body: [
      'Prices are in Malawi Kwacha (MK). Transport and courier costs are separate and paid by the buyer.',
      'Your order is confirmed once we have checked it. For mobile money orders, that means once we have verified your payment.',
      'Mobile money orders that are not paid within {hours} hours are cancelled automatically, so the stock can go to other customers.',
      'Stock is limited. If an item you ordered is no longer available, we will contact you. If we cancel an order you have already paid for, we refund the amount you paid.',
      'We may refuse or cancel an order if the details are incomplete or we cannot deliver to your location.',
    ],
  },
  privacy: {
    title: 'Privacy',
    body: [
      'When you order we collect your name, phone number, delivery address, optional email, and what you ordered. If you pay by mobile money we also keep the transaction reference you give us.',
      'We use this only to confirm, deliver and support your order, and to contact you about it. We share your name, phone number and address with the driver or courier only as far as needed to deliver.',
      'We may use Meta (Facebook) tools to measure how our advertising performs. They can receive information about which pages you view.',
      'To ask what we hold about you, or to have it removed, contact us using the details on the Contact page.',
    ],
  },
  contact: { title: 'Contact us', body: [] },
};

export default function Info({ slug }) {
  const { shop } = useStore();
  const page = INFO[slug];
  const hasContact = shop.whatsapp || shop.phone || shop.email || shop.facebook;
  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">{page.title}</h1>
      <div className="mt-5 max-w-prose space-y-4 text-[15px] leading-relaxed">
        {page.body.map((t) => <p key={t}>{t.replace('{hours}', shop.unpaidHours || 24)}</p>)}
        {slug === 'contact' && (
          <>
            <p>Questions about an order? Have your order number ready, or <Link to="/track" className="font-semibold text-brand underline">track it here</Link>.</p>
            {hasContact ? (
              <ul className="space-y-2">
                {shop.whatsapp && <li><a href={waLink(shop.whatsapp)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">WhatsApp us</a></li>}
                {shop.phone && <li>Phone: <a href={`tel:${shop.phone}`} className="font-semibold text-brand underline">{shop.phone}</a></li>}
                {shop.email && <li>Email: <a href={`mailto:${shop.email}`} className="font-semibold text-brand underline">{shop.email}</a></li>}
                {shop.facebook && <li><a href={shop.facebook} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">Our Facebook page</a></li>}
              </ul>
            ) : (
              <p className="text-muted">Contact details are being set up.</p>
            )}
          </>
        )}
      </div>
    </Page>
  );
}
