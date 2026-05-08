const API_URL = '/api/medicines';
let medicinesData = [];

// DOM Elements
const medicineList = document.getElementById('medicineList');
const searchInput = document.getElementById('searchInput');
const addBtn = document.getElementById('addBtn');
const addModal = document.getElementById('addModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelModalBtn = document.getElementById('cancelModalBtn');
const addMedicineForm = document.getElementById('addMedicineForm');
const sellModal = document.getElementById('sellModal');
const closeSellModalBtn = document.getElementById('closeSellModalBtn');
const cancelSellModalBtn = document.getElementById('cancelSellModalBtn');
const sellMedicineForm = document.getElementById('sellMedicineForm');

// Stats Elements
const totalInventoryStat = document.getElementById('totalInventoryStat');
const lowStockStat = document.getElementById('lowStockStat');
const expiringStat = document.getElementById('expiringStat');

// Init
document.addEventListener('DOMContentLoaded', fetchMedicines);

// Search Event
searchInput.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = medicinesData.filter(m => m.fullName.toLowerCase().includes(term));
    renderMedicines(filtered);
});

// Modals Setup
addBtn.addEventListener('click', () => {
    addMedicineForm.reset();
    addModal.classList.add('active');
});

closeModalBtn.addEventListener('click', () => addModal.classList.remove('active'));
cancelModalBtn.addEventListener('click', () => addModal.classList.remove('active'));

closeSellModalBtn.addEventListener('click', () => sellModal.classList.remove('active'));
cancelSellModalBtn.addEventListener('click', () => sellModal.classList.remove('active'));

// Close modals on outside click
window.addEventListener('click', (e) => {
    if (e.target === addModal) addModal.classList.remove('active');
    if (e.target === sellModal) sellModal.classList.remove('active');
});

// Add Medicine Submit
addMedicineForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const newMedicine = {
        fullName: document.getElementById('fullName').value,
        brand: document.getElementById('brand').value,
        price: parseFloat(document.getElementById('price').value),
        quantity: parseInt(document.getElementById('quantity').value, 10),
        expiryDate: document.getElementById('expiryDate').value,
        notes: document.getElementById('notes').value
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newMedicine)
        });

        if (response.ok) {
            showToast('Medicine added successfully', 'success');
            addModal.classList.remove('active');
            fetchMedicines();
        } else {
            showToast('Error adding medicine', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
});

// Sell Medicine Submit
sellMedicineForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('sellMedicineId').value;
    const quantity = parseInt(document.getElementById('sellQuantity').value, 10);

    try {
        const response = await fetch(`${API_URL}/${id}/sell`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quantity })
        });

        if (response.ok) {
            showToast('Sale recorded successfully', 'success');
            sellModal.classList.remove('active');
            fetchMedicines();
        } else {
            const msg = await response.text();
            showToast(msg || 'Error recording sale', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
});

// Fetch Data
async function fetchMedicines() {
    try {
        const response = await fetch(API_URL);
        if (response.ok) {
            medicinesData = await response.json();
            
            // Re-apply search filter if there is one
            const term = searchInput.value.toLowerCase();
            const filtered = term ? medicinesData.filter(m => m.fullName.toLowerCase().includes(term)) : medicinesData;
            
            renderMedicines(filtered);
            updateStats(medicinesData);
        }
    } catch (error) {
        console.error('Failed to fetch medicines', error);
        showToast('Failed to load data', 'error');
    }
}

function openSellModal(id) {
    const med = medicinesData.find(m => m.id === id);
    if (!med) return;

    document.getElementById('sellMedicineId').value = med.id;
    document.getElementById('sellMedicineNameDisplay').textContent = med.fullName;
    document.getElementById('sellMedicineStockDisplay').textContent = med.quantity;
    
    const qtyInput = document.getElementById('sellQuantity');
    qtyInput.value = 1;
    qtyInput.max = med.quantity;

    sellModal.classList.add('active');
}

// Render Table
function renderMedicines(data) {
    medicineList.innerHTML = '';

    if (data.length === 0) {
        medicineList.innerHTML = `<tr><td colspan="6" style="text-align:center; color: var(--text-secondary);">No medicines found.</td></tr>`;
        return;
    }

    const today = new Date();

    data.forEach(med => {
        const expiryDate = new Date(med.expiryDate);
        const diffTime = Math.abs(expiryDate - today);
        const diffDays = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        
        let rowClass = '';
        if (diffDays < 30) {
            rowClass = 'status-danger';
        } else if (med.quantity < 10) {
            rowClass = 'status-warning';
        }

        const tr = document.createElement('tr');
        if (rowClass) tr.className = rowClass;

        tr.innerHTML = `
            <td><strong>${escapeHTML(med.fullName)}</strong></td>
            <td>${escapeHTML(med.brand)}</td>
            <td>$${med.price.toFixed(2)}</td>
            <td>${med.quantity}</td>
            <td>${expiryDate.toLocaleDateString()}</td>
            <td class="action-buttons">
                <button class="btn btn-sell" onclick="openSellModal('${med.id}')" ${med.quantity === 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
                    Sell
                </button>
            </td>
        `;
        medicineList.appendChild(tr);
    });
}

function updateStats(data) {
    totalInventoryStat.textContent = data.reduce((acc, curr) => acc + curr.quantity, 0);
    
    const today = new Date();
    let lowStock = 0;
    let expiring = 0;

    data.forEach(med => {
        if (med.quantity < 10) lowStock++;
        
        const expiryDate = new Date(med.expiryDate);
        const diffDays = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        if (diffDays < 30) expiring++;
    });

    lowStockStat.textContent = lowStock;
    expiringStat.textContent = expiring;
}

// Utils
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag])
    );
}
