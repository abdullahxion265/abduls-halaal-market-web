const u = (id, w = 800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

export const IMG = {
  hero: [
    { src: u('1587049352846-4a222e784d38', 800), alt: 'Jar of wildflower honey' },
    { src: u('1583394838336-acd977736f90', 600), alt: 'Wireless headphones' },
    { src: u('1540420773420-3366772f4999', 600), alt: 'Fresh leafy greens' },
  ],
  promo: [
    { src: u('1618220179428-22790b461013', 700), alt: 'Home decor with ceramic vase' },
    { src: u('1498049794561-7780e7231661', 600), alt: 'Laptop and headphones on a desk' },
    { src: u('1488459716781-31db52582fe9', 600), alt: 'Market stall with fresh produce' },
  ],
};
