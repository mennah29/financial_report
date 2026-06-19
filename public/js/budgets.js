let budgetModal;

document.addEventListener('DOMContentLoaded', () => {
    budgetModal = new bootstrap.Modal(document.getElementById('budgetModal'));
    loadBudgets();

    document.getElementById('budgetForm').addEventListener('submit', saveBudget);
});

async function loadBudgets() {
    try {
        const res = await fetch('/api/budgets');
        if (res.ok) {
            const budgets = await res.json();
            renderBudgets(budgets);
        }
    } catch (err) {
        console.error('Failed to load budgets', err);
    }
}

function renderBudgets(budgets) {
    const container = document.getElementById('budgetsContainer');
    container.innerHTML = '';

    if (budgets.length === 0) {
        container.innerHTML = '<div class="col-12"><div class="custom-card text-center text-muted">No budgets set. Click "Set Budget" to add one.</div></div>';
        return;
    }

    budgets.forEach(b => {
        const spent = parseFloat(b.spent);
        const limit = parseFloat(b.monthly_limit);
        const progress = limit > 0 ? (spent / limit) * 100 : 0;
        
        let progressClass = 'bg-success';
        if (progress > 100) progressClass = 'bg-danger';
        else if (progress > 80) progressClass = 'bg-warning';

        const alertText = progress > 100 ? `<div class="text-danger mt-2 small"><i class="fas fa-exclamation-triangle"></i> Budget Exceeded!</div>` : '';

        container.innerHTML += `
            <div class="col-md-6 col-lg-4">
                <div class="custom-card position-relative">
                    <button class="btn btn-sm btn-outline-danger position-absolute top-0 end-0 m-3" onclick="deleteBudget(${b.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                    <h5 class="mb-3">${b.category}</h5>
                    <div class="d-flex justify-content-between mb-1">
                        <span>Spent: <strong>${formatCurrency(spent)}</strong></span>
                        <span>Limit: <strong>${formatCurrency(limit)}</strong></span>
                    </div>
                    <div class="progress mb-2" style="height: 10px;">
                        <div class="progress-bar ${progressClass}" role="progressbar" style="width: ${Math.min(progress, 100)}%" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"></div>
                    </div>
                    <div class="text-end small text-muted">${progress.toFixed(1)}%</div>
                    ${alertText}
                </div>
            </div>
        `;
    });
}

async function saveBudget(e) {
    e.preventDefault();
    const payload = {
        category: document.getElementById('budgetCategory').value,
        monthly_limit: parseFloat(document.getElementById('budgetLimit').value)
    };

    try {
        const res = await fetch('/api/budgets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            budgetModal.hide();
            loadBudgets();
        } else {
            alert('Error saving budget');
        }
    } catch (err) {
        console.error(err);
    }
}

async function deleteBudget(id) {
    if (confirm('Are you sure you want to delete this budget?')) {
        try {
            const res = await fetch(`/api/budgets/${id}`, { method: 'DELETE' });
            if (res.ok) {
                loadBudgets();
            }
        } catch (err) {
            console.error(err);
        }
    }
}
