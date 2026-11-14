const u = (id, w = 800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

// Banner images. Replace with your own photos (put files in client/public and use '/file.jpg').
export const IMG = {
  hero: [
    { src: u('1587049352846-4a222e784d38', 800), alt: 'Jar of honey' },
    { src: u('1509440159596-0249088772ff', 600), alt: 'Fresh bread' },
    { src: u('1540420773420-3366772f4999', 600), alt: 'Fresh leafy greens' },
  ],
  promo: [
    { src: u('1488459716781-31db52582fe9', 700), alt: 'Market stall with fresh produce' },
    { src: u('1540420773420-3366772f4999', 600), alt: 'Fresh leafy greens' },
    { src: u('1587049352846-4a222e784d38', 600), alt: 'Jar of honey' },
  ],
};
