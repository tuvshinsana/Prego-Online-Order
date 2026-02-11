const { STATUS } = require("../lib/status");

function startAutoCancelJob(pool, intervalMs = 60000) {
  const task = async () => {
    try {
      const [rows] = await pool.query(
        `SELECT o.order_id AS orderId, o.expires_at AS expiresAt
         FROM orders o
         WHERE o.status = ?`,
        [STATUS.PENDING]
      );

      const toCancel = (rows || []).filter((row) => {
        const expiresAt = new Date(row.expiresAt);
        if (Number.isNaN(expiresAt.getTime())) return false;
        return Date.now() >= expiresAt.getTime();
      });

      if (!toCancel.length) return;

      const placeholders = toCancel.map(() => "?").join(", ");
      const orderIds = toCancel.map((row) => row.orderId);
      const [result] = await pool.query(
        `UPDATE orders SET status = ? WHERE order_id IN (${placeholders})`,
        [STATUS.CANCELED, ...orderIds]
      );
      if (result.affectedRows) {
        console.log(
          `auto-cancel: ${result.affectedRows} pending orders canceled (expired unpaid orders)`
        );
      }
    } catch (err) {
      console.error("auto-cancel job failed", err);
    }
  };

  // run once on boot, then repeat
  task();
  return setInterval(task, intervalMs);
}

module.exports = { startAutoCancelJob };
