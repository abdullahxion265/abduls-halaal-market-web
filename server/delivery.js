// Stock locations a product can be kept in (used by the admin form).
export const CITIES = ['Blantyre', 'Lilongwe', 'Zomba', 'Mzuzu', 'Ntcheu', 'Other'];

// Only products kept in this town can be ordered online for now: the rider starts from here.
export const HUB_CITY = process.env.HUB_CITY || 'Blantyre';

// Flat delivery fee in MK added to every order. Zero for now ("no fixed transport costs yet").
export const DELIVERY_FEE = Number(process.env.DELIVERY_FEE) || 0;

// A customer can pay cash on delivery once this many of their orders were completed and paid.
export const COD_UNLOCK_ORDERS = Number(process.env.COD_UNLOCK_ORDERS) || 3;

// Most orders a customer can have open (waiting or on the way) at once.
export const MAX_OPEN_ORDERS = 3;
