const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { isAuthenticated } = require('../middleware/auth');

router.use(isAuthenticated);

router.get('/', async (req, res) => {
    try {
        const userId = req.session.userId;
        
        // Basic report for current month
        const [[monthlyTotals]] = await pool.query(`
            SELECT 
                SUM(CASE WHEN type='income' THEN amount ELSE 0 END) as totalIncome,
                SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as totalExpense
            FROM transactions 
            WHERE user_id = ? 
            AND strftime('%m', date) = strftime('%m', 'now')
            AND strftime('%Y', date) = strftime('%Y', 'now')
        `, [userId]);

        // Highest spent category this month
        const [[highestCategory]] = await pool.query(`
            SELECT category, SUM(amount) as total
            FROM transactions
            WHERE user_id = ? AND type = 'expense'
            AND strftime('%m', date) = strftime('%m', 'now')
            AND strftime('%Y', date) = strftime('%Y', 'now')
            GROUP BY category
            ORDER BY total DESC
            LIMIT 1
        `, [userId]);

        const totalExpense = monthlyTotals.totalExpense || 0;
        // Daily average (assuming current day of month)
        const currentDay = new Date().getDate();
        const dailyAverage = totalExpense / currentDay;

        res.json({
            currentMonthIncome: monthlyTotals.totalIncome || 0,
            currentMonthExpense: totalExpense,
            highestSpentCategory: highestCategory ? highestCategory.category : 'None',
            highestSpentAmount: highestCategory ? highestCategory.total : 0,
            dailyAverage: dailyAverage
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
