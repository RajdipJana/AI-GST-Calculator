const GST_OPTIONS = [
    { value: 5, label: "5% (Essential)" },
    { value: 12, label: "12% (Standard)" },
    { value: 18, label: "18% (Common)" },
    { value: 28, label: "28% (Luxury)" }
];

const GST_RATE_DATA = [
    { keywords: ["mobile", "smartphone", "iphone", "android"], rate: "18%", note: "Handsets come under the 18% slab." },
    { keywords: ["laptop", "computer", "desktop", "tablet"], rate: "18%", note: "Computing devices are usually 18%." },
    { keywords: ["television", "tv", "smart tv"], rate: "28%", note: "TVs above 32\" fall under 28%." },
    { keywords: ["refrigerator", "fridge"], rate: "18%", note: "Most large appliances like refrigerators are 18%." },
    { keywords: ["washing machine"], rate: "18%", note: "Washing machines are in the 18% category." },
    { keywords: ["air conditioner", "ac"], rate: "28%", note: "Air conditioners attract 28% GST." },
    { keywords: ["medicine", "tablet", "drug"], rate: "5% - 12%", note: "Medicines vary between 5% and 12% depending on formulation." },
    { keywords: ["book", "textbook"], rate: "0%", note: "Printed books are exempt from GST." },
    { keywords: ["food", "groceries", "rice", "wheat", "vegetable"], rate: "0% - 5%", note: "Essential food items are 0% or 5%." },
    { keywords: ["restaurant", "meal"], rate: "5%", note: "Standard restaurant services without ITC are 5%." },
    { keywords: ["hotel", "room"], rate: "12% - 18%", note: "Hotel rooms ₹1,000-7,500 are 12%, above ₹7,500 are 18%." },
    { keywords: ["car", "vehicle", "suv"], rate: "28% + cess", note: "Motor vehicles carry 28% plus applicable cess (1-22%)." },
    { keywords: ["bike", "motorcycle", "scooter"], rate: "28%", note: "Two-wheelers fall under 28%." },
    { keywords: ["gold", "jewellery"], rate: "3%", note: "Gold jewellery is taxed at 3% plus 5% on making charges." },
    { keywords: ["insurance"], rate: "18%", note: "Insurance services generally attract 18%." }
];

let items = [];
let lastResults = null;
const invoiceFieldIds = [
    "invoiceNumber",
    "invoiceDate",
    "supplyPlace",
    "sellerName",
    "sellerGST",
    "sellerAddress",
    "buyerName",
    "buyerGST",
    "buyerAddress",
    "invoiceNotes"
];
const LOCKED_SUPPLIER_FIELDS = ["sellerName", "sellerGST", "sellerAddress"];

function getDefaultGstRate() {
    const select = document.getElementById("gstRate");
    if (!select) return null;
    const value = select.value;
    return value === "" ? null : Number(value);
}

function addItem() {
    const defaultRate = getDefaultGstRate();
    items.push({
        desc: "Item",
        price: 0,
        qty: 1,
        rate: defaultRate
    });

    invalidateResults();
    renderTable();
}

function renderTable() {
    let body = document.getElementById("tableBody");
    body.innerHTML = "";

    items.forEach((item, i) => {
        const rateOptions = [
            `<option value="" ${item.rate == null ? "selected" : ""}>None (select rate)</option>`,
            ...GST_OPTIONS.map(option => `
                <option value="${option.value}" ${item.rate === option.value ? "selected" : ""}>
                    ${option.label}
                </option>
            `)
        ].join("");

        const taxable = item.price * item.qty;
        const effectiveRate = typeof item.rate === "number" ? item.rate : 0;
        const gst = taxable * (effectiveRate / 100);
        const total = taxable + gst;

        body.innerHTML += `
        <tr>
            <td>${i+1}</td>
            <td><input type="text" value="${item.desc}" onchange="update(${i}, 'desc', this.value)" placeholder="Item description"></td>
            <td><input type="number" value="${item.price}" onchange="update(${i}, 'price', this.value)"></td>
            <td><input type="number" value="${item.qty}" onchange="update(${i}, 'qty', this.value)"></td>
            <td>
                <div class="cell-select">
                    <select onchange="update(${i}, 'rate', this.value)">
                        ${rateOptions}
                    </select>
                </div>
            </td>
            <td>₹ ${isFinite(gst) ? gst.toFixed(2) : "0.00"}</td>
            <td>₹ ${isFinite(total) ? total.toFixed(2) : "0.00"}</td>
            <td class="actions-cell">
                <button type="button" class="remove-btn" onclick="removeItem(${i})">
                    <span class="icon">×</span>
                    <span>Remove</span>
                </button>
            </td>
        </tr>
        `;
    });
}

function calculateTotals() {
    let sub = 0, gstTotal = 0, grand = 0;
    items.forEach(item => {
        const taxable = item.price * item.qty;
        const effectiveRate = typeof item.rate === "number" ? item.rate : 0;
        const gst = taxable * (effectiveRate / 100);
        const total = taxable + gst;
        sub += taxable;
        gstTotal += gst;
        grand += total;
    });

    lastResults = { sub, gstTotal, grand };
    updateSummaryDisplay();
}

function invalidateResults() {
    lastResults = null;
    updateSummaryDisplay();
}

function update(index, field, value) {
    if (field === "desc") {
        items[index][field] = value;
    } else if (field === "rate") {
        items[index][field] = value === "" ? null : Number(value);
    } else {
        items[index][field] = Number(value);
    }
    invalidateResults();
    renderTable();
}

function autoClassifyGST(productName) {
    productName = productName.toLowerCase();
    const gstRules = {
        // 0% GST
        "fresh vegetables": 0,
        "fresh fruits": 0,
        "milk": 0,
        "egg": 0,
        "education": 0,
        // 5% GST
        "food": 5,
        "sugar": 5,
        "tea": 5,
        "coffee": 5,
        "medicine": 5,
        "insulin": 5,
        "life saving drug": 5,
        "railway ticket": 5,
        // 12% GST
        "mobiles": 12,
        "mobile phone": 12,
        "clothes": 12,
        "garments": 12,
        "packed food": 12,
        "toys": 12,
        "paint": 12,
        // 18% GST
        "software": 18,
        "electronics": 18,
        "laptop": 18,
        "computer": 18,
        "ac": 18,
        "air conditioner": 18,
        "cooler": 18,
        "furniture": 18,
        "online service": 18,
        "restaurant": 18,
        // 28% GST (Luxury + Sin goods)
        "luxury": 28,
        "car": 28,
        "bike": 28,
        "tobacco": 28,
        "cigarette": 28,
        "perfume": 28,
        "washing machine": 28,
        "fridge": 28
    };
    for (const keyword in gstRules) {
        if (productName.includes(keyword)) {
            return gstRules[keyword];
        }
    }
    return null; // not found - default to none
}

function detectErrors(data) {
    let errors = [];
    const requiredFields = ["product", "price", "quantity"];
    requiredFields.forEach(field => {
        if (!data[field] || data[field] === "") {
            errors.push(`${field} is missing`);
        }
    });
    if (data.price && typeof data.price !== "number") {
        errors.push("Price must be a number");
    }
    if (data.quantity && !Number.isInteger(data.quantity)) {
        errors.push("Quantity must be an integer");
    }
    return errors;
}

function autoClassifyAllItems() {
    if (!items.length) {
        alert("No items to classify. Please add items first.");
        return;
    }
    let classified = 0;
    let notFound = [];
    items.forEach((item, index) => {
        if (item.desc && item.rate === null) {
            const detectedRate = autoClassifyGST(item.desc);
            if (detectedRate !== null) {
                items[index].rate = detectedRate;
                classified++;
            } else {
                notFound.push(item.desc);
            }
        }
    });
    renderTable();
    let message = "";
    if (classified > 0) {
        message = `Auto-classified GST rates for ${classified} item(s).`;
    }
    if (notFound.length > 0) {
        if (message) message += "\n\n";
        message += `Not found (${notFound.length} item(s)): ${notFound.join(", ")}\n\nPlease ask the AI GST chat bot by providing the type of the item.`;
    }
    if (!message) {
        message = "No items needed classification. All items already have GST rates or no description found.";
    }
    alert(message);
}

function validateAllItems() {
    if (!items.length) {
        alert("No items to validate. Please add items first.");
        return;
    }
    let allErrors = [];
    items.forEach((item, index) => {
        const itemData = {
            product: item.desc,
            price: item.price,
            quantity: item.qty
        };
        const errors = detectErrors(itemData);
        if (errors.length > 0) {
            allErrors.push(`Item ${index + 1}: ${errors.join(", ")}`);
        }
    });
    if (allErrors.length > 0) {
        alert("Validation Errors:\n\n" + allErrors.join("\n"));
    } else {
        alert("All items are valid! ✓");
    }
}

function removeItem(index) {
    items.splice(index, 1);
    invalidateResults();
    renderTable();
}

function updateSummaryDisplay() {
    const subEl = document.getElementById("subTotal");
    const gstEl = document.getElementById("totalGST");
    const grandEl = document.getElementById("grandTotal");

    if (!lastResults) {
        subEl.innerText = "--";
        gstEl.innerText = "--";
        grandEl.innerText = "--";
    } else {
        subEl.innerText = lastResults.sub.toFixed(2);
        gstEl.innerText = lastResults.gstTotal.toFixed(2);
        grandEl.innerText = lastResults.grand.toFixed(2);
    }
}

invalidateResults();
renderTable();

/* ===== AI CHAT BOT LOGIC ===== */

function toggleChat() {
    document.getElementById("chatBox").classList.toggle("open");
}

function sendMessage() {
    let input = document.getElementById("chatInput");
    let message = input.value.trim();
    if (!message) return;
    addChatMessage("user", message);
    input.value = "";
    setTimeout(() => fakeAIReply(message), 600);
}

function addChatMessage(sender, text) {
    let box = document.getElementById("chatMessages");
    let div = document.createElement("div");
    div.className = sender === "user" ? "msg user-msg" : "msg ai-msg";
    div.innerText = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
}

function fakeAIReply(msg) {
    const lowered = msg.toLowerCase();
    const match = GST_RATE_DATA.find(entry => entry.keywords.some(keyword => lowered.includes(keyword)));

    let reply = "";

    if (match) {
        reply = `Looks like you're referring to ${match.keywords[0]}-type items. Current GST rate: ${match.rate}. ${match.note}`;
    } else if (lowered.includes("how") && lowered.includes("use")) {
        reply = "Add items → Press CALCULATE → See GST totals.";
    } else if (lowered.includes("rate")) {
        reply = "Common GST slabs are 5%, 12%, 18% and 28%. Tell me the product name for a specific rate.";
    } else if (lowered.includes("hello") || lowered.includes("hi")) {
        reply = "Hello! Tell me a product or service and I’ll share its usual GST rate.";
    } else {
        reply = "Give me a product or service name (e.g., mobile, restaurant bill, gold) and I’ll tell you the typical GST rate.";
    }

    addChatMessage("ai", reply);
}

/* ===== GST INVOICE GENERATOR ===== */

function generateInvoice() {
    const preview = document.getElementById("invoicePreview");
    const downloadBtn = document.getElementById("downloadInvoiceBtn");

    if (!items.length) {
        renderInvoicePlaceholder("Add items to generate invoice", "Your line items table is empty. Add at least one item, then try again.");
        if (downloadBtn) downloadBtn.disabled = true;
        return;
    }

    ensureTotalsReady();

    const details = getInvoiceFormData();
    const rowsHtml = items.map((item, index) => {
        const taxable = item.price * item.qty;
        const gst = taxable * (item.rate / 100);
        const total = taxable + gst;
        return `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHtml(item.desc || `Item ${index + 1}`)}</td>
                <td>${item.qty || 0}</td>
                <td>₹ ${formatCurrency(item.price)}</td>
                <td>${item.rate}%</td>
                <td>₹ ${formatCurrency(gst)}</td>
                <td>₹ ${formatCurrency(total)}</td>
            </tr>
        `;
    }).join("");

    const invoiceHtml = `
        <div class="invoice-paper">
            <div class="invoice-paper-header">
                <div class="invoice-brand">
                    <p class="eyebrow">Tax invoice</p>
                    <h3>${escapeHtml(details.sellerName || "Supplier name")}</h3>
                    <p>${escapeHtml(details.sellerAddress || "Street, City, PIN")}
GSTIN: ${escapeHtml(details.sellerGST || "NA")}</p>
                </div>
                <div class="invoice-meta">
                    <p><span>Invoice #:</span><strong>${escapeHtml(details.invoiceNumber)}</strong></p>
                    <p><span>Date:</span><strong>${formatInvoiceDate(details.invoiceDate)}</strong></p>
                    <p><span>Place of supply:</span><strong>${escapeHtml(details.supplyPlace || "NA")}</strong></p>
                </div>
            </div>
            <div class="invoice-party-grid">
                <div class="party-block">
                    <span>Bill to:</span>
                    <p><strong>Name:</strong>${escapeHtml(details.buyerName || "Client name")}</p>
                    <p><strong>Address:</strong>${escapeHtml(details.buyerAddress || "Street, City, PIN")}</p>
                    <p><strong>GSTIN:</strong>${escapeHtml(details.buyerGST || "NA")}</p>
                </div>
                <div class="party-block">
                    <span>Bill from:</span>
                    <p><strong>Name:</strong>${escapeHtml(details.sellerName || "Supplier name")}</p>
                    <p><strong>Address:</strong>${escapeHtml(details.sellerAddress || "Street, City, PIN")}</p>
                    <p><strong>GSTIN:</strong>${escapeHtml(details.sellerGST || "NA")}</p>
                </div>
            </div>
            <table class="invoice-paper-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Description</th>
                        <th>Qty</th>
                        <th>Rate</th>
                        <th>GST %</th>
                        <th>GST Amt</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
            <div class="invoice-paper-summary">
                <div><span>Taxable value:</span><strong>₹ ${formatCurrency(lastResults.sub)}</strong></div>
                <div><span>Total GST:</span><strong>₹ ${formatCurrency(lastResults.gstTotal)}</strong></div>
                <div class="invoice-grand"><span>Grand total:</span><strong>₹ ${formatCurrency(lastResults.grand)}</strong></div>
            </div>
            <p class="invoice-note">${escapeHtml(details.notes || "Thank you for your business!")}</p>
        </div>
    `;

    preview.innerHTML = invoiceHtml;
    preview.dataset.ready = "true";
    if (downloadBtn) downloadBtn.disabled = false;
}

function downloadInvoice() {
    const preview = document.getElementById("invoicePreview");
    if (!preview || preview.dataset.ready !== "true") {
        alert("Generate the invoice first.");
        return;
    }

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
            <head>
                <meta charset="UTF-8">
                <title>GST Invoice</title>
                <style>${getInvoicePrintStyles()}</style>
            </head>
            <body>
                ${preview.innerHTML}
            </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
}

function resetInvoiceForm() {
    invoiceFieldIds.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        if (LOCKED_SUPPLIER_FIELDS.includes(id)) return;
        el.value = "";
    });
    renderInvoicePlaceholder();
    const downloadBtn = document.getElementById("downloadInvoiceBtn");
    if (downloadBtn) downloadBtn.disabled = true;
}

function ensureTotalsReady() {
    if (!lastResults) {
        calculateTotals();
    }
}

function getInvoiceFormData() {
    const data = {};
    invoiceFieldIds.forEach(id => {
        const el = document.getElementById(id);
        data[id] = el ? el.value.trim() : "";
    });
    if (!data.invoiceNumber) {
        const stamp = new Date();
        data.invoiceNumber = `INV-${stamp.getFullYear()}${String(stamp.getMonth() + 1).padStart(2, "0")}${String(stamp.getDate()).padStart(2, "0")}`;
    }
    if (!data.invoiceDate) {
        data.invoiceDate = new Date().toISOString().split("T")[0];
    }
    return {
        invoiceNumber: data.invoiceNumber,
        invoiceDate: data.invoiceDate,
        supplyPlace: data.supplyPlace,
        sellerName: data.sellerName,
        sellerGST: data.sellerGST,
        sellerAddress: data.sellerAddress,
        buyerName: data.buyerName,
        buyerGST: data.buyerGST,
        buyerAddress: data.buyerAddress,
        notes: data.invoiceNotes
    };
}

function renderInvoicePlaceholder(title = "No GST invoice yet", message = 'Fill the form and click "Generate invoice" to see a preview.') {
    const preview = document.getElementById("invoicePreview");
    if (!preview) return;
    preview.dataset.ready = "false";
    preview.innerHTML = `
        <div class="invoice-placeholder">
            <p>${escapeHtml(title)}</p>
            <small>${escapeHtml(message)}</small>
        </div>
    `;
}

function escapeHtml(str) {
    if (typeof str !== "string") return "";
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function formatCurrency(value) {
    return Number.isFinite(Number(value)) ? Number(value).toFixed(2) : "0.00";
}

function formatInvoiceDate(value) {
    if (!value) return new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function getInvoicePrintStyles() {
    return `
        :root {
            color-scheme: light;
        }
        body {
            margin: 0;
            padding: 24px;
            background: #f8fafc;
            font-family: "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;
        }
        .invoice-paper {
            max-width: 780px;
            margin: 0 auto;
            box-shadow: none;
        }
        .invoice-paper-header {
            border-bottom: 2px solid rgba(15, 23, 42, 0.08);
        }
        .invoice-party-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 14px;
            margin-bottom: 18px;
        }
        .party-block {
            background: rgba(241, 245, 249, 0.8);
            border-radius: 12px;
            padding: 12px;
            font-size: 0.82rem;
        }
        .party-block span {
            font-size: 0.72rem;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #64748b;
        }
        .party-block p {
            margin: 4px 0 0;
            color: #334155;
            font-size: 0.78rem;
        }
        .party-block p strong {
            color: #0f172a;
            margin-right: 4px;
            font-size: 0.78rem;
        }
        .invoice-paper-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.85rem;
        }
        .invoice-paper-table th,
        .invoice-paper-table td {
            border: 1px solid rgba(15, 23, 42, 0.12);
            padding: 8px 10px;
        }
        .invoice-paper-summary {
            grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .invoice-grand {
            color: #15803d;
        }
        @page {
            margin: 24px;
        }
    `;
}

window.addEventListener("DOMContentLoaded", () => {
    const rateSelect = document.getElementById("gstRate");
    if (rateSelect) rateSelect.value = "";
});

