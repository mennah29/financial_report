const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

// Get Dashboard Stats
router.get('/stats', async (req, res) => {
    try {
        const userId = req.session.userId;
        
        // Totals
        const [[totals]] = await pool.query(`
            SELECT 
                SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as totalIncome,
                SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as totalExpense,
                COUNT(id) as totalTransactions
            FROM transactions 
            WHERE user_id = ?
        `, [userId]);

        const totalIncome = totals.totalIncome || 0;
        const totalExpense = totals.totalExpense || 0;
        const currentBalance = totalIncome - totalExpense;

        // Expenses by category for Pie Chart
        const [expensesByCategory] = await pool.query(`
            SELECT category, SUM(amount) as total
            FROM transactions
            WHERE user_id = ? AND type = 'expense'
            GROUP BY category
        `, [userId]);

        // Monthly Income/Expense for Bar Chart
        const [monthlyData] = await pool.query(`
            SELECT 
                DATE_FORMAT(date, '%Y-%m') as month,
                SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as income,
                SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as expense
            FROM transactions
            WHERE user_id = ?
            GROUP BY DATE_FORMAT(date, '%Y-%m')
            ORDER BY month ASC
            LIMIT 6
        `, [userId]);

        // Recent Transactions
        const [recentTransactions] = await pool.query(`
            SELECT * FROM transactions
            WHERE user_id = ?
            ORDER BY date DESC, id DESC
            LIMIT 5
        `, [userId]);

        res.json({
            totalIncome,
            totalExpense,
            currentBalance,
            totalTransactions: totals.totalTransactions || 0,
            expensesByCategory,
            monthlyData,
            recentTransactions
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
