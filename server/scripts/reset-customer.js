import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { normPhone } from '../phone.js';

const [rawPhone, password] = process.argv.slice(2);
const phone = normPhone(rawPhone);
if (!phone || !password || password.length < 8) {
  console.error('Usage: npm run reset-customer -- 0999123456 "a new password of 8 or more characters"');
  process.exit(1);
}
const [r] = await pool.query('UPDATE customers SET password_hash = ? WHERE phone = ?', [await bcrypt.hash(password, 12), phone]);
console.log(r.affectedRows ? `Password reset for ${phone}. Send it to the customer on WhatsApp.` : `No customer found with phone ${phone}.`);
await pool.end();
