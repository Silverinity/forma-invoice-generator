const $ = (id) => document.getElementById(id);

const fields = [
  'businessName',
  'businessEmail',
  'businessPhone',
  'businessAddress',
  'businessTaxId',
  'businessWebsite',
  'clientName',
  'clientEmail',
  'clientTaxId',
  'clientAddress',
  'invoiceNumber',
  'issueDate',
  'dueDate',
  'taxRate',
  'discountRate',
  'currency',
  'notes'
];

let items = [{ description: '', qty: 1, rate: 0 }];
let toastTimer;

const currencySymbols = {
  EUR: '€',
  USD: '$',
  GBP: '£'
};

const money = (amount) => {
  const symbol = currencySymbols[$('currency').value] || '€';
  const value = Number(amount || 0).toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  return symbol + ' ' + value;
};

const safe = (value, placeholder = '—') =>
  String(value ?? '').trim() || placeholder;

const dateLabel = (value) => {
  if (!value) return '—';

  const [year, month, day] = value.split('-').map(Number);

  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).toUpperCase();
};

function showToast(message) {
  const toast = $('toast');

  toast.textContent = message;
  toast.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2200);
}

function escapeHtml(value) {
  const replacements = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  return String(value).replace(/[&<>"']/g, (character) => replacements[character]);
}

function renderRows() {
  const list = $('itemsList');
  list.innerHTML = '';

  items.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'item-row';

    row.innerHTML =
      '<input aria-label="Item description" data-index="' + index +
      '" data-key="description" value="' + escapeHtml(item.description) + '">' +
      '<input class="qty" aria-label="Quantity" type="number" min="0" step="1" ' +
      'data-index="' + index + '" data-key="qty" value="' + item.qty + '">' +
      '<input class="rate" aria-label="Rate" type="number" min="0" step="0.01" ' +
      'data-index="' + index + '" data-key="rate" value="' + item.rate + '">' +
      '<strong class="item-amount">' + money(item.qty * item.rate) + '</strong>' +
      '<button class="remove-item" type="button" aria-label="Remove item" ' +
      'data-remove="' + index + '">×</button>';

    list.appendChild(row);
  });

  updatePreview();
}

function updatePreview() {
  const subtotal = items.reduce((sum, item) => {
    const quantity = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);

    return sum + quantity * rate;
  }, 0);

  const discountRate = Math.min(100, Math.max(0, Number($('discountRate').value) || 0));
  const taxRate = Math.min(100, Math.max(0, Number($('taxRate').value) || 0));
  const discount = subtotal * discountRate / 100;
  const tax = (subtotal - discount) * taxRate / 100;
  const total = subtotal - discount + tax;

  const previewFields = {
    pInvoiceNumber: 'invoiceNumber',
    pBusinessName: 'businessName',
    pBusinessAddress: 'businessAddress',
    pBusinessEmail: 'businessEmail',
    pBusinessPhone: 'businessPhone',
    pBusinessTaxId: 'businessTaxId',
    pClientName: 'clientName',
    pClientAddress: 'clientAddress',
    pClientEmail: 'clientEmail',
    pClientTaxId: 'clientTaxId',
    pReference: 'invoiceNumber',
    pNotes: 'notes'
  };

  const previewPlaceholders = {
    pInvoiceNumber: 'INV-0001',
    pBusinessName: 'Your business name',
    pBusinessAddress: 'Business address',
    pBusinessEmail: 'Email address',
    pBusinessPhone: 'Phone number',
    pBusinessTaxId: 'Tax / VAT number',
    pClientName: 'Customer name',
    pClientAddress: 'Billing address',
    pClientEmail: 'Customer email',
    pClientTaxId: 'Tax / VAT number',
    pReference: 'INV-0001',
    pNotes: 'Add a note or payment terms'
  };

  Object.entries(previewFields).forEach(([target, source]) => {
    $(target).textContent = safe($(source).value, previewPlaceholders[target]);
  });

  $('pIssueDate').textContent = dateLabel($('issueDate').value);
  $('pDueDate').textContent = dateLabel($('dueDate').value);
  $('pSubtotal').textContent = money(subtotal);
  $('pDiscount').textContent = '− ' + money(discount);
  $('pTaxRate').textContent = taxRate;
  $('pTax').textContent = money(tax);
  $('pTotal').textContent = money(total);
  $('pTotalHero').textContent = money(total);
  $('pFooterBusiness').textContent = safe($('businessName').value).toUpperCase();
  $('stampNumber').textContent = $('invoiceNumber').value || 'DRAFT';

  $('previewItems').innerHTML = items.map((item) => {
    const quantity = Number(item.qty) || 0;
    const rate = Number(item.rate) || 0;
    const description = escapeHtml(safe(item.description, 'Add a description'));

    return '<tr><td>' + description + '</td>' +
      '<td>' + quantity + '</td>' +
      '<td>' + money(rate) + '</td>' +
      '<td>' + money(quantity * rate) + '</td></tr>';
  }).join('');

  $('itemsList').querySelectorAll('.item-row').forEach((row, index) => {
    const amount = row.querySelector('.item-amount');

    if (amount) {
      amount.textContent = money(
        (Number(items[index].qty) || 0) * (Number(items[index].rate) || 0)
      );
    }
  });

  $('saveState').textContent = 'Changes saved in this browser';

  localStorage.setItem('forma-invoice-draft', JSON.stringify({
    fields: Object.fromEntries(fields.map((id) => [id, $(id).value])),
    items
  }));
}

$('itemsList').addEventListener('input', (event) => {
  const target = event.target;

  if (!target.dataset.key) return;

  const index = Number(target.dataset.index);
  const key = target.dataset.key;

  items[index][key] = key === 'description'
    ? target.value
    : Math.max(0, Number(target.value) || 0);

  updatePreview();
});

$('itemsList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove]');

  if (!button) return;

  if (items.length === 1) {
    showToast('Keep at least one line item.');
    return;
  }

  items.splice(Number(button.dataset.remove), 1);
  renderRows();
});

$('addItemBtn').addEventListener('click', () => {
  items.push({ description: '', qty: 1, rate: 0 });
  renderRows();

  const inputs = $('itemsList').querySelectorAll('input');
  inputs[inputs.length - 4]?.focus();
});

fields.forEach((id) => {
  $(id).addEventListener('input', updatePreview);
});

$('downloadBtn').addEventListener('click', () => {
  window.print();
  showToast('Choose “Save as PDF” in the print window.');
});

$('resetBtn').addEventListener('click', () => {
  if (!confirm('Clear this invoice and remove the saved draft?')) return;

  localStorage.removeItem('forma-invoice-draft');
  location.reload();
});

function restoreDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem('forma-invoice-draft') || 'null');

    if (!draft) return;

    fields.forEach((id) => {
      if (draft.fields && draft.fields[id] !== undefined) {
        $(id).value = draft.fields[id];
      }
    });

    if (Array.isArray(draft.items) && draft.items.length) {
      items = draft.items;
    }
  } catch (error) {
    console.warn('Could not restore saved draft', error);
  }
}

restoreDraft();
renderRows();
