-- The first version placed Machinjiri about 10 km too far south-east of where it really is.
-- This moves it ONLY if it still has the old guessed values, so it never overwrites a centre you set yourself.
USE halaal_market;
UPDATE zones SET center_lat = -15.716667, center_lng = 35.050000, radius_m = 6000
WHERE city = 'Blantyre' AND area = 'Machinjiri' AND center_lat = -15.810000 AND center_lng = 35.080000;
