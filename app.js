// --- ESTADO DE LA APLICACIÓN ---
let quotes = JSON.parse(localStorage.getItem('quotes')) || [];
let clients = JSON.parse(localStorage.getItem('clients')) || [];
let currentClient = null;

// --- INICIALIZACIÓN ---
document.addEventListener('DOMContentLoaded', () => {
    updateDate();
    renderQuotes();
    renderPayments();
    updateStats();
    populateClientDropdowns();
});

function updateDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('date-display').innerText = new Date().toLocaleDateString('es-ES', options);
}

// --- GESTIÓN DE PESTAÑAS ---
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(tabId).classList.add('active');
    event.currentTarget.classList.add('active');

    if (tabId === 'ingresos') updateStats();
    if (tabId === 'pagos') renderPayments();
}

// --- LÓGICA DE CLIENTES ---
function populateClientDropdowns() {
    const dropdowns = ['select-person-dropdown', 'select-delete-person'];
    dropdowns.forEach(id => {
        const select = document.getElementById(id);
        if (!select) return;
        select.innerHTML = '<option value="">-- Seleccionar --</option><option value="NEW">+ Añadir Nueva Persona</option>';
        clients.forEach(client => {
            select.innerHTML += `<option value="${client}">${client}</option>`;
        });
    });
}

function checkNewPerson(val) {
    const field = document.getElementById('new-person-field');
    field.style.display = (val === 'NEW') ? 'block' : 'none';
}

function openClientModal() {
    populateClientDropdowns();
    document.getElementById('modal-client').classList.add('active');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

function proceedToQuote() {
    const dropdown = document.getElementById('select-person-dropdown');
    let person = dropdown.value;

    if (person === 'NEW') {
        const newName = document.getElementById('input-new-person').value.trim();
        if (!newName) return alert("Por favor escribe un nombre.");
        if (clients.includes(newName)) return alert("Esta persona ya existe.");
        clients.push(newName);
        localStorage.setItem('clients', JSON.stringify(clients));
        person = newName;
    } else if (!person) {
        return alert("Selecciona una persona.");
    }

    currentClient = person;
    closeModal('modal-client');
    document.getElementById('quote-modal-title').innerText = `Nueva Cotización para ${person}`;
    resetQuoteForm();
    document.getElementById('modal-quote').classList.add('active');
}

// --- CÁLCULOS ---
function calculate() {
    const costo1kg = parseFloat(document.getElementById('in-costo-1kg').value) || 0;
    const consumoG = parseFloat(document.getElementById('in-consumo-g').value) || 0;
    const costoKwh = parseFloat(document.getElementById('in-costo-kwh').value) || 0;
    const whPrinter = parseFloat(document.getElementById('in-wh-printer').value) || 0;
    const tiempoMin = parseFloat(document.getElementById('in-tiempo-min').value) || 0;
    const costoMinMachine = parseFloat(document.getElementById('in-cost-min-machine').value) || 0;
    const sobrecosto = parseFloat(document.getElementById('in-sobrecosto').value) || 0;
    const gananciaPct = parseFloat(document.getElementById('in-ganancia').value) || 0;

    // Fórmulas
    const costoGramo = costo1kg / 1000;
    const costoMatImp = costoGramo * consumoG;
    // Formula imagen Python: ((((1*costo_kwh)/1000)*wh_printer)/60)*tiempo_min
    const costoEnergiaImp = ((((1 * costoKwh) / 1000) * whPrinter) / 60) * tiempoMin;
    const costoUsoMaq = tiempoMin * costoMinMachine;

    const subtotal = costoMatImp + costoEnergiaImp + costoUsoMaq + sobrecosto;
    const totalVenta = subtotal * (1 + (gananciaPct / 100));

    // Mostrar
    document.getElementById('out-costo-gramo').value = costoGramo.toFixed(2);
    document.getElementById('out-costo-mat').value = costoMatImp.toFixed(2);
    document.getElementById('out-costo-energy').value = costoEnergiaImp.toFixed(2);
    document.getElementById('out-cost-machine-use').value = costoUsoMaq.toFixed(2);
    document.getElementById('out-total-venta').value = totalVenta.toFixed(2);
}

function resetQuoteForm() {
    document.getElementById('in-material').value = "";
    document.getElementById('in-consumo-g').value = 0;
    document.getElementById('in-tiempo-min').value = 0;
    document.getElementById('in-ganancia').value = 0;
    document.getElementById('in-sobrecosto').value = 0;
    calculate();
}

function saveQuote() {
    const material = document.getElementById('in-material').value.trim();
    if (!material) return alert("Escribe el nombre del material/trabajo.");

    const quote = {
        id: Date.now(),
        persona: currentClient,
        material: material,
        costo1kg: document.getElementById('in-costo-1kg').value,
        consumoG: document.getElementById('in-consumo-g').value,
        whPrinter: document.getElementById('in-wh-printer').value,
        tiempoMin: document.getElementById('in-tiempo-min').value,
        costoVenta: parseFloat(document.getElementById('out-total-venta').value),
        abonado: 0
    };

    quotes.push(quote);
    localStorage.setItem('quotes', JSON.stringify(quotes));
    
    closeModal('modal-quote');
    renderQuotes();
    updateStats();
    alert("Cotización guardada con éxito.");
}

// --- RENDERIZADO DE TABLAS ---
function renderQuotes() {
    const body = document.getElementById('quotes-body');
    body.innerHTML = '';
    quotes.forEach((q, index) => {
        const row = `
            <tr onclick="selectRow(this, ${q.id})" style="cursor: pointer;">
                <td><strong>${q.persona}</strong></td>
                <td>${q.material}</td>
                <td>$ ${q.costo1kg}</td>
                <td>${q.consumoG}g</td>
                <td>${q.whPrinter}Wh</td>
                <td>${q.tiempoMin} min</td>
                <td>$ ${q.costoVenta.toFixed(2)}</td>
                <td style="font-weight: 800; color: var(--primary);"> $ ${q.costoVenta.toFixed(2)}</td>
            </tr>
        `;
        body.innerHTML += row;
    });
}

let selectedQuoteId = null;
function selectRow(el, id) {
    document.querySelectorAll('tr').forEach(r => r.style.backgroundColor = '');
    el.style.backgroundColor = '#eef2ff';
    selectedQuoteId = id;
}

function deleteSelectedQuote() {
    if (!selectedQuoteId) return alert("Selecciona una cotización en la tabla.");
    if (!confirm("¿Seguro que quieres eliminar esta cotización?")) return;
    
    quotes = quotes.filter(q => q.id !== selectedQuoteId);
    localStorage.setItem('quotes', JSON.stringify(quotes));
    renderQuotes();
    updateStats();
    selectedQuoteId = null;
}

// --- PAGOS ---
function renderPayments() {
    const body = document.getElementById('payments-body');
    body.innerHTML = '';
    quotes.forEach(q => {
        const faltante = q.costoVenta - q.abonado;
        let statusClass = 'status-unpaid';
        let statusText = 'PENDIENTE';

        if (q.abonado >= q.costoVenta) {
            statusClass = 'status-paid';
            statusText = 'PAGADO';
        } else if (q.abonado > 0) {
            statusClass = 'status-partial';
            statusText = 'ABONADO';
        }

        const row = `
            <tr onclick="selectPaymentRow(this, ${q.id})" style="cursor: pointer;">
                <td>${q.persona}</td>
                <td>${q.material}</td>
                <td>$ ${q.costoVenta.toFixed(2)}</td>
                <td style="color: var(--success); font-weight: 600;">$ ${q.abonado.toFixed(2)}</td>
                <td style="color: var(--danger); font-weight: 600;">$ ${faltante.toFixed(2)}</td>
                <td><span class="status-pill ${statusClass}">${statusText}</span></td>
            </tr>
        `;
        body.innerHTML += row;
    });
}

function selectPaymentRow(el, id) {
    document.querySelectorAll('#payments-body tr').forEach(r => r.style.backgroundColor = '');
    el.style.backgroundColor = '#eef2ff';
    selectedQuoteId = id;
}

function openPaymentModal() {
    if (!selectedQuoteId) return alert("Selecciona una línea de la tabla de pagos.");
    const q = quotes.find(q => q.id === selectedQuoteId);
    if (!q) return;

    const faltante = q.costoVenta - q.abonado;
    document.getElementById('payment-details-info').innerHTML = `
        <p><strong>Persona:</strong> ${q.persona}</p>
        <p><strong>Trabajo:</strong> ${q.material}</p>
        <p><strong>Total:</strong> $ ${q.costoVenta.toFixed(2)}</p>
        <p><strong>Deuda Actual:</strong> <span style="color: var(--danger); font-weight: 800;">$ ${faltante.toFixed(2)}</span></p>
    `;
    document.getElementById('input-payment-amount').max = faltante;
    document.getElementById('input-payment-amount').value = faltante;
    document.getElementById('modal-payment').classList.add('active');
}

function submitPayment() {
    const amount = parseFloat(document.getElementById('input-payment-amount').value) || 0;
    const q = quotes.find(q => q.id === selectedQuoteId);
    const faltante = q.costoVenta - q.abonado;

    if (amount <= 0) return alert("Ingresa un monto válido.");
    if (amount > (faltante + 0.01)) return alert("El monto no puede superar la deuda.");

    q.abonado += amount;
    localStorage.setItem('quotes', JSON.stringify(quotes));
    
    closeModal('modal-payment');
    renderPayments();
    updateStats();
    alert("¡Pago registrado!");
}

// --- BALANCE ---
function updateStats() {
    let totalRecaudado = 0;
    let totalPorCobrar = 0;
    let conteoPagadas = 0;

    quotes.forEach(q => {
        totalRecaudado += q.abonado;
        totalPorCobrar += (q.costoVenta - q.abonado);
        if (q.abonado >= q.costoVenta && q.costoVenta > 0) conteoPagadas++;
    });

    document.getElementById('stat-total-money').innerText = `$ ${totalRecaudado.toLocaleString('es-ES', {minimumFractionDigits: 2})}`;
    document.getElementById('stat-complete-sales').innerText = conteoPagadas;
    document.getElementById('stat-pending-money').innerText = `$ ${totalPorCobrar.toLocaleString('es-ES', {minimumFractionDigits: 2})}`;
}

// --- ELIMINAR PERSONA ---
function openDeletePersonModal() {
    populateClientDropdowns();
    document.getElementById('modal-delete-person').classList.add('active');
}

function confirmDeletePerson() {
    const person = document.getElementById('select-delete-person').value;
    if (!person || person === 'NEW') return alert("Selecciona una persona válida.");

    if (confirm(`¿ELIMINAR A ${person}? Se borrarán todas sus cotizaciones y pagos de forma permanente.`)) {
        clients = clients.filter(c => c !== person);
        quotes = quotes.filter(q => q.persona !== person);
        
        localStorage.setItem('clients', JSON.stringify(clients));
        localStorage.setItem('quotes', JSON.stringify(quotes));
        
        closeModal('modal-delete-person');
        renderQuotes();
        renderPayments();
        updateStats();
        populateClientDropdowns();
        alert("Persona y datos borrados.");
    }
}

function showAllQuotes() {
    renderQuotes();
}
