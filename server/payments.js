import pool from './db.js';
import { verify } from './paychangu.js';

// Checks one payment attempt with PayChangu and, if it is genuinely paid for the full amount, marks the order paid.
// Safe to call many times (webhook, return page, retries).
export async function settlePayment(txRef) {
  const [[pay]] = await pool.query('SELECT * FROM payments WHERE tx_ref = ?', [txRef]);
  if (!pay) return null;
  if (pay.status === 'success') return pay;

  const v = await verify(txRef);
  if (v.failed) {
    await pool.query("UPDATE payments SET status = 'failed' WHERE id = ? AND status = 'pending'", [pay.id]);
    return { ...pay, status: 'failed' };
  }
  if (!v.success) return pay;
  if (v.txRef && v.txRef !== txRef) {
    console.error(`Payment ${txRef}: PayChangu answered for a different reference (${v.txRef})`);
    return pay;
  }
  if (!(v.amount >= Number(pay.amount)) || (v.currency && v.currency !== pay.currency)) {
    console.error(`Payment ${txRef}: amount or currency mismatch`, v, pay.amount, pay.currency);
    return pay;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("UPDATE payments SET status = 'success', verified_at = NOW() WHERE id = ? AND status <> 'success'", [pay.id]);
    await conn.query(
      "UPDATE orders SET payment_status = 'paid', paid_at = NOW(), payment_provider = 'paychangu', payment_ref = ? WHERE id = ? AND payment_status <> 'paid'",
      [txRef.slice(0, 60), pay.order_id]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  return { ...pay, status: 'success' };
}

// Used when a customer comes back from the payment page: settle every attempt still pending for the order.
export async function settleOrder(orderId) {
  const [rows] = await pool.query("SELECT tx_ref FROM payments WHERE order_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 5", [orderId]);
  for (const r of rows) {
    const p = await settlePayment(r.tx_ref);
    if (p && p.status === 'success') return true;
  }
  return false;
}
