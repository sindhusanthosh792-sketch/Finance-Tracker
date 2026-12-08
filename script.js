
// =====================================
// FINORA PRO - SMART MONEY MANAGER
// =====================================

const TRANSACTIONS_KEY = "finora_transactions";
const GOALS_KEY = "finora_savings_goals";
const THEME_KEY = "finora_theme";

let transactions = loadData(TRANSACTIONS_KEY, []);
let savingsGoals = loadData(GOALS_KEY, []);
let financeChart = null;

// ---------- BASIC HELPERS ----------

function loadData(key, fallback) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : fallback;
  } catch {
    return fallback;
  }
}

function saveTransactions() {
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
}

function saveGoals() {
  localStorage.setItem(GOALS_KEY, JSON.stringify(savingsGoals));
}

function createId() {
  return window.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function money(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(amount) || 0);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function todayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

// ---------- DASHBOARD SUMMARY ----------

function calculateTotals() {
  const totalIncome = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalExpense = transactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalSavings = savingsGoals
    .reduce((sum, goal) => sum + Number(goal.saved || 0), 0);

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    totalSavings
  };
}

function renderSummary() {
  const totals = calculateTotals();

  document.getElementById("income").textContent =
    money(totals.totalIncome);

  document.getElementById("expense").textContent =
    money(totals.totalExpense);

  document.getElementById("balance").textContent =
    money(totals.balance);

  document.getElementById("total-savings").textContent =
    money(totals.totalSavings);
}

// ---------- TRANSACTIONS ----------

const transactionForm = document.getElementById("transaction-form");

transactionForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const id = document.getElementById("transaction-id").value;
  const description = document.getElementById("description").value.trim();
  const amount = Number(document.getElementById("amount").value);
  const type = document.getElementById("type").value;
  const category = document.getElementById("category").value;
  const date = document.getElementById("date").value;

  if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
    showToast("Please enter valid transaction details.");
    return;
  }

  const transaction = {
    id: id || createId(),
    description,
    amount,
    type,
    category,
    date
  };

  if (id) {
    const index = transactions.findIndex(item => item.id === id);

    if (index !== -1) {
      transactions[index] = transaction;
      showToast("Transaction updated successfully.");
    }
  } else {
    transactions.push(transaction);
    showToast("Transaction added successfully.");
  }

  saveTransactions();
  resetTransactionForm();
  render();
});

function resetTransactionForm() {
  transactionForm.reset();
  document.getElementById("transaction-id").value = "";
  document.getElementById("date").value = todayString();
  document.getElementById("save-transaction").textContent =
    "＋ Add transaction";
  document.getElementById("cancel-edit").classList.add("hidden");
}

document.getElementById("cancel-edit").addEventListener("click", resetTransactionForm);

function editTransaction(id) {
  const item = transactions.find(transaction => transaction.id === id);
  if (!item) return;

  document.getElementById("transaction-id").value = item.id;
  document.getElementById("description").value = item.description;
  document.getElementById("amount").value = item.amount;
  document.getElementById("type").value = item.type;
  document.getElementById("category").value = item.category;
  document.getElementById("date").value = item.date;

  document.getElementById("save-transaction").textContent =
    "Save changes";

  document.getElementById("cancel-edit").classList.remove("hidden");

  document.getElementById("description").focus();
  document.getElementById("transactions").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function deleteTransaction(id) {
  const confirmed = confirm("Delete this transaction?");
  if (!confirmed) return;

  transactions = transactions.filter(item => item.id !== id);
  saveTransactions();
  render();
  showToast("Transaction deleted.");
}

function renderTransactions() {
  const list = document.getElementById("transaction-list");
  const empty = document.getElementById("empty-transactions");

  const searchText = document.getElementById("search").value
    .trim()
    .toLowerCase();

  const filterType = document.getElementById("filter-type").value;

  const filtered = transactions
    .filter(item => {
      const matchesSearch =
        item.description.toLowerCase().includes(searchText) ||
        item.category.toLowerCase().includes(searchText);

      const matchesType =
        filterType === "all" || item.type === filterType;

      return matchesSearch && matchesType;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  list.innerHTML = "";

  empty.style.display = filtered.length ? "none" : "block";

  filtered.forEach(item => {
    const row = document.createElement("tr");

    const typeClass = item.type === "income"
      ? "type-income"
      : "type-expense";

    const amountClass = item.type === "income"
      ? "amount-income"
      : "amount-expense";

    const sign = item.type === "income" ? "+" : "-";

    row.innerHTML = `
      <td>${escapeHTML(item.description)}</td>
      <td>${escapeHTML(item.category)}</td>
      <td>${formatDate(item.date)}</td>
      <td><span class="type-pill ${typeClass}">
        ${escapeHTML(item.type)}
      </span></td>
      <td class="${amountClass}">${sign}${money(item.amount)}</td>
      <td>
        <button class="table-action" data-action="edit"
          data-id="${escapeHTML(item.id)}">Edit</button>
        <button class="table-action delete" data-action="delete"
          data-id="${escapeHTML(item.id)}">Delete</button>
      </td>
    `;

    list.appendChild(row);
  });
}

document.getElementById("transaction-list").addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = button.dataset.id;

  if (button.dataset.action === "edit") {
    editTransaction(id);
  }

  if (button.dataset.action === "delete") {
    deleteTransaction(id);
  }
});

document.getElementById("search").addEventListener("input", renderTransactions);
document.getElementById("filter-type").addEventListener("change", renderTransactions);

// ---------- CHART ----------

function renderChart() {
  const canvas = document.getElementById("finance-chart");
  if (!canvas || typeof Chart === "undefined") return;

  const income = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const expense = transactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  if (financeChart) {
    financeChart.destroy();
  }

  financeChart = new Chart(canvas, {
    type: "bar",
    data: {
      labels: ["Income", "Expenses"],
      datasets: [{
        data: [income, expense],
        backgroundColor: ["#25bd91", "#ed7180"],
        borderRadius: 9,
        borderSkipped: false,
        barThickness: 48
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: context => money(context.raw)
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#9292a7", font: { size: 11 } },
          border: { display: false }
        },
        y: {
          beginAtZero: true,
          grid: { color: "#eeeeF4" },
          ticks: {
            color: "#9292a7",
            font: { size: 10 },
            callback: value => "₹" + Number(value).toLocaleString("en-IN")
          },
          border: { display: false }
        }
      }
    }
  });
}

// ---------- SAVINGS GOALS ----------

const goalForm = document.getElementById("goal-form");

goalForm.addEventListener("submit", function(event) {
  event.preventDefault();

  const name = document.getElementById("goal-name").value.trim();
  const target = Number(document.getElementById("goal-target").value);
  const saved = Number(document.getElementById("goal-saved").value);

  if (!name || !Number.isFinite(target) || target <= 0 ||
      !Number.isFinite(saved) || saved < 0 || saved > target) {
    showToast("Enter valid savings goal amounts.");
    return;
  }

  savingsGoals.push({
    id: createId(),
    name,
    target,
    saved,
    createdAt: todayString()
  });

  saveGoals();
  goalForm.reset();
  document.getElementById("goal-saved").value = 0;

  render();
  showToast("Savings goal created!");
});

function addSavings(goalId) {
  const input = document.getElementById(`deposit-${goalId}`);
  const amount = Number(input.value);

  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Enter a valid deposit amount.");
    return;
  }

  const goal = savingsGoals.find(item => item.id === goalId);
  if (!goal) return;

  if (goal.saved + amount > goal.target) {
    showToast("Deposit is more than the remaining target.");
    return;
  }

  goal.saved += amount;

  saveGoals();
  render();

  showToast("Savings progress updated!");
}

function deleteGoal(goalId) {
  const confirmed = confirm("Delete this savings goal?");
  if (!confirmed) return;

  savingsGoals = savingsGoals.filter(goal => goal.id !== goalId);

  saveGoals();
  render();
  showToast("Savings goal deleted.");
}

function renderGoals() {
  const list = document.getElementById("goals-list");
  const empty = document.getElementById("empty-goals");

  list.innerHTML = "";

  document.getElementById("goal-count").textContent =
    `${savingsGoals.length} ${savingsGoals.length === 1 ? "goal" : "goals"}`;

  empty.style.display = savingsGoals.length ? "none" : "block";

  savingsGoals.forEach(goal => {
    const target = Number(goal.target) || 0;
    const saved = Number(goal.saved) || 0;
    const remaining = Math.max(target - saved, 0);
    const percentage = target > 0
      ? Math.min((saved / target) * 100, 100)
      : 0;

    const item = document.createElement("div");
    item.className = "goal-item";

    item.innerHTML = `
      <div class="goal-top">
        <div>
          <div class="goal-name">${escapeHTML(goal.name)}</div>
          <div class="goal-amount">
            ${money(saved)} saved of ${money(target)}
          </div>
        </div>
        <div class="goal-percent">${percentage.toFixed(1)}%</div>
      </div>

      <div class="progress-track">
        <div class="progress-fill" style="width:${percentage}%"></div>
      </div>

      <div class="goal-footer">
        <span>${remaining === 0 ? "Goal completed!" : `${money(remaining)} left`}</span>
        <button class="goal-delete" data-delete-goal="${escapeHTML(goal.id)}">
          Delete goal
        </button>
      </div>

      ${remaining > 0 ? `
        <div class="goal-actions">
          <input type="number" id="deposit-${escapeHTML(goal.id)}"
            min="0.01" max="${remaining}" step="0.01"
            placeholder="Add savings amount">
          <button class="primary-button"
            data-add-savings="${escapeHTML(goal.id)}">＋ Add</button>
        </div>
      ` : ""}
    `;

    list.appendChild(item);
  });
}

document.getElementById("goals-list").addEventListener("click", event => {
  const addButton = event.target.closest("[data-add-savings]");
  const deleteButton = event.target.closest("[data-delete-goal]");

  if (addButton) {
    addSavings(addButton.dataset.addSavings);
  }

  if (deleteButton) {
    deleteGoal(deleteButton.dataset.deleteGoal);
  }
});

// ---------- DOWNLOAD SAVINGS PDF ----------

function downloadSavingsPDF() {
  if (!window.jspdf?.jsPDF) {
    showToast("PDF library did not load. Check your internet connection.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const totals = calculateTotals();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  let y = 20;

  // Header
  doc.setFillColor(111, 79, 218);
  doc.roundedRect(14, 12, pageWidth - 28, 31, 4, 4, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(21);
  doc.text("FINORA PRO", 22, 25);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("PERSONAL SAVINGS REPORT", 22, 35);

  y = 55;

  doc.setTextColor(70, 70, 90);
  doc.setFontSize(10);
  doc.text(`Report generated: ${new Date().toLocaleDateString("en-IN")}`, 15, y);

  y += 15;

  // Summary section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Overall Savings Summary", 15, y);

  y += 10;

  const summaryRows = [
    ["Total savings target", `INR ${totalsTarget().toLocaleString("en-IN")}`],
    ["Total amount saved", `INR ${totals.totalSavings.toLocaleString("en-IN")}`],
    ["Remaining to save", `INR ${Math.max(totalsTarget() - totals.totalSavings, 0).toLocaleString("en-IN")}`],
    ["Number of goals", String(savingsGoals.length)]
  ];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  summaryRows.forEach(([label, value]) => {
    doc.text(label, 17, y);
    doc.setFont("helvetica", "bold");
    doc.text(value, pageWidth - 17, y, { align: "right" });
    doc.setFont("helvetica", "normal");

    y += 9;
  });

  y += 8;

  // Individual goals
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Savings Goal Details", 15, y);
  y += 10;

  if (savingsGoals.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("No savings goals have been created yet.", 17, y);
    y += 10;
  }

  savingsGoals.forEach((goal, index) => {
    if (y > pageHeight - 45) {
      doc.addPage();
      y = 20;
    }

    const target = Number(goal.target) || 0;
    const saved = Number(goal.saved) || 0;
    const remaining = Math.max(target - saved, 0);
    const percentage = target > 0
      ? Math.min((saved / target) * 100, 100)
      : 0;

    doc.setDrawColor(225, 222, 240);
    doc.roundedRect(15, y - 5, pageWidth - 30, 35, 3, 3);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(55, 48, 90);
    doc.text(`${index + 1}. ${String(goal.name).slice(0, 45)}`, 20, y + 3);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 105);
    doc.text(`Target: INR ${target.toLocaleString("en-IN")}`, 20, y + 11);
    doc.text(`Saved: INR ${saved.toLocaleString("en-IN")}`, 20, y + 18);
    doc.text(`Remaining: INR ${remaining.toLocaleString("en-IN")}`, 20, y + 25);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(111, 79, 218);
    doc.text(`${percentage.toFixed(1)}%`, pageWidth - 20, y + 11, {
      align: "right"
    });

    y += 43;
  });

  // Footer and page numbers
  const pages = doc.internal.getNumberOfPages();

  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 165);
    doc.text("Finora Pro - Your money, your momentum.", 15, pageHeight - 10);
    doc.text(`Page ${page} of ${pages}`, pageWidth - 15, pageHeight - 10, {
      align: "right"
    });
  }

  doc.save("Finora-Pro-Savings-Report.pdf");
}

function totalsTarget() {
  return savingsGoals.reduce((sum, goal) => {
    return sum + (Number(goal.target) || 0);
  }, 0);
}

document.getElementById("download-savings").addEventListener("click", downloadSavingsPDF);
document.getElementById("download-savings-bottom").addEventListener("click", downloadSavingsPDF);

// ---------- CSV EXPORT ----------

function exportTransactionsCSV() {
  if (transactions.length === 0) {
    showToast("No transactions available to export.");
    return;
  }

  const headers = ["Description", "Amount", "Type", "Category", "Date"];

  const rows = transactions.map(item => [
    item.description,
    item.amount,
    item.type,
    item.category,
    item.date
  ]);

  const escapeCSV = value =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csv = [
    headers.map(escapeCSV).join(","),
    ...rows.map(row => row.map(escapeCSV).join(","))
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Finora-Pro-Transactions.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
  showToast("Transactions CSV downloaded.");
}

document.getElementById("export-csv").addEventListener("click", exportTransactionsCSV);
document.getElementById("export-csv-bottom").addEventListener("click", exportTransactionsCSV);

// ---------- DARK MODE ----------

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");

  document.getElementById("theme-toggle").innerHTML =
    theme === "dark"
      ? "☀ <span>Light mode</span>"
      : "☾ <span>Dark mode</span>";

  localStorage.setItem(THEME_KEY, theme);
}

document.getElementById("theme-toggle").addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("dark")
    ? "light"
    : "dark";

  applyTheme(nextTheme);
});

// ---------- GENERAL RENDER ----------

function render() {
  renderSummary();
  renderTransactions();
  renderGoals();
  renderChart();
}

// ---------- INITIAL SETUP ----------

document.getElementById("date").value = todayString();

document.getElementById("today-date").textContent =
  new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });

applyTheme(localStorage.getItem(THEME_KEY) || "light");
render();
