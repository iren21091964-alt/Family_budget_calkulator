"use strict";

/* =========================================================
   1. НАСТРОЙКИ И КОНСТАНТЫ
   ========================================================= */

/*
    Ключи, под которыми данные будут храниться в LocalStorage.

    LocalStorage — встроенное хранилище браузера.
    Данные остаются после закрытия страницы, но доступны
    только в том браузере, где были сохранены.
*/
const STORAGE_KEYS = {
    transactions: "familyBudgetTransactions_v1",
        goal: "familyBudgetGoal_v1"
    };

/*
    Валюта калькулятора.

    Для рублей:
    locale: "ru-RU"
    currency: "RUB"

    Для евро:
    locale: "ru-RU"
    currency: "EUR"

    Для долларов:
    locale: "ru-RU"
    currency: "USD"
*/
const CURRENCY_SETTINGS = {
    locale: "ru-RU",
    currency: "RUB"
};

/*
    Категории доходов и расходов.
    Можно изменять названия или добавлять свои категории.
*/
const CATEGORIES = {
    income: [
        "Зарплата",
        "Фриланс",
        "Премия",
        "Пособия",
        "Пенсия",
        "Инвестиции",
        "Подарки",
        "Продажи",
        "Другой доход"
    ],

    expense: [
        "Продукты",
        "Жильё",
        "Коммунальные услуги",
        "Транспорт",
        "Здоровье",
        "Образование",
        "Одежда",
        "Дети",
        "Кредиты",
        "Связь и интернет",
        "Отдых",
        "Подарки",
        "Дом и ремонт",
        "Питомцы",
        "Другой расход"
    ]
};

/*
    Цвета полос диаграммы категорий.
    Цвет выбирается по порядку.
*/
const CHART_COLORS = [
    "#4169e1",
    "#8b5cf6",
    "#ec4899",
    "#f59e0b",
    "#10b981",
    "#06b6d4",
    "#ef4444",
    "#64748b",
    "#84cc16",
    "#f97316",
    "#14b8a6",
    "#a855f7"
];

/* =========================================================
   2. СОСТОЯНИЕ ПРИЛОЖЕНИЯ
   ========================================================= */

/*
    Массив всех операций.

    Каждая операция имеет структуру:
    {
        id: строка,
        type: "income" или "expense",
        name: строка,
        amount: число,
        date: "ГГГГ-ММ-ДД",
        category: строка,
        note: строка,
        createdAt: число
    }
*/
let transactions = loadTransactions();

/*
    Объект цели накоплений.
*/
let savingGoal = loadGoal();

/*
    Таймер всплывающего сообщения.
*/
let toastTimer = null;

/* =========================================================
   3. ПОЛУЧЕНИЕ HTML-ЭЛЕМЕНТОВ
   ========================================================= */

const transactionForm = document.getElementById("transactionForm");
const editIdInput = document.getElementById("editId");
const typeIncomeInput = document.getElementById("typeIncome");
const typeExpenseInput = document.getElementById("typeExpense");
const transactionNameInput = document.getElementById("transactionName");
const transactionAmountInput = document.getElementById("transactionAmount");
const transactionDateInput = document.getElementById("transactionDate");
const transactionCategorySelect = document.getElementById("transactionCategory");
const transactionNoteInput = document.getElementById("transactionNote");

const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEditButton");
const formTitle = document.getElementById("formTitle");
const formDescription = document.getElementById("formDescription");

const totalIncomeElement = document.getElementById("totalIncome");
const totalExpenseElement = document.getElementById("totalExpense");
const totalBalanceElement = document.getElementById("totalBalance");
const savingRateElement = document.getElementById("savingRate");
const balanceNoteElement = document.getElementById("balanceNote");

const transactionsBody = document.getElementById("transactionsBody");
const emptyState = document.getElementById("emptyState");
const operationsCount = document.getElementById("operationsCount");

const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const categoryFilter = document.getElementById("categoryFilter");
const periodFilter = document.getElementById("periodFilter");

const categoryChart = document.getElementById("categoryChart");

const goalAmountInput = document.getElementById("goalAmount");
const savedAmountInput = document.getElementById("savedAmount");
const saveGoalButton = document.getElementById("saveGoalButton");
const goalProgressBar = document.getElementById("goalProgressBar");
const goalProgressShell = document.getElementById("goalProgressShell");
const goalProgressText = document.getElementById("goalProgressText");
const goalRemainingText = document.getElementById("goalRemainingText");

const exportButton = document.getElementById("exportButton");

const resetModal = document.getElementById("resetModal");
const openResetModalButton = document.getElementById("openResetModalButton");
const closeResetModalButton = document.getElementById("closeResetModalButton");
const confirmResetButton = document.getElementById("confirmResetButton");

const toast = document.getElementById("toast");

/* =========================================================
   4. ЗАПУСК ПРИЛОЖЕНИЯ
   ========================================================= */

initializeApp();

function initializeApp() {
    /*
        По умолчанию устанавливаем сегодняшнюю дату.
    */
    transactionDateInput.value = getTodayString();

    /*
        Загружаем сохранённую тему.
    */
    Theme.init("themeButton");

    /*
        Заполняем категории для типа операции "Расход".
    */
    updateCategoryOptions("expense");

    /*
        Заполняем общий фильтр категорий.
    */
    updateCategoryFilter();

    /*
        Подставляем сохранённые данные цели.
    */
    goalAmountInput.value = savingGoal.goalAmount || "";
    savedAmountInput.value = savingGoal.savedAmount || "";

    /*
        Устанавливаем обработчики событий.
    */
    addEventListeners();

    /*
        Выполняем первый вывод данных.
    */
    renderAll();
}

/* =========================================================
   5. ОБРАБОТЧИКИ СОБЫТИЙ
   ========================================================= */

function addEventListeners() {
    /*
        Добавление или сохранение изменённой операции.
    */
    transactionForm.addEventListener("submit", handleFormSubmit);

    /*
        При смене типа операции обновляем список категорий.
    */
    typeIncomeInput.addEventListener("change", function () {
        if (typeIncomeInput.checked) {
            updateCategoryOptions("income");
        }
    });

    typeExpenseInput.addEventListener("change", function () {
        if (typeExpenseInput.checked) {
            updateCategoryOptions("expense");
        }
    });

    /*
        Кнопка отмены редактирования.
    */
    cancelEditButton.addEventListener("click", resetForm);

    /*
        Перерисовываем данные при изменении фильтров.
    */
    searchInput.addEventListener("input", renderAll);
    typeFilter.addEventListener("change", renderAll);
    categoryFilter.addEventListener("change", renderAll);
    periodFilter.addEventListener("change", renderAll);

    /*
        Работа с целью накоплений.
    */
    saveGoalButton.addEventListener("click", saveGoal);

    /*
        Экспорт данных.
    */
    exportButton.addEventListener("click", exportToCSV);

    /*
        Модальное окно удаления.
    */
    openResetModalButton.addEventListener("click", openResetModal);
    closeResetModalButton.addEventListener("click", closeResetModal);
    confirmResetButton.addEventListener("click", resetAllData);

    /*
        Закрытие модального окна при нажатии на затемнённый фон.
    */
    resetModal.addEventListener("click", function (event) {
        if (event.target === resetModal) {
            closeResetModal();
        }
    });

    /*
        Закрытие окна клавишей Escape.
    */
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && resetModal.classList.contains("open")) {
            closeResetModal();
        }
    });
}

/* =========================================================
   6. ДОБАВЛЕНИЕ И РЕДАКТИРОВАНИЕ ОПЕРАЦИЙ
   ========================================================= */

function handleFormSubmit(event) {
    event.preventDefault();

    const type = getSelectedTransactionType();
    const name = transactionNameInput.value.trim();
    const amount = parsePositiveNumber(transactionAmountInput.value);
    const date = transactionDateInput.value;
    const category = transactionCategorySelect.value;
    const note = transactionNoteInput.value.trim();
    const editId = editIdInput.value;

    /*
        Простая проверка формы.
    */
    if (!name) {
        showToast("Введите название операции.");
        transactionNameInput.focus();
        return;
    }

    if (!amount || amount <= 0) {
        showToast("Введите сумму больше нуля.");
        transactionAmountInput.focus();
        return;
    }

    if (!date) {
        showToast("Выберите дату операции.");
        transactionDateInput.focus();
        return;
    }

    if (!category) {
        showToast("Выберите категорию.");
        transactionCategorySelect.focus();
        return;
    }

    if (editId) {
        /*
            Редактирование существующей операции.
        */
        const index = transactions.findIndex(function (transaction) {
            return transaction.id === editId;
        });

        if (index === -1) {
            showToast("Не удалось найти операцию для редактирования.");
            resetForm();
            return;
        }

        transactions[index] = {
            ...transactions[index],
            type,
            name,
            amount,
            date,
            category,
            note
        };

        showToast("Операция изменена.");
    } else {
        /*
            Создание новой операции.
        */
        const newTransaction = {
            id: createId(),
            type,
            name,
            amount,
            date,
            category,
            note,
            createdAt: Date.now()
        };

        transactions.push(newTransaction);
        showToast("Операция добавлена.");
    }

    saveTransactions();
    updateCategoryFilter();
    resetForm();
    renderAll();
}

function startEditingTransaction(id) {
    const transaction = transactions.find(function (item) {
        return item.id === id;
    });

    if (!transaction) {
        showToast("Операция не найдена.");
        return;
    }

    editIdInput.value = transaction.id;
    transactionNameInput.value = transaction.name;
    transactionAmountInput.value = transaction.amount;
    transactionDateInput.value = transaction.date;
    transactionNoteInput.value = transaction.note || "";

    if (transaction.type === "income") {
        typeIncomeInput.checked = true;
    } else {
        typeExpenseInput.checked = true;
    }

    updateCategoryOptions(transaction.type, transaction.category);

    formTitle.textContent = "Редактировать операцию";
    formDescription.textContent =
        "Измените нужные поля и сохраните результат.";
    submitButton.textContent = "Сохранить изменения";
    cancelEditButton.hidden = false;

    /*
        Прокручиваем страницу к форме.
    */
    transactionForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    transactionNameInput.focus();
}

function deleteTransaction(id) {
    const transaction = transactions.find(function (item) {
        return item.id === id;
    });

    if (!transaction) {
        showToast("Операция уже удалена или не найдена.");
        return;
    }

    /*
        Для удаления одной операции используется стандартное
        окно подтверждения браузера.
    */
    const confirmed = window.confirm(
        `Удалить операцию «${transaction.name}» на сумму ` +
        `${formatMoney(transaction.amount)}?`
    );

    if (!confirmed) {
        return;
    }

    transactions = transactions.filter(function (item) {
        return item.id !== id;
    });

    /*
        Если удаляем редактируемую операцию — очищаем форму.
    */
    if (editIdInput.value === id) {
        resetForm();
    }

    saveTransactions();
    updateCategoryFilter();
    renderAll();
    showToast("Операция удалена.");
}

function resetForm() {
    transactionForm.reset();

    editIdInput.value = "";
    typeExpenseInput.checked = true;
    transactionDateInput.value = getTodayString();

    updateCategoryOptions("expense");

    formTitle.textContent = "Добавить операцию";
    formDescription.textContent =
        "Заполните поля и нажмите «Добавить».";
    submitButton.textContent = "Добавить операцию";
    cancelEditButton.hidden = true;
}

function getSelectedTransactionType() {
    return typeIncomeInput.checked ? "income" : "expense";
}

/* =========================================================
   7. ВЫВОД ВСЕХ ДАННЫХ
   ========================================================= */

function renderAll() {
    const filteredTransactions = getFilteredTransactions();

    renderSummary(filteredTransactions);
    renderTransactions(filteredTransactions);
    renderCategoryChart(filteredTransactions);
    renderGoal();
}

/* =========================================================
   8. ФИЛЬТРАЦИЯ
   ========================================================= */

function getFilteredTransactions() {
    const searchValue = searchInput.value.trim().toLowerCase();
    const selectedType = typeFilter.value;
    const selectedCategory = categoryFilter.value;
    const selectedPeriod = periodFilter.value;

    return transactions
        .filter(function (transaction) {
            /*
                Поиск по названию, категории и комментарию.
            */
            const searchableText = [
                transaction.name,
                transaction.category,
                transaction.note || ""
            ]
                .join(" ")
                .toLowerCase();

            const matchesSearch =
                !searchValue || searchableText.includes(searchValue);

            const matchesType =
                selectedType === "all" ||
                transaction.type === selectedType;

            const matchesCategory =
                selectedCategory === "all" ||
                transaction.category === selectedCategory;

            const matchesPeriod =
                isTransactionInPeriod(
                    transaction.date,
                    selectedPeriod
                );

            return (
                matchesSearch &&
                matchesType &&
                matchesCategory &&
                matchesPeriod
            );
        })
        .sort(function (a, b) {
            /*
                Сначала сортируем по дате, затем — по времени создания.
            */
            const dateDifference =
                new Date(b.date + "T00:00:00") -
                new Date(a.date + "T00:00:00");

            if (dateDifference !== 0) {
                return dateDifference;
            }

            return (b.createdAt || 0) - (a.createdAt || 0);
        });
}

function isTransactionInPeriod(dateString, period) {
    if (period === "all") {
        return true;
    }

    const transactionDate = new Date(dateString + "T00:00:00");
    const today = new Date();

    const transactionYear = transactionDate.getFullYear();
    const transactionMonth = transactionDate.getMonth();

    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    if (period === "currentMonth") {
        return (
            transactionYear === currentYear &&
            transactionMonth === currentMonth
        );
    }

    if (period === "previousMonth") {
        const previousMonthDate = new Date(
            currentYear,
            currentMonth - 1,
            1
        );

        return (
            transactionYear === previousMonthDate.getFullYear() &&
            transactionMonth === previousMonthDate.getMonth()
        );
    }

    if (period === "currentYear") {
        return transactionYear === currentYear;
    }

    return true;
}

/* =========================================================
   9. СВОДНЫЕ ПОКАЗАТЕЛИ
   ========================================================= */

function renderSummary(items) {
    const totalIncome = sumByType(items, "income");
    const totalExpense = sumByType(items, "expense");
    const balance = totalIncome - totalExpense;

    /*
        Доля сбережений:
        (остаток / доходы) × 100.

        Если доходов нет, показываем 0%.
        При отрицательном остатке процент может быть отрицательным.
    */
    const savingRate =
        totalIncome > 0
            ? (balance / totalIncome) * 100
            : 0;

    totalIncomeElement.textContent = formatMoney(totalIncome);
    totalExpenseElement.textContent = formatMoney(totalExpense);
    totalBalanceElement.textContent = formatMoney(balance);
    savingRateElement.textContent = formatPercent(savingRate);

    totalBalanceElement.classList.remove(
        "value-positive",
        "value-negative"
    );

    savingRateElement.classList.remove(
        "value-positive",
        "value-negative"
    );

    if (balance > 0) {
        totalBalanceElement.classList.add("value-positive");
        balanceNoteElement.textContent =
            "Бюджет находится в плюсе";
    } else if (balance < 0) {
        totalBalanceElement.classList.add("value-negative");
        balanceNoteElement.textContent =
            "Расходы превышают доходы";
    } else {
        balanceNoteElement.textContent =
            "Доходы равны расходам";
    }

    if (savingRate > 0) {
        savingRateElement.classList.add("value-positive");
    } else if (savingRate < 0) {
        savingRateElement.classList.add("value-negative");
    }
}

function sumByType(items, type) {
    return items
        .filter(function (item) {
            return item.type === type;
        })
        .reduce(function (sum, item) {
            return sum + Number(item.amount || 0);
        }, 0);
}

/* =========================================================
   10. ТАБЛИЦА ОПЕРАЦИЙ
   ========================================================= */

function renderTransactions(items) {
    transactionsBody.innerHTML = "";

    operationsCount.textContent =
        `Показано операций: ${items.length} из ${transactions.length}`;

    if (items.length === 0) {
        emptyState.style.display = "block";
        return;
    }

    emptyState.style.display = "none";

    items.forEach(function (transaction) {
        const row = document.createElement("tr");

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDate(transaction.date);

        const operationCell = document.createElement("td");

        const nameElement = document.createElement("div");
        nameElement.className = "transaction-name";
        nameElement.textContent = transaction.name;

        operationCell.appendChild(nameElement);

        if (transaction.note) {
            const noteElement = document.createElement("div");
            noteElement.className = "transaction-note";
            noteElement.textContent = transaction.note;
            operationCell.appendChild(noteElement);
        }

        const categoryCell = document.createElement("td");
        categoryCell.textContent = transaction.category;

        const typeCell = document.createElement("td");
        const typeBadge = document.createElement("span");

        if (transaction.type === "income") {
            typeBadge.className = "badge badge-income";
            typeBadge.textContent = "Доход";
        } else {
            typeBadge.className = "badge badge-expense";
            typeBadge.textContent = "Расход";
        }

        typeCell.appendChild(typeBadge);

        const amountCell = document.createElement("td");
        amountCell.className = "amount";

        if (transaction.type === "income") {
            amountCell.classList.add("value-income");
            amountCell.textContent =
                `+${formatMoney(transaction.amount)}`;
        } else {
            amountCell.classList.add("value-expense");
            amountCell.textContent =
                `−${formatMoney(transaction.amount)}`;
        }

        const actionsCell = document.createElement("td");
        const actionsWrapper = document.createElement("div");
        actionsWrapper.className = "table-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "icon-button";
        editButton.textContent = "✏️";
        editButton.title = "Редактировать";
        editButton.setAttribute(
            "aria-label",
            `Редактировать: ${transaction.name}`
        );

        editButton.addEventListener("click", function () {
            startEditingTransaction(transaction.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "icon-button";
        deleteButton.textContent = "🗑️";
        deleteButton.title = "Удалить";
        deleteButton.setAttribute(
            "aria-label",
            `Удалить: ${transaction.name}`
        );

        deleteButton.addEventListener("click", function () {
            deleteTransaction(transaction.id);
        });

        actionsWrapper.append(editButton, deleteButton);
        actionsCell.appendChild(actionsWrapper);

        row.append(
            dateCell,
            operationCell,
            categoryCell,
            typeCell,
            amountCell,
            actionsCell
        );

        transactionsBody.appendChild(row);
    });
}

/* =========================================================
   11. ДИАГРАММА РАСХОДОВ
   ========================================================= */

function renderCategoryChart(items) {
    const expenseItems = items.filter(function (item) {
        return item.type === "expense";
    });

    if (expenseItems.length === 0) {
        categoryChart.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📊</div>
                Нет расходов, соответствующих текущим фильтрам.
            </div>
        `;
        return;
    }

    /*
        Собираем расходы по категориям.
    */
    const totalsByCategory = {};

    expenseItems.forEach(function (item) {
        if (!totalsByCategory[item.category]) {
            totalsByCategory[item.category] = 0;
        }

        totalsByCategory[item.category] += Number(item.amount);
    });

    /*
        Преобразуем объект в массив и сортируем от большей суммы
        к меньшей.
    */
    const categoryEntries = Object.entries(totalsByCategory)
        .sort(function (a, b) {
            return b[1] - a[1];
        });

    const maximumAmount = categoryEntries[0][1];

    categoryChart.innerHTML = "";

    categoryEntries.forEach(function (entry, index) {
        const categoryName = entry[0];
        const amount = entry[1];
        const width =
            maximumAmount > 0
                ? (amount / maximumAmount) * 100
                : 0;

        const row = document.createElement("div");
        row.className = "category-row";

        const info = document.createElement("div");
        info.className = "category-info";

        const name = document.createElement("span");
        name.className = "category-name";
        name.textContent = categoryName;

        const amountElement = document.createElement("span");
        amountElement.className = "category-amount";
        amountElement.textContent = formatMoney(amount);

        info.append(name, amountElement);

        const track = document.createElement("div");
        track.className = "category-track";

        const fill = document.createElement("div");
        fill.className = "category-fill";
        fill.style.width = `${Math.min(width, 100)}%`;
        fill.style.background =
            CHART_COLORS[index % CHART_COLORS.length];

        track.appendChild(fill);
        row.append(info, track);
        categoryChart.appendChild(row);
    });
}

/* =========================================================
   12. КАТЕГОРИИ
   ========================================================= */

function updateCategoryOptions(type, selectedCategory = "") {
    transactionCategorySelect.innerHTML = "";

    CATEGORIES[type].forEach(function (category) {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;

        if (category === selectedCategory) {
            option.selected = true;
        }

        transactionCategorySelect.appendChild(option);
    });
}

function updateCategoryFilter() {
    const currentValue = categoryFilter.value || "all";

    /*
        Берём категории из существующих операций.
        Так пользователь сможет отфильтровать даже старую категорию,
        если позже изменит список CATEGORIES в коде.
    */
    const existingCategories = Array.from(
        new Set(
            transactions.map(function (transaction) {
                return transaction.category;
            })
        )
    ).sort(function (a, b) {
        return a.localeCompare(b, "ru");
    });

    categoryFilter.innerHTML =
        '<option value="all">Все категории</option>';

    existingCategories.forEach(function (category) {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        categoryFilter.appendChild(option);
    });

    /*
        Восстанавливаем выбранный фильтр, если категория ещё есть.
    */
    const optionExists = Array.from(categoryFilter.options)
        .some(function (option) {
            return option.value === currentValue;
        });

    categoryFilter.value = optionExists ? currentValue : "all";
}

/* =========================================================
   13. ЦЕЛЬ НАКОПЛЕНИЙ
   ========================================================= */

function saveGoal() {
    const goalAmount =
        parseNonNegativeNumber(goalAmountInput.value);

    const savedAmount =
        parseNonNegativeNumber(savedAmountInput.value);

    if (goalAmount === null || savedAmount === null) {
        showToast("Введите корректные суммы цели.");
        return;
    }

    if (goalAmount === 0 && savedAmount > 0) {
        showToast("Сумма цели должна быть больше нуля.");
        goalAmountInput.focus();
        return;
    }

    savingGoal = {
        goalAmount,
        savedAmount
    };

    localStorage.setItem(
        STORAGE_KEYS.goal,
        JSON.stringify(savingGoal)
    );

    renderGoal();
    showToast("Цель накоплений сохранена.");
}

function renderGoal() {
    const goalAmount = Number(savingGoal.goalAmount || 0);
    const savedAmount = Number(savingGoal.savedAmount || 0);

    if (goalAmount <= 0) {
        goalProgressBar.style.width = "0%";
        goalProgressText.textContent = "Цель пока не задана";
        goalRemainingText.textContent = "";
        goalProgressShell.setAttribute("aria-valuenow", "0");
        return;
    }

    const progress = (savedAmount / goalAmount) * 100;
    const displayedProgress = Math.min(Math.max(progress, 0), 100);
    const remaining = Math.max(goalAmount - savedAmount, 0);

    goalProgressBar.style.width = `${displayedProgress}%`;

    goalProgressText.textContent =
        `${formatMoney(savedAmount)} из ${formatMoney(goalAmount)} ` +
        `(${formatPercent(progress)})`;

    if (savedAmount >= goalAmount) {
        goalRemainingText.textContent = "Цель достигнута! 🎉";
    } else {
        goalRemainingText.textContent =
            `Осталось: ${formatMoney(remaining)}`;
    }

    goalProgressShell.setAttribute(
        "aria-valuenow",
        String(Math.round(displayedProgress))
    );
}

/* =========================================================
   14. ЭКСПОРТ В CSV
   ========================================================= */

function exportToCSV() {
    if (transactions.length === 0) {
        showToast("Нет операций для экспорта.");
        return;
    }

    /*
        Разделитель — точка с запятой.
        Такой формат часто удобнее открывается в русской версии Excel.
    */
    const separator = ";";

    const headers = [
        "Дата",
        "Тип",
        "Название",
        "Категория",
        "Сумма",
        "Комментарий"
    ];

    const rows = transactions
        .slice()
        .sort(function (a, b) {
            return new Date(a.date) - new Date(b.date);
        })
        .map(function (transaction) {
            return [
                transaction.date,
                transaction.type === "income"
                    ? "Доход"
                    : "Расход",
                transaction.name,
                transaction.category,
                Number(transaction.amount).toFixed(2),
                transaction.note || ""
            ];
        });

    const csvContent = [headers, ...rows]
        .map(function (row) {
            return row
                .map(function (value) {
                    return escapeCSVValue(value);
                })
                .join(separator);
        })
        .join("\n");

    /*
        BOM \uFEFF помогает Excel правильно распознавать кириллицу.
    */
    const blob = new Blob(
        ["\uFEFF" + csvContent],
        {
            type: "text/csv;charset=utf-8;"
        }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
        `семейный-бюджет-${getTodayString()}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast("CSV-файл подготовлен.");
}

function escapeCSVValue(value) {
    const stringValue = String(value ?? "");

    /*
        Кавычки внутри значения удваиваются.
        Затем всё значение оборачивается в кавычки.
    */
    return `"${stringValue.replace(/"/g, '""')}"`;
}

/* =========================================================
   16. УДАЛЕНИЕ ВСЕХ ДАННЫХ
   ========================================================= */

function openResetModal() {
    resetModal.classList.add("open");
    closeResetModalButton.focus();
}

function closeResetModal() {
    resetModal.classList.remove("open");
    openResetModalButton.focus();
}

function resetAllData() {
    transactions = [];

    savingGoal = {
        goalAmount: 0,
        savedAmount: 0
    };

    localStorage.removeItem(STORAGE_KEYS.transactions);
    localStorage.removeItem(STORAGE_KEYS.goal);

    goalAmountInput.value = "";
    savedAmountInput.value = "";

    searchInput.value = "";
    typeFilter.value = "all";
    periodFilter.value = "all";

    updateCategoryFilter();
    categoryFilter.value = "all";

    resetForm();
    closeResetModal();
    renderAll();

    showToast("Все данные удалены.");
}

/* =========================================================
   17. LOCALSTORAGE
   ========================================================= */

function loadTransactions() {
    try {
        const savedData =
            localStorage.getItem(STORAGE_KEYS.transactions);

        if (!savedData) {
            return [];
        }

        const parsedData = JSON.parse(savedData);

        if (!Array.isArray(parsedData)) {
            return [];
        }

        /*
            Оставляем только записи, похожие на операции.
            Это защищает приложение от повреждённых данных.
        */
        return parsedData.filter(function (item) {
            return (
                item &&
                typeof item.id === "string" &&
                (item.type === "income" ||
                    item.type === "expense") &&
                typeof item.name === "string" &&
                Number.isFinite(Number(item.amount)) &&
                typeof item.date === "string"
            );
        });
    } catch (error) {
        console.error(
            "Ошибка чтения операций из LocalStorage:",
            error
        );

        return [];
    }
}

function saveTransactions() {
    try {
        localStorage.setItem(
            STORAGE_KEYS.transactions,
            JSON.stringify(transactions)
        );
    } catch (error) {
        console.error(
            "Ошибка сохранения операций:",
            error
        );

        showToast(
            "Не удалось сохранить данные. Возможно, хранилище браузера заполнено."
        );
    }
}

function loadGoal() {
    try {
        const savedGoal =
            localStorage.getItem(STORAGE_KEYS.goal);

        if (!savedGoal) {
            return {
                goalAmount: 0,
                savedAmount: 0
            };
        }

        const parsedGoal = JSON.parse(savedGoal);

        return {
            goalAmount:
                Number(parsedGoal.goalAmount) || 0,
            savedAmount:
                Number(parsedGoal.savedAmount) || 0
        };
    } catch (error) {
        console.error(
            "Ошибка чтения цели накоплений:",
            error
        );

        return {
            goalAmount: 0,
            savedAmount: 0
        };
    }
}

/* =========================================================
   18. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
   ========================================================= */

function createId() {
    /*
        crypto.randomUUID поддерживается современными браузерами.
        Для старых браузеров предусмотрен запасной вариант.
    */
    if (
        window.crypto &&
        typeof window.crypto.randomUUID === "function"
    ) {
        return window.crypto.randomUUID();
    }

    return (
        Date.now().toString(36) +
        Math.random().toString(36).slice(2)
    );
}

function getTodayString() {
    /*
        Формируем дату в локальном часовом поясе,
        чтобы избежать смещения на предыдущий день.
    */
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    const date = new Date(dateString + "T00:00:00");

    if (Number.isNaN(date.getTime())) {
        return dateString;
    }

    return new Intl.DateTimeFormat("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    }).format(date);
}

function formatMoney(value) {
    const number = Number(value);

    return new Intl.NumberFormat(
        CURRENCY_SETTINGS.locale,
        {
            style: "currency",
            currency: CURRENCY_SETTINGS.currency,
            maximumFractionDigits:
                Number.isInteger(number) ? 0 : 2
        }
    ).format(Number.isFinite(number) ? number : 0);
}

function formatPercent(value) {
    const number = Number(value);

    return new Intl.NumberFormat("ru-RU", {
        maximumFractionDigits: 1,
        minimumFractionDigits: 0
    }).format(Number.isFinite(number) ? number : 0) + "%";
}

function parsePositiveNumber(value) {
    /*
        Заменяем запятую на точку, чтобы пользователь мог
        ввести 1250,50 вместо 1250.50.
    */
    const normalizedValue =
        String(value).trim().replace(",", ".");

    const number = Number(normalizedValue);

    if (!Number.isFinite(number) || number <= 0) {
        return null;
    }

    return Math.round(number * 100) / 100;
}

function parseNonNegativeNumber(value) {
    if (String(value).trim() === "") {
        return 0;
    }

    const normalizedValue =
        String(value).trim().replace(",", ".");

    const number = Number(normalizedValue);

    if (!Number.isFinite(number) || number < 0) {
        return null;
    }

    return Math.round(number * 100) / 100;
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    if (toastTimer) {
        clearTimeout(toastTimer);
    }

    toastTimer = setTimeout(function () {
        toast.classList.remove("show");
    }, 2800);
}