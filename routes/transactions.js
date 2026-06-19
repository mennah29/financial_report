const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// Get all transactions
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC', [req.session.userId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Add a transaction
router.post('/', async (req, res) => {
    const { type, category, amount, description, date } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO transactions (user_id, type, category, amount, description, date) VALUES (?, ?, ?, ?, ?, ?)',
            [req.session.userId, type, category, amount, description, date]
        );
        res.status(201).json({ id: result.insertId, message: 'Transaction added' });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Update a transaction
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { type, category, amount, description, date } = req.body;
    try {
        await pool.query(
            'UPDATE transactions SET type=?, category=?, amount=?, description=?, date=? WHERE id=? AND user_id=?',
            [type, category, amount, description, date, id, req.session.userId]
        );
        res.json({ message: 'Transaction updated' });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete a transaction
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM transactions WHERE id=? AND user_id=?', [id, req.session.userId]);
        res.json({ message: 'Transaction deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
