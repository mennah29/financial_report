const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// Get all budgets with spent amount
router.get('/', async (req, res) => {
    try {
        const query = `
            SELECT b.id, b.category, b.monthly_limit, 
                   COALESCE(SUM(t.amount), 0) AS spent
            FROM budgets b
            LEFT JOIN transactions t ON b.category = t.category 
                                     AND t.user_id = b.user_id 
                                     AND t.type = 'expense'
                                     AND strftime('%m', t.date) = strftime('%m', 'now')
                                     AND strftime('%Y', t.date) = strftime('%Y', 'now')
            WHERE b.user_id = ?
            GROUP BY b.id, b.category, b.monthly_limit
        `;
        const [rows] = await pool.query(query, [req.session.userId]);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Add a budget
router.post('/', async (req, res) => {
    const { category, monthly_limit } = req.body;
    try {
        // Check if budget for category already exists
        const [existing] = await pool.query('SELECT id FROM budgets WHERE user_id=? AND category=?', [req.session.userId, category]);
        if (existing.length > 0) {
            await pool.query('UPDATE budgets SET monthly_limit=? WHERE id=?', [monthly_limit, existing[0].id]);
            return res.json({ message: 'Budget updated' });
        }

        const [result] = await pool.query(
            'INSERT INTO budgets (user_id, category, monthly_limit) VALUES (?, ?, ?)',
            [req.session.userId, category, monthly_limit]
        );
        res.status(201).json({ id: result.insertId, message: 'Budget added' });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete a budget
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM budgets WHERE id=? AND user_id=?', [id, req.session.userId]);
        res.json({ message: 'Budget deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
