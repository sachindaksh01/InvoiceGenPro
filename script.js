/* ═══════════════════════════════════════════════════════════
   INVOICE GEN PRO — script.js
   Advanced GST Logic: Intrastate (CGST+SGST) / Interstate (IGST)
   ═══════════════════════════════════════════════════════════ */

"use strict";

/* ── India State Master with GST State Codes ── */
const STATES = [
  { code: "01", name: "Jammu & Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "11", name: "Sikkim" },
  { code: "12", name: "Arunachal Pradesh" },
  { code: "13", name: "Nagaland" },
  { code: "14", name: "Manipur" },
  { code: "15", name: "Mizoram" },
  { code: "16", name: "Tripura" },
  { code: "17", name: "Meghalaya" },
  { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" },
  { code: "20", name: "Jharkhand" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "25", name: "Daman & Diu" },
  { code: "26", name: "Dadra & Nagar Haveli" },
  { code: "27", name: "Maharashtra" },
  { code: "28", name: "Andhra Pradesh (old)" },
  { code: "29", name: "Karnataka" },
  { code: "30", name: "Goa" },
  { code: "31", name: "Lakshadweep" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "34", name: "Puducherry" },
  { code: "35", name: "Andaman & Nicobar Islands" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
  { code: "38", name: "Ladakh" },
  { code: "96", name: "Foreign" },
  { code: "97", name: "Other Territory" },
];

/* ── Populate State Dropdowns ── */
function populateStates() {
  ["sellerState", "buyerState"].forEach(id => {
    const sel = document.getElementById(id);
    STATES.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.code;
      opt.textContent = `${s.code} – ${s.name}`;
      sel.appendChild(opt);
    });
  });
}

/* ── Derive state code from GSTIN (first 2 digits) ── */
function stateCodeFromGstin(gstin) {
  const g = (gstin || "").trim().replace(/\s/g, "");
  if (g.length >= 2) {
    const code = g.substring(0, 2);
    if (STATES.find(s => s.code === code)) return code;
  }
  return null;
}

/* ── Auto-fill seller state from GSTIN ── */
document.getElementById("sellerGstin").addEventListener("input", function () {
  const code = stateCodeFromGstin(this.value);
  if (code) {
    document.getElementById("sellerState").value = code;
    document.getElementById("sellerStateCode").value = code;
    autoDetectSupplyType();
    generateInvoice();
  }
});

document.getElementById("customerGstin").addEventListener("input", function () {
  const code = stateCodeFromGstin(this.value);
  if (code) {
    document.getElementById("buyerState").value = code;
    document.getElementById("buyerStateCode").value = code;
    autoDetectSupplyType();
    generateInvoice();
  }
});

document.getElementById("sellerState").addEventListener("change", function () {
  document.getElementById("sellerStateCode").value = this.value;
  autoDetectSupplyType();
  generateInvoice();
});

document.getElementById("buyerState").addEventListener("change", function () {
  document.getElementById("buyerStateCode").value = this.value;
  autoDetectSupplyType();
  generateInvoice();
});

/* ── Auto-detect Interstate / Intrastate ── */
function autoDetectSupplyType() {
  const sellerCode = document.getElementById("sellerState").value;
  const buyerCode  = document.getElementById("buyerState").value;
  if (sellerCode && buyerCode) {
    const type = sellerCode === buyerCode ? "intrastate" : "interstate";
    document.getElementById("supplyType").value = type;
  }
}

document.getElementById("supplyType").addEventListener("change", generateInvoice);

/* ── GST Type helper ── */
function isInterstate() {
  return document.getElementById("supplyType").value === "interstate";
}

/* ═══════════════════════════════════
   PRODUCT ROWS
═══════════════════════════════════ */
let productCount = 0;

const UOM_OPTIONS = ["Nos", "Pcs", "Kg", "g", "mg", "L", "mL", "Box", "Strip", "Tab", "Btl", "Pkt", "Set"];

function addRow(name = "", hsn = "", uom = "Nos", qty = 1, price = 0, disc = 0, gst = 5) {
  productCount++;
  const id = productCount;
  const card = document.createElement("div");
  card.className = "product-card";
  card.dataset.id = id;

  const uomOptions = UOM_OPTIONS.map(u =>
    `<option value="${u}" ${u === uom ? "selected" : ""}>${u}</option>`
  ).join("");

  card.innerHTML = `
    <div class="product-card-header">
      <div class="product-num">${id}</div>
      <span style="font-size:12px;font-weight:600;color:#94a3b8;flex:1">Item #${id}</span>
      <button type="button" class="btn-remove" onclick="removeRow(this)">✕ Remove</button>
    </div>
    <div class="field" style="margin-bottom:7px">
      <label>Item / Product Name</label>
      <input class="itemName" placeholder="e.g. Paracetamol 500mg" value="${name}" />
    </div>
    <div class="product-card-grid">
      <div class="field">
        <label>HSN / SAC Code</label>
        <input class="hsn" placeholder="HSN Code" value="${hsn}" />
      </div>
      <div class="field">
        <label>Unit (UOM)</label>
        <select class="uom">${uomOptions}</select>
      </div>
      <div class="field">
        <label>Quantity</label>
        <input class="qty" type="number" placeholder="Qty" value="${qty}" min="0" step="1" />
      </div>
      <div class="field">
        <label>Rate / Unit Price (₹)</label>
        <input class="price" type="number" placeholder="0.00" value="${price}" min="0" step="0.01" />
      </div>
      <div class="field">
        <label>Discount (%)</label>
        <input class="disc" type="number" placeholder="0" value="${disc}" min="0" max="100" step="0.01" />
      </div>
      <div class="field">
        <label>GST Rate (%)</label>
        <select class="gst">
          ${[0, 0.1, 0.25, 1, 1.5, 3, 5, 6, 7.5, 9, 12, 18, 28].map(r =>
            `<option value="${r}" ${r == gst ? "selected" : ""}>${r}%</option>`
          ).join("")}
        </select>
      </div>
    </div>
  `;

  document.getElementById("products").appendChild(card);
  card.querySelectorAll("input, select").forEach(el => {
    el.addEventListener("input", generateInvoice);
    el.addEventListener("change", generateInvoice);
  });
}

function removeRow(btn) {
  btn.closest(".product-card").remove();
  // Re-number
  document.querySelectorAll(".product-card").forEach((card, i) => {
    card.querySelector(".product-num").textContent = i + 1;
    const label = card.querySelector(".product-card-header span");
    if (label) label.textContent = `Item #${i + 1}`;
  });
  generateInvoice();
}

/* ═══════════════════════════════════
   FORMATTING HELPERS
═══════════════════════════════════ */
function fmt(num) {
  const n = Number(num || 0);
  return "₹ " + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtNum(num, dec = 2) {
  return Number(num || 0).toFixed(dec);
}

/* ── Amount in Words (Indian System) ── */
function toWords(amount) {
  amount = Math.round(Number(amount || 0));
  if (amount === 0) return "Zero Rupees Only";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight",
    "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen",
    "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty",
    "Sixty", "Seventy", "Eighty", "Ninety"];

  function convert(n) {
    let str = "";
    if (n >= 10000000) { str += convert(Math.floor(n / 10000000)) + " Crore "; n %= 10000000; }
    if (n >= 100000)   { str += convert(Math.floor(n / 100000)) + " Lakh ";   n %= 100000; }
    if (n >= 1000)     { str += convert(Math.floor(n / 1000)) + " Thousand "; n %= 1000; }
    if (n >= 100)      { str += ones[Math.floor(n / 100)] + " Hundred ";      n %= 100; }
    if (n > 0) {
      if (n < 20) str += ones[n];
      else { str += tens[Math.floor(n / 10)]; if (n % 10) str += " " + ones[n % 10]; }
    }
    return str.trim();
  }

  return convert(amount) + " Rupees Only";
}

/* ── Validate GSTIN format ── */
function validateGstin(g) {
  const re = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return re.test((g || "").trim().toUpperCase());
}

/* ═══════════════════════════════════
   CORE — GENERATE INVOICE
═══════════════════════════════════ */
function generateInvoice() {
  const interstate = isInterstate();

  /* ── Update badge ── */
  const gstBadge = document.getElementById("gstBadge");
  if (interstate) {
    gstBadge.textContent = "Interstate · IGST";
    gstBadge.style.background = "linear-gradient(135deg,#f59e0b,#d97706)";
  } else {
    gstBadge.textContent = "Intrastate · CGST + SGST";
    gstBadge.style.background = "linear-gradient(135deg,#6366f1,#818cf8)";
  }

  /* ── Toggle table headers ── */
  const thCgst = document.getElementById("thCgst");
  const thSgst = document.getElementById("thSgst");
  thCgst.textContent = interstate ? "IGST (₹)" : "CGST (₹)";
  thSgst.style.display = interstate ? "none" : "";
  document.querySelectorAll(".td-sgst-col").forEach(el => el.style.display = interstate ? "none" : "");

  /* ── Tax summary header ── */
  document.querySelectorAll(".th-cgst").forEach(el => el.textContent = interstate ? "IGST" : "CGST");
  const thSgstSummary = document.querySelectorAll(".th-sgst");
  thSgstSummary.forEach(el => el.style.display = interstate ? "none" : "");
  document.querySelectorAll(".td-sgst").forEach(el => el.style.display = interstate ? "none" : "");

  /* ── Summary labels in totals ── */
  document.getElementById("labelCgst").textContent = interstate ? "IGST" : "CGST";
  document.getElementById("sgstRow").style.display = interstate ? "none" : "";

  /* ── Seller info on invoice ── */
  document.getElementById("pSellerName").textContent    = v("sellerName");
  document.getElementById("pSellerAddress").textContent = v("sellerAddress");
  document.getElementById("pSellerPhone").textContent   = v("sellerPhone");
  document.getElementById("pSellerEmail").textContent   = v("sellerEmail");
  document.getElementById("pSellerGstin").textContent   = v("sellerGstin");
  document.getElementById("sigSellerName").textContent  = v("sellerName");

  const selStateCode = v("sellerState");
  const selStateName = STATES.find(s => s.code === selStateCode)?.name || "";
  document.getElementById("pSellerState").textContent     = selStateName;
  document.getElementById("pSellerStateCode").textContent = selStateCode;
  const showSellerState = selStateCode || selStateName;
  document.getElementById("pSellerStateWrap").style.display = showSellerState ? "" : "none";

  const drug1 = v("sellerDrug1"), drug2 = v("sellerDrug2");
  const drugWrap = document.getElementById("pDrugWrap");
  const d1wrap = document.getElementById("pDrug1Wrap");
  const d2wrap = document.getElementById("pDrug2Wrap");
  drugWrap.style.display = drug1 || drug2 ? "" : "none";
  if (drug1) { d1wrap.style.display = ""; document.getElementById("pSellerDrug1").textContent = drug1; }
  else d1wrap.style.display = "none";
  if (drug2) { d2wrap.style.display = ""; document.getElementById("pSellerDrug2").textContent = drug2; }
  else d2wrap.style.display = "none";

  /* ── Invoice meta ── */
  document.getElementById("pInvoiceNo").textContent  = v("invoiceNo");
  document.getElementById("pSupplyType").textContent = interstate ? "Interstate" : "Intrastate";

  const dateVal = v("invoiceDate");
  document.getElementById("pInvoiceDate").textContent = dateVal
    ? new Date(dateVal).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "";

  const dueDateVal = v("dueDate");
  const dueDateRow = document.getElementById("pDueDateRow");
  if (dueDateVal) {
    dueDateRow.style.display = "";
    document.getElementById("pDueDate").textContent = new Date(dueDateVal)
      .toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
  } else {
    dueDateRow.style.display = "none";
  }

  const po = v("poNumber");
  const poRow = document.getElementById("pPoRow");
  poRow.style.display = po ? "" : "none";
  document.getElementById("pPoNumber").textContent = po;

  document.getElementById("pPaymentTerms").textContent = v("paymentTerms") || "–";

  /* ── Bank Details ── */
  const bankName    = v("bankName");
  const bankBranch  = v("bankBranch");
  const bankAccount = v("bankAccount");
  const bankIfsc    = v("bankIfsc");
  const upiId       = v("upiId");
  const bankBlock   = document.getElementById("pBankBlock");
  const hasBank     = bankName || bankAccount || bankIfsc || upiId;
  bankBlock.style.display = hasBank ? "" : "none";
  document.getElementById("pBankName").textContent    = bankName    ? `Bank: ${bankName}${bankBranch ? ", " + bankBranch : ""}` : "";
  document.getElementById("pBankBranch").textContent  = "";
  document.getElementById("pBankAccount").textContent = bankAccount ? `A/c: ${bankAccount}` : "";
  document.getElementById("pBankIfsc").textContent    = bankIfsc    ? `IFSC: ${bankIfsc}` : "";
  document.getElementById("pUpiId").textContent       = upiId       ? `UPI: ${upiId}` : "";

  /* ── Customer info ── */
  document.getElementById("pCustomerName").textContent    = v("customerName");
  document.getElementById("pCustomerAddress").textContent = v("customerAddress");
  document.getElementById("pCustomerPhone").textContent   = v("customerPhone");

  const custGstin = v("customerGstin");
  const custGstinWrap = document.getElementById("pCustGstinWrap");
  custGstinWrap.style.display = custGstin ? "" : "none";
  document.getElementById("pCustomerGstin").textContent = custGstin;

  const custDrug = v("customerDrug");
  const custDrugWrap = document.getElementById("pCustDrugWrap");
  custDrugWrap.style.display = custDrug ? "" : "none";
  document.getElementById("pCustomerDrug").textContent = custDrug;

  const buyStateCode = v("buyerState");
  const buyStateName = STATES.find(s => s.code === buyStateCode)?.name || "–";
  document.getElementById("pBuyerState").textContent     = buyStateName;
  document.getElementById("pBuyerStateCode").textContent = buyStateCode || "–";

  /* ── Narration ── */
  const narr = v("narration");
  const narrWrap = document.getElementById("pNarrationWrap");
  narrWrap.style.display = narr ? "" : "none";
  document.getElementById("pNarration").textContent = narr;

  /* ══════ PRODUCT ROWS CALCULATION ══════ */
  const cards = document.querySelectorAll(".product-card");
  const tbody = document.getElementById("invoiceRows");
  tbody.innerHTML = "";

  // GST slab accumulators: { rate: { taxable, cgst, sgst/igst, total } }
  const slabMap = {};

  let taxableTotal   = 0;
  let cgstIgstTotal  = 0;
  let sgstTotal      = 0;
  let discountTotal  = 0;
  let grandTotal     = 0;

  cards.forEach((card, index) => {
    const item    = card.querySelector(".itemName").value.trim() || "";
    const hsn     = card.querySelector(".hsn").value.trim() || "";
    const uom     = card.querySelector(".uom").value || "";
    const qty     = parseFloat(card.querySelector(".qty").value) || 0;
    const price   = parseFloat(card.querySelector(".price").value) || 0;
    const discPct = parseFloat(card.querySelector(".disc").value) || 0;
    const gstRate = parseFloat(card.querySelector(".gst").value) || 0;

    const grossAmt    = qty * price;
    const discAmt     = grossAmt * discPct / 100;
    const taxable     = grossAmt - discAmt;

    let cgstIgst = 0, sgst = 0, totalGST = 0;
    if (interstate) {
      totalGST = taxable * gstRate / 100;
      cgstIgst = totalGST;
      sgst     = 0;
    } else {
      const halfGst = gstRate / 2;
      cgstIgst = taxable * halfGst / 100;
      sgst     = taxable * halfGst / 100;
      totalGST = cgstIgst + sgst;
    }

    const lineAmount = taxable + totalGST;

    taxableTotal  += taxable;
    cgstIgstTotal += cgstIgst;
    sgstTotal     += sgst;
    discountTotal += discAmt;
    grandTotal    += lineAmount;

    /* ── GST Slab accumulation ── */
    if (!slabMap[gstRate]) slabMap[gstRate] = { taxable: 0, cgst: 0, sgst: 0, total: 0 };
    slabMap[gstRate].taxable += taxable;
    slabMap[gstRate].cgst   += cgstIgst;
    slabMap[gstRate].sgst   += sgst;
    slabMap[gstRate].total  += totalGST;

    /* ── Table row ── */
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${index + 1}</td>
      <td class="col-item">${escHtml(item)}</td>
      <td>${escHtml(hsn)}</td>
      <td>${escHtml(uom)}</td>
      <td>${fmtNum(qty, qty % 1 === 0 ? 0 : 2)}</td>
      <td>${fmt(price)}</td>
      <td>${discPct > 0 ? fmtNum(discPct) + "%" : "–"}</td>
      <td class="col-taxable">${fmt(taxable)}</td>
      <td>${gstRate}%</td>
      <td>${fmt(cgstIgst)}</td>
      <td class="td-sgst-col" ${interstate ? 'style="display:none"' : ""}>${fmt(sgst)}</td>
      <td class="col-amount">${fmt(lineAmount)}</td>
    `;
    tbody.appendChild(tr);
  });

  /* ── GST Summary Table ── */
  const sumBody = document.getElementById("taxSummaryBody");
  sumBody.innerHTML = "";
  Object.keys(slabMap).sort((a, b) => parseFloat(a) - parseFloat(b)).forEach(rate => {
    const s = slabMap[rate];
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td style="text-align:left">${rate}%</td>
      <td>${fmt(s.taxable)}</td>
      <td class="td-cgst">${fmt(s.cgst)}</td>
      <td class="td-sgst" ${interstate ? 'style="display:none"' : ""}>${fmt(s.sgst)}</td>
      <td>${fmt(s.total)}</td>
    `;
    sumBody.appendChild(tr);
  });

  /* ── Summary footer ── */
  document.getElementById("sumTaxable").textContent  = fmt(taxableTotal);
  document.getElementById("sumCgst").textContent     = fmt(cgstIgstTotal);
  document.getElementById("sumSgst").textContent     = fmt(sgstTotal);
  document.getElementById("sumTotalTax").textContent = fmt(cgstIgstTotal + sgstTotal);

  /* ── Totals panel ── */
  const roundOff   = parseFloat(v("roundOff")) || 0;
  const received   = parseFloat(v("received")) || 0;
  const finalTotal = grandTotal + roundOff;
  const balance    = finalTotal - received;

  document.getElementById("subTotal").textContent    = fmt(taxableTotal);
  document.getElementById("cgstAmount").textContent  = fmt(cgstIgstTotal);
  document.getElementById("sgstAmount").textContent  = fmt(sgstTotal);
  document.getElementById("grandTotal").textContent  = fmt(finalTotal);
  document.getElementById("receivedPreview").textContent = fmt(received);
  document.getElementById("balancePreview").textContent  = fmt(balance);
  document.getElementById("amountWords").textContent     = toWords(finalTotal);

  /* discount summary row */
  const discRow = document.getElementById("discountSummaryRow");
  discRow.style.display = discountTotal > 0 ? "" : "none";
  document.getElementById("totalDiscountAmt").textContent = "– " + fmt(discountTotal);

  /* round-off row */
  const roRow = document.getElementById("roundOffRow");
  roRow.style.display = roundOff !== 0 ? "" : "none";
  document.getElementById("roundOffPreview").textContent = (roundOff >= 0 ? "+" : "") + fmt(roundOff);
}

/* ── Helper: get value ── */
function v(id) { return (document.getElementById(id)?.value || "").trim(); }

/* ── Helper: escape HTML ── */
function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ═══════════════════════════════════
   PRINT
═══════════════════════════════════ */
function printInvoice() {
  generateInvoice();
  window.print();
}

/* ═══════════════════════════════════
   DOWNLOAD PDF
═══════════════════════════════════ */
async function downloadPDF() {
  generateInvoice();
  const invoice = document.getElementById("invoice");

  const canvas = await html2canvas(invoice, {
    scale: 2.5,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
    width: invoice.scrollWidth,
    height: invoice.scrollHeight,
  });

  const imgData  = canvas.toDataURL("image/png");
  const { jsPDF } = window.jspdf;
  const pdf      = new jsPDF("p", "mm", "a4");
  const pdfW     = 210;
  const pdfH     = 297;
  const imgW     = canvas.width;
  const imgH     = canvas.height;
  const ratio    = pdfW / imgW;
  const scaledH  = imgH * ratio;

  let posY = 0;
  pdf.addImage(imgData, "PNG", 0, 0, pdfW, scaledH);

  if (scaledH > pdfH) {
    let heightLeft = scaledH - pdfH;
    while (heightLeft > 0) {
      posY -= pdfH;
      pdf.addPage();
      pdf.addImage(imgData, "PNG", 0, posY, pdfW, scaledH);
      heightLeft -= pdfH;
    }
  }

  const invNo = v("invoiceNo") || "invoice";
  const cust  = v("customerName").replace(/\s+/g, "_") || "customer";
  pdf.save(`Invoice_${invNo}_${cust}.pdf`);
}

/* ═══════════════════════════════════
   SECTION TOGGLE
═══════════════════════════════════ */
function toggleSection(id) {
  document.getElementById(id).classList.toggle("collapsed");
}

/* ═══════════════════════════════════
   AUTO-REFRESH on form inputs
═══════════════════════════════════ */
const AUTO_IDS = [
  "sellerName", "sellerAddress", "sellerPhone", "sellerEmail", "sellerGstin",
  "sellerDrug1", "sellerDrug2",
  "customerName", "customerAddress", "customerPhone", "customerGstin", "customerDrug",
  "invoiceNo", "invoiceDate", "dueDate", "poNumber", "paymentTerms", "supplyType",
  "bankName", "bankBranch", "bankAccount", "bankIfsc", "upiId",
  "received", "roundOff", "narration"
];
AUTO_IDS.forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("input", generateInvoice);
});

/* ═══════════════════════════════════
   INIT
═══════════════════════════════════ */
populateStates();

// Pre-select seller state from default GSTIN (09 = UP)
document.getElementById("sellerState").value = "09";
document.getElementById("sellerStateCode").value = "09";

// Pre-select buyer state
document.getElementById("buyerState").value = "09";
document.getElementById("buyerStateCode").value = "09";

// Default due date = 30 days from today
const today = new Date();
const dueDefault = new Date(today);
dueDefault.setDate(dueDefault.getDate() + 30);
document.getElementById("dueDate").value = dueDefault.toISOString().split("T")[0];

// Seed sample products
addRow("Ved Shakti Churan",     "30049099", "Pkt",   300, 32,  0, 5);
addRow("Yograj Vati (100 Tab)", "30049099", "Strip", 200, 32,  0, 5);
addRow("Amla Juice 1L",        "20098990", "Btl",    50, 120, 5, 12);

generateInvoice();