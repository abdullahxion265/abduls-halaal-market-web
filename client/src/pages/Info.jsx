import { Page } from '../components/ui';
import { FollowLinks } from '../components/Footer';
import { useStore } from '../store';
import { waLink } from '../lib';

// REVIEW before launch: this wording is a starting draft built from how the shop works today.
// It is not legal advice. Have the Returns, Terms and Privacy pages checked against Malawian law,
// including the Data Protection Act, before you rely on them.
export const INFO = {
  about: {
    title: 'About us',
    body: [
      "Abdul's Halaal Market is a Malawian online market built on trust and honest trade.",
      'We sell halaal food items such as dates, spices, fresh produce and flours, plus everyday essentials, and we add other items where our customers need them.',
      'Every product page tells you where the stock is kept, what sizes are available, and anything you should know before you buy.',
    ],
  },
  delivery: {
    title: 'Delivery',
    body: [
      'We deliver by motorbike rider in our open delivery areas. Right now that is Machinjiri, Blantyre. The notice bar at the top of every page shows the areas that are open and the ones coming soon.',
      'To order online, create an account with your phone number and area, then place the pin on the map where the rider should bring your order. We deliver to the pin you place.',
      'You do not pay when you place an order. When a rider picks your parcel up, a Pay now button appears on your order page. You pay online by mobile money or card, and the rider hands the parcel over once your order shows as Paid.',
      'After 3 completed, paid orders you can choose cash on delivery instead, and pay the rider in cash when the parcel arrives.',
      'Delivery is free for now. If we start charging a delivery fee, you will see it in your cart and at checkout before you place an order.',
      'Once a rider picks up your order you can follow the rider on the map. Until then your order shows as waiting for a rider.',
      'When your parcel arrives, you and the rider each press Parcel delivered. The order is completed when both of you have confirmed.',
      'Outside our open areas, or for items we keep outside Blantyre: tap Book on WhatsApp on any product and we will arrange it with you.',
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
      'Prices are in Malawi Kwacha (MK).',
      'Online ordering is for registered customers whose delivery pin is inside an open delivery area. Keeping your password private is your responsibility. We may suspend an account that is used for false or repeated fake orders.',
      'Your order is accepted when you place it, and a rider takes it from the waiting list. Stock is reserved for you from that moment.',
      'New customers pay online after the rider has picked the parcel up. Customers with 3 or more completed, paid orders may pay cash on delivery. A rider will not hand over a parcel that is waiting for online payment until the payment shows as Paid.',
      'An order is completed only when both the rider and the buyer have confirmed delivery.',
      'Stock is limited. If an item you ordered is no longer available, we will contact you. If we cancel an order you have already paid for, we refund the amount you paid.',
      'We may refuse or cancel an order if the details are incomplete or we cannot deliver to your location.',
    ],
  },
  privacy: {
    title: 'Privacy',
    body: [
      'When you create an account we collect your name, phone number, optional email, address, nearest landmark and the area you live in. Your password is stored scrambled, so we cannot read it.',
      'When you place an order we also keep the delivery pin you place on the map, your order and its payment status. We use the pin only to deliver your order. The map uses your device location only when you tap Use my current location.',
      'Online payments are handled by PayChangu. We never see or store your card details or mobile money PIN. PayChangu tells us whether a payment succeeded.',
      'Riders can see the area and pin of orders that are waiting. Once a rider takes your order they also see your name, phone number, address and landmark, so they can reach you. While a rider has your order, their position is shown to you on your order page. A rider shares their position only while carrying parcels.',
      'Our maps are provided by OpenStreetMap. Like any website that shows a map, loading it lets the map servers see your device address.',
      'If you join the waitlist for a new area, we keep your name, phone number, optional email and area so we can tell you when we start delivering there.',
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
            <p>The quickest way to reach us is WhatsApp. Have your order number ready if your question is about an order, and use My Orders in your account to see where it is.</p>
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
