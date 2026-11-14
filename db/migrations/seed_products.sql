-- Loads your product list into an EXISTING database without touching orders.
-- Safe to run more than once: products that already exist (same slug) are skipped.
-- Run in phpMyAdmin (SQL tab) with the halaal_market database selected.
-- Stock numbers below are placeholders. Set the real stock in the admin panel before you go live.
USE halaal_market;

UPDATE categories SET name = 'Dry Fruits & Nuts', slug = 'dry-fruits-nuts' WHERE slug = 'dates';
UPDATE categories SET name = 'Fresh Produce', slug = 'fresh-produce' WHERE slug = 'fresh-fruit';
INSERT IGNORE INTO categories (name, slug) VALUES
('Dry Fruits & Nuts', 'dry-fruits-nuts'),
('Fresh Produce', 'fresh-produce'),
('Flours & Staples', 'flours-staples'),
('Culinary Spices', 'culinary-spices'),
('Apparel & Personal Care', 'apparel-personal-care'),
('Home & Packaging', 'home-packaging');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Medjool Dates', 'medjool-dates', 'Sold by weight', 'Large Medjool dates, sold by weight.', 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '500g', 17500, 10 FROM products p WHERE p.slug = 'medjool-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '500g');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 35000, 10 FROM products p WHERE p.slug = 'medjool-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Sukari Dates', 'sukari-dates', 'Sold by weight', 'Sukari dates, sold by weight.', 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '500g', 17500, 10 FROM products p WHERE p.slug = 'sukari-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '500g');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 35000, 10 FROM products p WHERE p.slug = 'sukari-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Soursop', 'soursop', 'Bundle of 4 fruits', 'Soursop sold as a bundle of four fruits.', 'Ntcheu', 'Sent unripe.', NULL, 0, 1 FROM categories c WHERE c.slug = 'fresh-produce';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Bundle of 4', 32000, 10 FROM products p WHERE p.slug = 'soursop' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Bundle of 4');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Nsinjiro (Groundnut Flour)', 'nsinjiro', 'Container or bucket', 'Groundnut flour sold in a container or a bucket.', 'Ntcheu', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'flours-staples';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Container', 5000, 10 FROM products p WHERE p.slug = 'nsinjiro' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Container');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Bucket', 15000, 10 FROM products p WHERE p.slug = 'nsinjiro' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Bucket');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Doormats and Bathroom Mats', 'doormats-bathroom-mats', 'Sold per piece', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'home-packaging';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Piece', 16500, 10 FROM products p WHERE p.slug = 'doormats-bathroom-mats' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Piece');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Brown Kraft Paper Bags (Large)', 'brown-kraft-paper-bags-large', 'Large, pack of 80', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'home-packaging';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Pack of 80', 40000, 10 FROM products p WHERE p.slug = 'brown-kraft-paper-bags-large' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Pack of 80');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Al-Haramain Miswak', 'al-haramain-miswak', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'apparel-personal-care';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Each', 3700, 10 FROM products p WHERE p.slug = 'al-haramain-miswak' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Each');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Thobe / Kanzu', 'thobe-kanzu', 'Price depends on size', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'apparel-personal-care';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Size 50 and above', 85000, 10 FROM products p WHERE p.slug = 'thobe-kanzu' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Size 50 and above');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Below size 50', 60000, 10 FROM products p WHERE p.slug = 'thobe-kanzu' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Below size 50');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Men''s Loafers (Classic)', 'mens-loafers-classic', 'Classic style', 'Available in All-Black (sizes 7 and 8) and Black and White (sizes 8 and 9).', 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'apparel-personal-care';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'All-Black, size 7', 130000, 1 FROM products p WHERE p.slug = 'mens-loafers-classic' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'All-Black, size 7');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'All-Black, size 8', 130000, 1 FROM products p WHERE p.slug = 'mens-loafers-classic' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'All-Black, size 8');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Black and White, size 8', 130000, 1 FROM products p WHERE p.slug = 'mens-loafers-classic' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Black and White, size 8');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Black and White, size 9', 130000, 1 FROM products p WHERE p.slug = 'mens-loafers-classic' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Black and White, size 9');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Lychees', 'lychees', 'Price changes daily', NULL, 'Blantyre', 'Price changes daily. Set today''s price in the admin before showing this product.', NULL, 0, 0 FROM categories c WHERE c.slug = 'fresh-produce';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 4000, 10 FROM products p WHERE p.slug = 'lychees' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Cucumbers', 'cucumbers', 'Sold by the dozen', NULL, 'Lilongwe', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'fresh-produce';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Dozen', 5000, 10 FROM products p WHERE p.slug = 'cucumbers' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Dozen');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Garam Masala', 'garam-masala', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 14000, 10 FROM products p WHERE p.slug = 'garam-masala' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Chicken Spice', 'chicken-spice', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 14000, 10 FROM products p WHERE p.slug = 'chicken-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Braai Spice', 'braai-spice', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 14000, 10 FROM products p WHERE p.slug = 'braai-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'All-in-One Spice', 'all-in-one-spice', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 15000, 10 FROM products p WHERE p.slug = 'all-in-one-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Mix Masala', 'mix-masala', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 16000, 10 FROM products p WHERE p.slug = 'mix-masala' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Paprika', 'paprika', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 16000, 10 FROM products p WHERE p.slug = 'paprika' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Chilli Powder (Tsabola)', 'chilli-powder-tsabola', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 20000, 10 FROM products p WHERE p.slug = 'chilli-powder-tsabola' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Meat Spice (Met)', 'meat-spice-met', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 21000, 10 FROM products p WHERE p.slug = 'meat-spice-met' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'BBQ Spice', 'bbq-spice', 'Per kg or per pack', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 21000, 10 FROM products p WHERE p.slug = 'bbq-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Pack', 15000, 10 FROM products p WHERE p.slug = 'bbq-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Pack');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Beef Spice', 'beef-spice', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 24000, 10 FROM products p WHERE p.slug = 'beef-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Cinnamon', 'cinnamon', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 45000, 10 FROM products p WHERE p.slug = 'cinnamon' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Cloves (Ma Clove)', 'cloves-ma-clove', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 70000, 10 FROM products p WHERE p.slug = 'cloves-ma-clove' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Raisins', 'raisins', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 25000, 10 FROM products p WHERE p.slug = 'raisins' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Cashew Nuts', 'cashew-nuts', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 48500, 10 FROM products p WHERE p.slug = 'cashew-nuts' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Barni Royal Deluxe Dates', 'barni-royal-deluxe-dates', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 34000, 10 FROM products p WHERE p.slug = 'barni-royal-deluxe-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');
