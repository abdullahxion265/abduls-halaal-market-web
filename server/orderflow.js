import pool from './db.js';

// An order is completed only when the rider AND the buyer have both pressed "delivered".
export async function maybeComplete(orderId) {
  const [r] = await pool.query(
    `UPDATE orders SET status = 'completed', completed_at = NOW()
     WHERE id = ? AND status = 'with_rider' AND rider_confirmed_at IS NOT NULL AND buyer_confirmed_at IS NOT NULL`,
    [orderId]
  );
  return r.affectedRows > 0;
}

// Puts the items of a cancelled order back in stock (inside the caller's transaction).
export async function restock(conn, orderId) {
  const [lines] = await conn.query('SELECT variant_id, qty FROM order_items WHERE order_id = ?', [orderId]);
  for (const l of lines) {
    await conn.query('UPDATE product_variants SET stock = stock + ? WHERE id = ?', [l.qty, l.variant_id]);
  }
}
