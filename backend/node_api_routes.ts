import express, { Request, Response } from 'express';
import { createPool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

// --- Database Connection Configuration ---
// This uses the connection settings defined in your environment
const pool = createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'zaapbu_user',
  password: process.env.DB_PASSWORD || 'secure_password',
  database: process.env.DB_NAME || 'zaapbu_db',
  waitForConnections: true,
  connectionLimit: 10,
});

const router = express.Router();

/**
 * Endpoint 1: User Lookup
 * GET /api/lookup_user?qr_token=...
 */
router.get('/lookup_user', async (req: Request, res: Response) => {
  const { qr_token } = req.query;

  if (!qr_token || typeof qr_token !== 'string') {
    return res.status(400).json({ error: 'QR Token is required' });
  }

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT u.full_name, w.current_balance, u.google_uid 
       FROM users u 
       JOIN wallets w ON u.google_uid = w.user_id 
       WHERE w.qr_token = ?`,
      [qr_token]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Invalid QR Code or User not found' });
    }

    const user = rows[0];
    res.json({
      full_name: user.full_name,
      current_balance: parseFloat(user.current_balance),
      google_uid: user.google_uid
    });
  } catch (error) {
    console.error('Lookup Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

/**
 * Endpoint 2: Wallet Top-Up
 * POST /api/topup
 * Transactional: Updates balance and inserts log.
 */
router.post('/topup', async (req: Request, res: Response) => {
  const { qr_token, amount, cashier_id } = req.body;

  if (!qr_token || !amount || isNaN(Number(amount)) || Number(amount) <= 0) {
    return res.status(400).json({ error: 'Invalid input parameters' });
  }

  const connection: PoolConnection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Get Wallet ID and Lock Row
    const [wallets] = await connection.execute<RowDataPacket[]>(
      'SELECT id, current_balance FROM wallets WHERE qr_token = ? FOR UPDATE',
      [qr_token]
    );

    if (wallets.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Wallet not found' });
    }

    const walletId = wallets[0].id;
    const newBalance = parseFloat(wallets[0].current_balance) + parseFloat(amount);

    // 2. Update Balance
    await connection.execute(
      'UPDATE wallets SET current_balance = ? WHERE id = ?',
      [newBalance, walletId]
    );

    // 3. Log Transaction
    await connection.execute(
      'INSERT INTO topup_logs (wallet_id, amount, cashier_id, created_at) VALUES (?, ?, ?, NOW())',
      [walletId, amount, cashier_id]
    );

    await connection.commit();
    res.json({ success: true, new_balance: newBalance });

  } catch (error) {
    await connection.rollback();
    console.error('Topup Error:', error);
    res.status(500).json({ error: 'Transaction failed' });
  } finally {
    connection.release();
  }
});

/**
 * Endpoint 3: Process Payment (Checkout)
 * POST /api/checkout
 * Transactional: Checks balance, deducts funds, records order.
 */
router.post('/checkout', async (req: Request, res: Response) => {
  const { qr_token, order_data, cashier_id } = req.body;
  // order_data expected structure: Array of { id: string, quantity: number, price: number }

  if (!qr_token || !Array.isArray(order_data) || order_data.length === 0) {
    return res.status(400).json({ error: 'Invalid order data' });
  }

  const connection: PoolConnection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Validate User & Balance (Lock Row)
    const [wallets] = await connection.execute<RowDataPacket[]>(
      'SELECT id, user_id, current_balance FROM wallets WHERE qr_token = ? FOR UPDATE',
      [qr_token]
    );

    if (wallets.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Wallet not found' });
    }

    const wallet = wallets[0];
    const currentBalance = parseFloat(wallet.current_balance);

    // Calculate Final Total on Server Side for security
    let finalAmount = 0;
    for (const item of order_data) {
      finalAmount += (Number(item.price) * Number(item.quantity));
    }

    // 2. Check Balance
    if (currentBalance < finalAmount) {
      await connection.rollback();
      return res.status(402).json({ 
        error: 'Insufficient funds', 
        current_balance: currentBalance,
        required: finalAmount 
      });
    }

    // 3. Deduct Balance
    const newBalance = currentBalance - finalAmount;
    await connection.execute(
      'UPDATE wallets SET current_balance = ? WHERE id = ?',
      [newBalance, wallet.id]
    );

    // 4. Create Order Header
    const [orderResult] = await connection.execute<ResultSetHeader>(
      'INSERT INTO orders (user_id, total_amount, cashier_id, created_at) VALUES (?, ?, ?, NOW())',
      [wallet.user_id, finalAmount, cashier_id]
    );
    const orderId = orderResult.insertId;

    // 5. Insert Order Items
    // Using loop for simplicity; in production, use a bulk INSERT statement
    for (const item of order_data) {
      await connection.execute(
        'INSERT INTO order_items (order_id, menu_item_id, quantity, price_at_time) VALUES (?, ?, ?, ?)',
        [orderId, item.id, item.quantity, item.price]
      );
    }

    await connection.commit();
    res.json({ success: true, new_balance: newBalance, order_id: orderId });

  } catch (error) {
    await connection.rollback();
    console.error('Checkout Error:', error);
    res.status(500).json({ error: 'Payment processing failed' });
  } finally {
    connection.release();
  }
});

export default router;