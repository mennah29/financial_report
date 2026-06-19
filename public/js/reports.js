document.addEventListener('DOMContentLoaded', () => {
    loadReports();
});

async function loadReports() {
    try {
        const res = await fetch('/api/reports');
        if (res.ok) {
            const data = await res.json();
            
            document.getElementById('repIncome').textContent = formatCurrency(data.currentMonthIncome);
            document.getElementById('repExpense').textContent = formatCurrency(data.currentMonthExpense);
            document.getElementById('repHighestCat').textContent = data.highestSpentCategory;
            document.getElementById('repHighestAmount').textContent = formatCurrency(data.highestSpentAmount);
            document.getElementById('repDailyAvg').textContent = formatCurrency(data.dailyAverage);
        }
    } catch (err) {
        console.error('Failed to load reports', err);
    }
}

async function fetchAllTransactions() {
    try {
        const res = await fetch('/api/transactions');
        if (res.ok) {
            return await res.json();
        }
    } catch (err) {
        console.error('Failed to fetch transactions for export', err);
    }
    return [];
}

async function exportPDF() {
    const transactions = await fetchAllTransactions();
    if (transactions.length === 0) {
        alert("No transactions to export.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('Smart Expense Tracker - Transactions Report', 14, 22);
    doc.setFontSize(11);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);

    const tableColumn = ["Date", "Type", "Category", "Description", "Amount (EGP)"];
    const tableRows = [];

    transactions.forEach(t => {
        const rowData = [
            new Date(t.date).toLocaleDateString(),
            t.type.toUpperCase(),
            t.category,
            t.description || '',
            parseFloat(t.amount).toFixed(2)
        ];
        tableRows.push(rowData);
    });

    doc.autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 40,
        theme: 'striped',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [74, 144, 226] }
    });

    doc.save('transactions_report.pdf');
}

async function exportExcel() {
    const transactions = await fetchAllTransactions();
    if (transactions.length === 0) {
        alert("No transactions to export.");
        return;
    }

    const ws_data = [
        ["Date", "Type", "Category", "Description", "Amount"]
    ];

    transactions.forEach(t => {
        ws_data.push([
            new Date(t.date).toLocaleDateString(),
            t.type.toUpperCase(),
            t.category,
            t.description || '',
            parseFloat(t.amount)
        ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(ws_data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    
    XLSX.writeFile(wb, "transactions_report.xlsx");
}
