const state = {
  members: [],
  expenses: []
};

const memberForm = document.getElementById("member-form");
const memberNameInput = document.getElementById("member-name");
const memberList = document.getElementById("member-list");

const expenseForm = document.getElementById("expense-form");
const expenseDesc = document.getElementById("expense-desc");
const expenseAmount = document.getElementById("expense-amount");
const expensePayer = document.getElementById("expense-payer");
const splitMembers = document.getElementById("split-members");
const expenseList = document.getElementById("expense-list");
const formError = document.getElementById("form-error");

const balanceList = document.getElementById("balance-list");
const settlementList = document.getElementById("settlement-list");
const settleBtn = document.getElementById("settle-btn");

memberForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = memberNameInput.value.trim();
  if (!name) {
    return;
  }

  const duplicate = state.members.some(
    (member) => member.toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    formError.textContent = "That friend already exists.";
    return;
  }

  state.members.push(name);
  memberNameInput.value = "";
  formError.textContent = "";
  render();
});

expenseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  formError.textContent = "";

  if (state.members.length < 2) {
    formError.textContent = "Add at least 2 friends before adding expenses.";
    return;
  }

  const description = expenseDesc.value.trim();
  const amount = Number(expenseAmount.value);
  const payer = expensePayer.value;
  const participants = Array.from(
    splitMembers.querySelectorAll("input[type=checkbox]:checked")
  ).map((checkbox) => checkbox.value);

  if (!description) {
    formError.textContent = "Add a description.";
    return;
  }

  if (!amount || amount <= 0) {
    formError.textContent = "Amount must be greater than 0.";
    return;
  }

  if (!payer) {
    formError.textContent = "Select who paid.";
    return;
  }

  if (participants.length === 0) {
    formError.textContent = "Select at least one person to split this expense.";
    return;
  }

  state.expenses.push({
    id: crypto.randomUUID(),
    description,
    amount,
    payer,
    participants
  });

  expenseForm.reset();
  render();
});

settleBtn.addEventListener("click", () => {
  renderSettlements();
});

function calculateBalances() {
  const balances = new Map(state.members.map((member) => [member, 0]));

  for (const expense of state.expenses) {
    const share = expense.amount / expense.participants.length;

    for (const participant of expense.participants) {
      balances.set(participant, balances.get(participant) - share);
    }

    balances.set(expense.payer, balances.get(expense.payer) + expense.amount);
  }

  return balances;
}

function calculateSettlements(balances) {
  const creditors = [];
  const debtors = [];

  for (const [person, balance] of balances.entries()) {
    const rounded = round2(balance);
    if (rounded > 0.009) {
      creditors.push({ person, amount: rounded });
    } else if (rounded < -0.009) {
      debtors.push({ person, amount: Math.abs(rounded) });
    }
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const payAmount = Math.min(debtors[i].amount, creditors[j].amount);
    settlements.push({
      from: debtors[i].person,
      to: creditors[j].person,
      amount: round2(payAmount)
    });

    debtors[i].amount = round2(debtors[i].amount - payAmount);
    creditors[j].amount = round2(creditors[j].amount - payAmount);

    if (debtors[i].amount <= 0.009) {
      i += 1;
    }
    if (creditors[j].amount <= 0.009) {
      j += 1;
    }
  }

  return settlements;
}

function render() {
  renderMembers();
  renderExpenseInputs();
  renderExpenses();
  renderBalances();
  settlementList.innerHTML = "";
}

function renderMembers() {
  memberList.innerHTML = "";

  for (const member of state.members) {
    const li = document.createElement("li");
    li.textContent = member;
    memberList.appendChild(li);
  }
}

function renderExpenseInputs() {
  expensePayer.innerHTML = "";
  splitMembers.innerHTML = "";

  const blank = document.createElement("option");
  blank.value = "";
  blank.textContent = state.members.length ? "Choose a payer" : "Add friends first";
  expensePayer.appendChild(blank);

  for (const member of state.members) {
    const option = document.createElement("option");
    option.value = member;
    option.textContent = member;
    expensePayer.appendChild(option);

    const label = document.createElement("label");
    label.className = "checkbox-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = member;
    checkbox.checked = true;

    const text = document.createElement("span");
    text.textContent = member;

    label.appendChild(checkbox);
    label.appendChild(text);
    splitMembers.appendChild(label);
  }
}

function renderExpenses() {
  expenseList.innerHTML = "";

  if (!state.expenses.length) {
    const li = document.createElement("li");
    li.className = "neutral";
    li.textContent = "No expenses yet.";
    expenseList.appendChild(li);
    return;
  }

  for (const expense of state.expenses) {
    const li = document.createElement("li");
    const who = expense.participants.join(", ");
    li.textContent = `${expense.payer} paid $${expense.amount.toFixed(2)} for ${expense.description} (split: ${who})`;
    expenseList.appendChild(li);
  }
}

function renderBalances() {
  balanceList.innerHTML = "";

  if (!state.members.length) {
    const li = document.createElement("li");
    li.className = "neutral";
    li.textContent = "Add friends to begin.";
    balanceList.appendChild(li);
    return;
  }

  const balances = calculateBalances();

  for (const [person, amount] of balances.entries()) {
    const li = document.createElement("li");
    const rounded = round2(amount);

    if (rounded > 0.009) {
      li.innerHTML = `<strong>${person}</strong>: <span class="positive">gets back $${rounded.toFixed(2)}</span>`;
    } else if (rounded < -0.009) {
      li.innerHTML = `<strong>${person}</strong>: <span class="negative">owes $${Math.abs(rounded).toFixed(2)}</span>`;
    } else {
      li.innerHTML = `<strong>${person}</strong>: <span class="neutral">settled</span>`;
    }

    balanceList.appendChild(li);
  }
}

function renderSettlements() {
  settlementList.innerHTML = "";

  if (!state.expenses.length) {
    const li = document.createElement("li");
    li.className = "neutral";
    li.textContent = "Add expenses first.";
    settlementList.appendChild(li);
    return;
  }

  const balances = calculateBalances();
  const settlements = calculateSettlements(balances);

  if (!settlements.length) {
    const li = document.createElement("li");
    li.className = "neutral";
    li.textContent = "Everyone is already settled.";
    settlementList.appendChild(li);
    return;
  }

  for (const settlement of settlements) {
    const li = document.createElement("li");
    li.textContent = `${settlement.from} pays ${settlement.to} $${settlement.amount.toFixed(2)}`;
    settlementList.appendChild(li);
  }
}

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

render();
