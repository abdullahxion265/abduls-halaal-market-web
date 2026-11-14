CREATE DATABASE IF NOT EXISTS halaal_market CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE halaal_market;

DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  image_url VARCHAR(500)
);

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  subtitle VARCHAR(150),
  price DECIMAL(10,2) NOT NULL,
  image_url VARCHAR(500),
  is_deal TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

SET @u = 'https://images.unsplash.com/photo-';
SET @q = '?auto=format&fit=crop&w=700&q=70';

INSERT INTO categories (id, name, slug, image_url) VALUES
(1, 'Groceries',     'groceries',   CONCAT(@u, '1488459716781-31db52582fe9', @q)),
(2, 'Electronics',   'electronics', CONCAT(@u, '1498049794561-7780e7231661', @q)),
(3, 'Home & Living', 'home-living', CONCAT(@u, '1618220179428-22790b461013', @q));

INSERT INTO products (category_id, name, subtitle, price, image_url, is_deal) VALUES
(1, 'Organic Garden Greens',     'Fresh leafy bundle',        4.50,   CONCAT(@u, '1540420773420-3366772f4999', @q), 1),
(1, 'Artisan Sourdough Loaf',    'Baked this morning',        5.20,   CONCAT(@u, '1509440159596-0249088772ff', @q), 0),
(1, 'Raw Wildflower Honey',      '500g glass jar',            9.80,   CONCAT(@u, '1587049352846-4a222e784d38', @q), 1),
(1, 'Market Fruit Basket',       'Seasonal assortment',       14.00,  CONCAT(@u, '1488459716781-31db52582fe9', @q), 0),
(1, 'Single Origin Coffee',      'Whole bean, 250g',          11.50,  CONCAT(@u, '1495474472287-4d71bcdd2085', @q), 0),
(2, 'Studio Wireless Headphones','Over-ear, noise cancelling',129.00, CONCAT(@u, '1583394838336-acd977736f90', @q), 0),
(2, 'Slim Laptop 14"',           '16GB RAM, 512GB SSD',       899.00, CONCAT(@u, '1496181133206-80ce9b88a853', @q), 1),
(2, 'Smartphone 128GB',          'Dual SIM, 6.1" display',    459.00, CONCAT(@u, '1511707171634-5f897ff02aa9', @q), 0),
(2, 'Fitness Smartwatch',        'Heart rate and GPS',        89.00,  CONCAT(@u, '1546868871-7041f2a55e12', @q), 1),
(2, 'Instant Film Camera',       'Retro compact body',        74.00,  CONCAT(@u, '1526170375885-4d8ecf77b99f', @q), 0),
(3, 'Linen Lounge Chair',        'Solid oak frame',           249.00, CONCAT(@u, '1586023492125-27b2c045efd7', @q), 0),
(3, 'Ceramic Table Vase',        'Matte sand glaze',          28.00,  CONCAT(@u, '1618220179428-22790b461013', @q), 0),
(3, 'Three-Seat Sofa',           'Woven fabric, removable covers', 640.00, CONCAT(@u, '1555041469-a586c61ea9bc', @q), 1),
(3, 'Scented Soy Candle',        'Cedar and amber',           16.00,  CONCAT(@u, '1513519245088-0e12902e5a38', @q), 0),
(3, 'Stoneware Dinner Set',      '12 pieces, dishwasher safe',58.00,  CONCAT(@u, '1578749556568-bc2c40e68b61', @q), 0),
(3, 'Woven Storage Basket',      'Seagrass, large',           22.00,  CONCAT(@u, '1595428774223-ef52624120d2', @q), 0);
