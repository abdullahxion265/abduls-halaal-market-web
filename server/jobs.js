import pool from './db.js';
import { UNPAID_HOURS } from './delivery.js';

// Cancels mobile-money orders that were never paid and puts their items back in stock.
// Orders where the customer already sent a payment reference are left for you to verify.
export async function expireUnpaidOrders() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [due] = await conn.query(
      `SELECT id FROM orders
       WHERE status = 'pending' AND payment_method = 'mobile_money' AND payment_status = 'unpaid'
         AND created_at < (NOW() - INTERVAL ? HOUR) FOR UPDATE`,
      [UNPAID_HOURS]
    );
    for (const { id } of due) {
      const [lines] = await conn.query('SELECT variant_id, qty FROM order_items WHERE order_id = ?', [id]);
      for (const l of lines) {
        await conn.query('UPDATE product_variants SET stock = stock + ? WHERE id = ?', [l.qty, l.variant_id]);
      }
      await conn.query("UPDATE orders SET status = 'cancelled', cancel_note = ? WHERE id = ?", [
        `Auto-cancelled: unpaid after ${UNPAID_HOURS} hours`,
        id,
      ]);
    }
    await conn.commit();
    if (due.length) console.log(`Auto-cancelled ${due.length} unpaid order(s)`);
  } catch (e) {
    await conn.rollback();
    console.error('expireUnpaidOrders:', e.message);
  } finally {
    conn.release();
  }
}

export function startJobs() {
  expireUnpaidOrders();
  setInterval(expireUnpaidOrders, 15 * 60 * 1000).unref();
}
