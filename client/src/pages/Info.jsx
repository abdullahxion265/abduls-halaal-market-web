import { Page } from '../components/ui';
import { FollowLinks } from '../components/Footer';
import { useStore } from '../store';
import { waLink } from '../lib';

// REVIEW before launch: this wording is a starting draft built from how the shop works today (WhatsApp orders only).
// It is not legal advice. Have the Returns, Terms and Privacy pages checked against Malawian law,
// including the Data Protection Act, before you rely on them.
export const INFO = {
  about: {
    title: 'About us',
    body: [
      "Abdul's Halaal Market is a Malawian market built on trust and honest trade.",
      'We sell halaal food items such as dates, spices, fresh produce and flours, plus everyday essentials, and we add other items where our customers need them.',
      'Every product page tells you where the stock is kept, what options are available, and anything you should know before you buy.',
    ],
  },
  delivery: {
    title: 'Ordering and delivery',
    body: [
      'There are no accounts and no online payment on this website. Add what you want to your cart and press Send order on WhatsApp. Your list opens as a message to us, ready to send.',
      'We reply on WhatsApp to confirm what is available, the delivery cost and how to pay. Nothing is final until we confirm it with you.',
      'Every product shows the district it is dispatched from and the couriers that can carry it (for example CTS, Speed, Smart or Post Office courier). In your cart you choose your district, and we show the couriers that can reach you for each parcel.',
      'Not every district has every courier. If no courier reaches your district for an item, or you are close to where it is dispatched, we arrange delivery or pickup with you on WhatsApp.',
      'The buyer covers the courier or transport cost, and we tell you the amount before you commit.',
    ],
  },
  returns: {
    title: 'Returns and problems',
    body: [
      'Most of what we sell is food, so we cannot take items back once they are delivered.',
      'If something arrives damaged or is not what you ordered, contact us on WhatsApp as soon as you receive it. Send clear photos. We review every case and reply to you.',
    ],
  },
  terms: {
    title: 'Terms of sale',
    body: [
      'Prices are in Malawi Kwacha (MK).',
      'Sending your cart on WhatsApp is a request to buy, not a confirmed order. Your order is confirmed when we reply and agree the details, delivery cost and payment with you.',
      'Stock is limited. If an item you asked for is no longer available, we will tell you.',
      'We may refuse or cancel an order if the details are incomplete or we cannot deliver to your location.',
    ],
  },
  privacy: {
    title: 'Privacy',
    body: [
      'This website does not ask you to create an account and does not collect your name, phone number or address. Your cart is kept in your own browser on your own device.',
      'If you press Send order on WhatsApp, the details you typed in the cart (name, delivery area, note) are placed in the WhatsApp message. They reach us only when you send that message. They are handled by WhatsApp under its own terms.',
      'We may use Meta (Facebook) tools to measure how our advertising performs. They can receive information about which pages you view.',
      'To ask what we hold about you, to correct it, or to have it removed, contact us using the details on the Contact page.',
    ],
  },
  contact: { title: 'Contact us', body: [] },
};

export default function Info({ slug }) {
  const { shop } = useStore();
  const page = INFO[slug];
  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">{page.title}</h1>
      <div className="mt-5 max-w-prose space-y-4 text-[15px] leading-relaxed">
        {page.body.map((t) => <p key={t}>{t}</p>)}
        {slug === 'contact' && (
          <>
            <p>The quickest way to reach us is WhatsApp.</p>
            <ul className="space-y-2">
              <li><a href={waLink(shop.whatsapp)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">Message us on WhatsApp</a></li>
              {shop.phone && <li>Phone: <a href={`tel:${shop.phone}`} className="font-semibold text-brand underline">{shop.phone}</a></li>}
              {shop.email && <li>Email: <a href={`mailto:${shop.email}`} className="font-semibold text-brand underline">{shop.email}</a></li>}
            </ul>
            <div>
              <p className="mb-2 font-semibold">Follow us</p>
              <FollowLinks tone="dark" />
            </div>
          </>
        )}
      </div>
    </Page>
  );
}
