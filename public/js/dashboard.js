document.addEventListener('DOMContentLoaded', async () => {
    let pieChart, barChart;

    async function loadDashboardData() {
        try {
            const res = await fetch('/api/dashboard/stats');
            if (!res.ok) return;
            const data = await res.json();
            
            // Update Stats
            document.getElementById('currentBalance').textContent = formatCurrency(data.currentBalance);
            document.getElementById('totalIncome').textContent = formatCurrency(data.totalIncome);
            document.getElementById('totalExpense').textContent = formatCurrency(data.totalExpense);
            document.getElementById('totalTransactions').textContent = data.totalTransactions;
            
            // Update Recent Transactions Table
            const tbody = document.getElementById('recentTransactionsTable');
            tbody.innerHTML = '';
            if (data.recentTransactions.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center">No recent transactions.</td></tr>';
            } else {
                data.recentTransactions.forEach(t => {
                    const typeBadge = t.type === 'income' ? '<span class="badge bg-success">Income</span>' : '<span class="badge bg-danger">Expense</span>';
                    const amountClass = t.type === 'income' ? 'text-success' : 'text-danger';
                    const dateStr = new Date(t.date).toLocaleDateString();
                    
                    tbody.innerHTML += `
                        <tr>
                            <td>${dateStr}</td>
                            <td>${t.description || '-'}</td>
                            <td>${t.category}</td>
                            <td>${typeBadge}</td>
                            <td class="${amountClass} font-weight-bold">${formatCurrency(t.amount)}</td>
                        </tr>
                    `;
                });
            }

            renderCharts(data);

        } catch (err) {
            console.error("Error loading dashboard data:", err);
        }
    }

    function renderCharts(data) {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        const textColor = isDark ? '#e0e0e0' : '#333';
        const gridColor = isDark ? '#444' : '#e0e0e0';

        Chart.defaults.color = textColor;

        // Pie Chart
        const pieCtx = document.getElementById('expensePieChart').getContext('2d');
        if (pieChart) pieChart.destroy();
        
        const pieLabels = data.expensesByCategory.map(item => item.category);
        const pieData = data.expensesByCategory.map(item => item.total);
        
        pieChart = new Chart(pieCtx, {
            type: 'doughnut',
            data: {
                labels: pieLabels.length ? pieLabels : ['No Expenses'],
                datasets: [{
                    data: pieData.length ? pieData : [1],
                    backgroundColor: ['#e74c3c', '#f1c40f', '#3498db', '#9b59b6', '#e67e22', '#2ecc71', '#1abc9c', '#95a5a6'],
                    borderWidth: 1,
                    borderColor: isDark ? '#2c2c34' : '#fff'
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });

        // Bar Chart
        const barCtx = document.getElementById('incomeExpenseBarChart').getContext('2d');
        if (barChart) barChart.destroy();
        
        const barLabels = data.monthlyData.map(item => item.month);
        const barIncome = data.monthlyData.map(item => item.income);
        const barExpense = data.monthlyData.map(item => item.expense);

        barChart = new Chart(barCtx, {
            type: 'bar',
            data: {
                labels: barLabels,
                datasets: [
                    {
                        label: 'Income',
                        data: barIncome,
                        backgroundColor: '#2ecc71',
                        borderRadius: 4
                    },
                    {
                        label: 'Expense',
                        data: barExpense,
                        backgroundColor: '#e74c3c',
                        borderRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { grid: { color: gridColor } },
                    y: { grid: { color: gridColor }, beginAtZero: true }
                }
            }
        });
    }

    window.addEventListener('themeChanged', loadDashboardData);
    loadDashboardData();
});
