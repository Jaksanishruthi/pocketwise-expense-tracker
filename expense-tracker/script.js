/* Pocketwise Expense Tracker
   Vanilla JavaScript: state, DOM updates, and localStorage. */

const STORAGE_KEY = "transactions";
let transactions = [];

/* DOM elements */
const transactionForm = document.querySelector("#transaction-form");
const descriptionInput = document.querySelector("#description");
const typeInput = document.querySelector("#transaction-type");
const amountInput = document.querySelector("#amount");
const transactionList = document.querySelector("#transaction-list");
const balanceElement = document.querySelector("#balance");
const incomeElement = document.querySelector("#income");
const expenseElement = document.querySelector("#expense");
const transactionCount = document.querySelector("#transaction-count");
const formError = document.querySelector("#form-error");
const todayLabel = document.querySelector("#today-label");

/* Formatting helpers */
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

function formatDate(dateValue) {
  const date = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function createId() {
  return window.crypto && typeof window.crypto.randomUUID === "function"
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/* Storage */
function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    showError("Your browser could not save this transaction. Check your storage settings.");
  }
}

function loadTransactions() {
  try {
    const storedTransactions = localStorage.getItem(STORAGE_KEY);
    if (!storedTransactions) return;

    const parsedTransactions = JSON.parse(storedTransactions);
    if (Array.isArray(parsedTransactions)) {
      transactions = parsedTransactions.filter((item) =>
        item &&
        (typeof item.id === "string" || typeof item.id === "number") &&
        typeof item.description === "string" &&
        Number.isFinite(Number(item.amount)) &&
        Number(item.amount) !== 0
      ).map((item) => ({
        ...item,
        amount: Number(item.amount),
        date: item.date || new Date().toISOString()
      }));
    }
  } catch (error) {
    transactions = [];
    showError("Saved data could not be read. You can start with a fresh transaction.");
  }
}

/* Form feedback */
function showError(message) {
  formError.textContent = message;
}

function clearError() {
  formError.textContent = "";
}

/* Add a transaction */
transactionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearError();

  const description = descriptionInput.value.trim();
  const amountValue = Number(amountInput.value);
  const type = typeInput.value;

  if (!description) {
    showError("Please enter a description.");
    descriptionInput.focus();
    return;
  }

  if (!amountInput.value.trim() || !Number.isFinite(amountValue) || amountValue <= 0) {
    showError("Enter an amount greater than ₹0.");
    amountInput.focus();
    return;
  }

  const signedAmount = type === "expense" ? -amountValue : amountValue;

  transactions.unshift({
    id: createId(),
    description,
    amount: signedAmount,
    date: new Date().toISOString()
  });

  saveTransactions();
  transactionForm.reset();
  descriptionInput.focus();
  render();
});

/* Delete transactions using event delegation */
transactionList.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".delete-btn");
  if (!deleteButton) return;

  const transactionItem = deleteButton.closest("[data-id]");
  if (!transactionItem) return;

  const transactionId = transactionItem.dataset.id;
  transactions = transactions.filter((transaction) => String(transaction.id) !== transactionId);
  saveTransactions();
  render();
});

/* Render the transaction list and summary cards */
function renderTransactions() {
  transactionList.innerHTML = "";

  if (transactions.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty-state";
    emptyState.innerHTML = `
      <span class="empty-icon" aria-hidden="true">↗</span>
      <strong>No transactions yet</strong>
      <span>Add your first income or expense to get started.</span>
    `;
    transactionList.append(emptyState);
    return;
  }

  for (const transaction of transactions) {
    const isIncome = transaction.amount > 0;
    const item = document.createElement("li");
    item.className = `transaction-item ${isIncome ? "income" : "expense"}`;
    item.dataset.id = String(transaction.id);

    const main = document.createElement("div");
    main.className = "transaction-main";

    const symbol = document.createElement("span");
    symbol.className = "transaction-symbol";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = isIncome ? "↗" : "↘";

    const copy = document.createElement("div");
    copy.className = "transaction-copy";

    const name = document.createElement("p");
    name.className = "transaction-description";
    name.textContent = transaction.description;

    const date = document.createElement("p");
    date.className = "transaction-date";
    date.textContent = formatDate(transaction.date);

    copy.append(name, date);
    main.append(symbol, copy);

    const actions = document.createElement("div");
    actions.className = "transaction-actions";

    const value = document.createElement("span");
    value.className = "transaction-amount";
    value.textContent = `${isIncome ? "+" : "−"}${formatCurrency(Math.abs(transaction.amount))}`;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-btn";
    deleteButton.setAttribute("aria-label", `Delete ${transaction.description}`);
    deleteButton.title = "Delete transaction";
    deleteButton.textContent = "×";

    actions.append(value, deleteButton);
    item.append(main, actions);
    transactionList.append(item);
  }
}

function renderSummary() {
  const balance = transactions.reduce((total, item) => total + item.amount, 0);
  const income = transactions
    .filter((item) => item.amount > 0)
    .reduce((total, item) => total + item.amount, 0);
  const expense = transactions
    .filter((item) => item.amount < 0)
    .reduce((total, item) => total + Math.abs(item.amount), 0);

  balanceElement.textContent = formatCurrency(balance);
  incomeElement.textContent = formatCurrency(income);
  expenseElement.textContent = formatCurrency(expense);
  transactionCount.textContent = `${transactions.length} ${transactions.length === 1 ? "item" : "items"}`;
}

function render() {
  renderTransactions();
  renderSummary();
}

/* App initialization */
todayLabel.textContent = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "long",
  year: "numeric"
}).format(new Date());

loadTransactions();
render();
