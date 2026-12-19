-- OPTIONAL. Only for a database that ran the old accounts / riders / payments version.
-- The simplified shop does not read these tables, so leaving them is harmless.
-- Running this permanently deletes old orders, customers, riders, delivery areas and the waitlist.
-- Export or back them up first if you want to keep a record. Products, photos and categories are not touched.
USE halaal_market;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS waitlist;
DROP TABLE IF EXISTS customer_wishlist;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS riders;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS zones;
SET FOREIGN_KEY_CHECKS = 1;
