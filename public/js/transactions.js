let allTransactions = [];
let filteredTransactions = [];
let sortCol = 'date';
let sortAsc = false;
let txModal;

document.addEventListener('DOMContentLoaded', () => {
    txModal = new bootstrap.Modal(document.getElementById('transactionModal'));
    loadTransactions();

    document.getElementById('transactionForm').addEventListener('submit', saveTransaction);
});

async function loadTransactions() {
    try {
        const res = await fetch('/api/transactions');
        if (res.ok) {
            allTransactions = await res.json();
            filteredTransactions = [...allTransactions];
            renderTable();
        }
    } catch (err) {
        console.error('Failed to load transactions', err);
    }
}

function renderTable() {
    const tbody = document.getElementById('transactionsTableBody');
    tbody.innerHTML = '';

    if (filteredTransactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No transactions found.</td></tr>';
        return;
    }

    filteredTransactions.forEach(t => {
        const typeBadge = t.type === 'income' ? '<span class="badge bg-success">Income</span>' : '<span class="badge bg-danger">Expense</span>';
        const amountClass = t.type === 'income' ? 'text-success' : 'text-danger';
        const dateStr = new Date(t.date).toISOString().split('T')[0];
        
        tbody.innerHTML += `
            <tr>
                <td>${dateStr}</td>
                <td>${typeBadge}</td>
                <td>${t.category}</td>
                <td>${t.description || '-'}</td>
                <td class="${amountClass} fw-bold">${formatCurrency(t.amount)}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick='openEditModal(${JSON.stringify(t)})'><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick='deleteTransaction(${t.id})'><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
}

function applyFilters() {
    const search = document.getElementById('searchInput').value.toLowerCase();
    const category = document.getElementById('filterCategory').value;
    const date = document.getElementById('filterDate').value;

    filteredTransactions = allTransactions.filter(t => {
        const matchSearch = t.description && t.description.toLowerCase().includes(search);
        const matchCategory = category ? t.category === category : true;
        const matchDate = date ? new Date(t.date).toISOString().split('T')[0] === date : true;
        return (search === '' || matchSearch) && matchCategory && matchDate;
    });

    renderTable();
}

function sortTable(col) {
    if (sortCol === col) {
        sortAsc = !sortAsc;
    } else {
        sortCol = col;
        sortAsc = true;
    }

    filteredTransactions.sort((a, b) => {
        let valA = a[col];
        let valB = b[col];

        if (col === 'date') {
            valA = new Date(valA).getTime();
            valB = new Date(valB).getTime();
        } else if (col === 'amount') {
            valA = parseFloat(valA);
            valB = parseFloat(valB);
        }

        if (valA < valB) return sortAsc ? -1 : 1;
        if (valA > valB) return sortAsc ? 1 : -1;
        return 0;
    });

    renderTable();
}

function openAddModal() {
    document.getElementById('modalTitle').textContent = 'Add Transaction';
    document.getElementById('transactionForm').reset();
    document.getElementById('txId').value = '';
    document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
}

function openEditModal(tx) {
    document.getElementById('modalTitle').textContent = 'Edit Transaction';
    document.getElementById('txId').value = tx.id;
    document.getElementById('txType').value = tx.type;
    document.getElementById('txCategory').value = tx.category;
    document.getElementById('txAmount').value = tx.amount;
    document.getElementById('txDate').value = new Date(tx.date).toISOString().split('T')[0];
    document.getElementById('txDescription').value = tx.description;
    txModal.show();
}

async function saveTransaction(e) {
    e.preventDefault();
    const id = document.getElementById('txId').value;
    const payload = {
        type: document.getElementById('txType').value,
        category: document.getElementById('txCategory').value,
        amount: parseFloat(document.getElementById('txAmount').value),
        date: document.getElementById('txDate').value,
        description: document.getElementById('txDescription').value
    };

    try {
        const url = id ? `/api/transactions/${id}` : '/api/transactions';
        const method = id ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            txModal.hide();
            loadTransactions();
        } else {
            alert('Error saving transaction');
        }
    } catch (err) {
        console.error(err);
    }
}

async function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        try {
            const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
            if (res.ok) {
                loadTransactions();
            }
        } catch (err) {
            console.error(err);
        }
    }
}
