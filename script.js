class StationerySystem {
    constructor() {
        this.init();
        this.bindEvents();
        this.loadData();
        this.updateUI();
    }

    init() {
        // Инициализация данных в localStorage, если их нет
        if (!localStorage.getItem('stationeryItems')) {
            localStorage.setItem('stationeryItems', JSON.stringify([]));
        }
        if (!localStorage.getItem('stationeryHistory')) {
            localStorage.setItem('stationeryHistory', JSON.stringify([]));
        }
        
        // Пример начальных данных (если пусто)
        if (JSON.parse(localStorage.getItem('stationeryItems')).length === 0) {
            this.loadSampleData();
        }
    }

    bindEvents() {
        // Форма добавления
        document.getElementById('add-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addItem();
        });

        // Форма списания
        document.getElementById('use-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.useItem();
        });

        // Контролы количества
        document.getElementById('decrease-qty').addEventListener('click', () => {
            const input = document.getElementById('use-quantity');
            if (input.value > 1) input.value = parseInt(input.value) - 1;
        });

        document.getElementById('increase-qty').addEventListener('click', () => {
            const input = document.getElementById('use-quantity');
            input.value = parseInt(input.value) + 1;
        });

        document.getElementById('use-half').addEventListener('click', () => {
            const itemId = document.getElementById('use-item').value;
            const items = this.getItems();
            const item = items.find(i => i.id == itemId);
            if (item) {
                document.getElementById('use-quantity').value = Math.floor(item.quantity / 2);
            }
        });

        document.getElementById('use-all').addEventListener('click', () => {
            const itemId = document.getElementById('use-item').value;
            const items = this.getItems();
            const item = items.find(i => i.id == itemId);
            if (item) {
                document.getElementById('use-quantity').value = item.quantity;
            }
        });

        // Изменение выбранного материала в форме списания
        document.getElementById('use-item').addEventListener('change', (e) => {
            this.updateStockInfo(e.target.value);
        });

        // Фильтры и поиск
        document.getElementById('search-items').addEventListener('input', () => {
            this.updateInventory();
        });

        document.getElementById('filter-category').addEventListener('change', () => {
            this.updateInventory();
        });

        document.getElementById('filter-stock').addEventListener('change', () => {
            this.updateInventory();
        });

        // Кнопки действий
        document.getElementById('refresh-btn').addEventListener('click', () => {
            this.updateUI();
            this.showNotification('Данные обновлены', 'success');
        });

        document.getElementById('export-btn').addEventListener('click', () => {
            this.exportToCSV();
        });

        document.getElementById('clear-data').addEventListener('click', () => {
            this.showConfirmModal('Очистить все данные?', 'Все данные будут удалены без возможности восстановления.', () => {
                localStorage.clear();
                this.init();
                this.updateUI();
                this.showNotification('Все данные очищены', 'info');
            });
        });

        document.getElementById('sample-data').addEventListener('click', () => {
            this.loadSampleData();
            this.updateUI();
            this.showNotification('Загружены примеры данных', 'success');
        });

        // Кнопки навигации
        document.getElementById('about-btn').addEventListener('click', () => {
            this.showModal('about-modal');
        });

        document.getElementById('program-btn').addEventListener('click', () => {
            this.showModal('program-modal');
        });

        document.getElementById('help-btn').addEventListener('click', () => {
            this.showModal('help-modal');
        });

        // Модальное окно подтверждения
        document.getElementById('modal-cancel').addEventListener('click', () => {
            this.hideAllModals();
        });

        // Закрытие модальных окон
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => {
                this.hideAllModals();
            });
        });

        // Закрытие при клике вне модального окна
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideAllModals();
                }
            });
        });

        // Закрытие модальных окон клавишей ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideAllModals();
            }
        });
    }

    // Получить все материалы
    getItems() {
        return JSON.parse(localStorage.getItem('stationeryItems')) || [];
    }

    // Сохранить материалы
    saveItems(items) {
        localStorage.setItem('stationeryItems', JSON.stringify(items));
    }

    // Получить историю
    getHistory() {
        return JSON.parse(localStorage.getItem('stationeryHistory')) || [];
    }

    // Сохранить историю
    saveHistory(history) {
        localStorage.setItem('stationeryHistory', JSON.stringify(history));
    }

    // Добавить/пополнить материал
    addItem() {
        const name = document.getElementById('item-name').value.trim();
        const category = document.getElementById('item-category').value;
        const quantity = parseInt(document.getElementById('item-quantity').value);
        const unit = document.getElementById('item-unit').value;
        const minQuantity = parseInt(document.getElementById('min-quantity').value);
        const supplier = document.getElementById('supplier').value.trim();

        if (!name || !category || !quantity) {
            this.showNotification('Заполните обязательные поля', 'error');
            return;
        }

        const items = this.getItems();
        let item = items.find(i => i.name.toLowerCase() === name.toLowerCase() && i.category === category);

        if (item) {
            // Обновляем существующий
            item.quantity += quantity;
            item.minQuantity = minQuantity;
        } else {
            // Создаем новый
            item = {
                id: Date.now(),
                name,
                category,
                quantity,
                unit,
                minQuantity,
                supplier: supplier || 'Не указан',
                createdAt: new Date().toISOString()
            };
            items.push(item);
        }

        this.saveItems(items);

        // Добавляем в историю
        const history = this.getHistory();
        history.unshift({
            type: 'income',
            itemName: name,
            quantity,
            date: new Date().toISOString(),
            supplier,
            details: `Пополнение: ${quantity} ${unit}`
        });
        this.saveHistory(history);

        // Очищаем форму
        document.getElementById('add-form').reset();
        document.getElementById('item-quantity').value = 1;
        document.getElementById('min-quantity').value = 10;

        // Обновляем UI
        this.updateUI();
        this.showNotification(`Добавлено: ${name} (${quantity} ${unit})`, 'success');
    }

    // Списать/выдать материал
    useItem() {
        const itemId = document.getElementById('use-item').value;
        const quantity = parseInt(document.getElementById('use-quantity').value);
        const recipient = document.getElementById('recipient').value.trim();
        const department = document.getElementById('department').value;
        const reason = document.getElementById('reason').value.trim();

        if (!itemId || !quantity || !recipient || !department) {
            this.showNotification('Заполните обязательные поля', 'error');
            return;
        }

        const items = this.getItems();
        const item = items.find(i => i.id == itemId);

        if (!item) {
            this.showNotification('Материал не найден', 'error');
            return;
        }

        if (item.quantity < quantity) {
            this.showNotification(`Недостаточно материала. Доступно: ${item.quantity}`, 'error');
            return;
        }

        // Списание
        item.quantity -= quantity;

        // Сохраняем изменения
        this.saveItems(items);

        // Добавляем в историю
        const history = this.getHistory();
        history.unshift({
            type: 'outcome',
            itemName: item.name,
            quantity,
            date: new Date().toISOString(),
            recipient,
            department,
            reason,
            details: `Выдано ${recipient} (${department}): ${quantity} ${item.unit}`
        });
        this.saveHistory(history);

        // Очищаем форму
        document.getElementById('use-form').reset();
        document.getElementById('use-quantity').value = 1;

        // Обновляем UI
        this.updateUI();
        this.showNotification(`Списано: ${item.name} (${quantity} ${item.unit})`, 'success');
    }

    // Обновить информацию о запасе
    updateStockInfo(itemId) {
        if (!itemId) return;

        const items = this.getItems();
        const item = items.find(i => i.id == itemId);
        
        if (item) {
            document.getElementById('available-stock').textContent = `${item.quantity} ${item.unit}`;
            
            const warning = document.getElementById('stock-warning');
            if (item.quantity <= item.minQuantity) {
                warning.style.display = 'inline';
            } else {
                warning.style.display = 'none';
            }
        }
    }

    // Обновить выпадающий список материалов
    updateItemSelect() {
        const select = document.getElementById('use-item');
        const items = this.getItems();
        
        // Сохраняем текущее значение
        const currentValue = select.value;
        
        // Очищаем и добавляем опции
        select.innerHTML = '<option value="">Выберите материал</option>';
        
        items.forEach(item => {
            const option = document.createElement('option');
            option.value = item.id;
            option.textContent = `${item.name} (${item.quantity} ${item.unit})`;
            option.dataset.quantity = item.quantity;
            select.appendChild(option);
        });
        
        // Восстанавливаем выбранное значение, если возможно
        if (currentValue && items.some(i => i.id == currentValue)) {
            select.value = currentValue;
            this.updateStockInfo(currentValue);
        }
    }

    // Обновить инвентарь
    updateInventory() {
        const container = document.getElementById('categories-container');
        const searchTerm = document.getElementById('search-items').value.toLowerCase();
        const filterCategory = document.getElementById('filter-category').value;
        const filterStock = document.getElementById('filter-stock').value;
        
        const items = this.getItems();
        
        // Фильтрация
        let filteredItems = items.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(searchTerm);
            const matchesCategory = !filterCategory || item.category === filterCategory;
            
            let matchesStock = true;
            if (filterStock === 'low') {
                matchesStock = item.quantity <= item.minQuantity;
            } else if (filterStock === 'normal') {
                matchesStock = item.quantity > item.minQuantity && item.quantity > 0;
            } else if (filterStock === 'out') {
                matchesStock = item.quantity === 0;
            }
            
            return matchesSearch && matchesCategory && matchesStock;
        });
        
        // Группировка по категориям
        const categories = {};
        filteredItems.forEach(item => {
            if (!categories[item.category]) {
                categories[item.category] = [];
            }
            categories[item.category].push(item);
        });
        
        // Отрисовка
        if (Object.keys(categories).length === 0) {
            container.innerHTML = '<div class="history-empty">Нет материалов, соответствующих фильтрам</div>';
            return;
        }
        
        let html = '';
        for (const [categoryName, categoryItems] of Object.entries(categories)) {
            html += `
                <div class="category">
                    <div class="category-header">
                        <span>${categoryName} (${categoryItems.length})</span>
                        <i class="fas fa-chevron-down"></i>
                    </div>
                    <div class="category-items">
            `;
            
            categoryItems.sort((a, b) => b.quantity - a.quantity).forEach(item => {
                let stockClass = 'normal-stock';
                if (item.quantity === 0) {
                    stockClass = 'out-of-stock';
                } else if (item.quantity <= item.minQuantity) {
                    stockClass = 'low-stock';
                }
                
                html += `
                    <div class="item-row">
                        <div class="item-info">
                            <span class="item-name">${item.name}</span>
                            <span class="item-unit">(${item.unit})</span>
                        </div>
                        <div class="item-quantity ${stockClass}">
                            ${item.quantity} ${item.unit}
                            ${item.quantity <= item.minQuantity ? '<i class="fas fa-exclamation-triangle"></i>' : ''}
                        </div>
                    </div>
                `;
            });
            
            html += `
                    </div>
                </div>
            `;
        }
        
        container.innerHTML = html;
        
        // Добавляем обработчики для сворачивания/разворачивания категорий
        document.querySelectorAll('.category-header').forEach(header => {
            header.addEventListener('click', () => {
                const items = header.nextElementSibling;
                const icon = header.querySelector('i');
                
                if (items.style.display === 'none') {
                    items.style.display = 'block';
                    icon.className = 'fas fa-chevron-down';
                } else {
                    items.style.display = 'none';
                    icon.className = 'fas fa-chevron-right';
                }
            });
        });
    }

    // Обновить историю операций
    updateHistory() {
        const container = document.getElementById('history-list');
        const history = this.getHistory().slice(0, 10); // Последние 10 записей
        
        if (history.length === 0) {
            container.innerHTML = '<div class="history-empty">Операций пока нет</div>';
            return;
        }
        
        let html = '';
        history.forEach(record => {
            const date = new Date(record.date).toLocaleString('ru-RU');
            const typeClass = record.type === 'income' ? 'history-income' : 'history-outcome';
            const typeIcon = record.type === 'income' ? 'fa-plus-circle' : 'fa-minus-circle';
            const typeText = record.type === 'income' ? 'Пополнение' : 'Выдача';
            
            html += `
                <div class="history-item ${typeClass}">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong><i class="fas ${typeIcon}"></i> ${typeText}: ${record.itemName}</strong><br>
                            <small>${record.details || ''}</small>
                        </div>
                        <div style="text-align: right;">
                            <span style="font-weight: bold;">${record.quantity} шт</span><br>
                            <small style="color: #7f8c8d;">${date}</small>
                        </div>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }

    // Обновить статистику
    updateStats() {
        const items = this.getItems();
        const history = this.getHistory();
        
        // Всего позиций
        document.getElementById('total-items').textContent = items.length;
        
        // Низкий запас
        const lowStockCount = items.filter(item => item.quantity <= item.minQuantity && item.quantity > 0).length;
        document.getElementById('low-stock').textContent = lowStockCount;
        
        // Всего операций
        document.getElementById('total-transactions').textContent = history.length;
    }

    // Полное обновление UI
    updateUI() {
        this.updateItemSelect();
        this.updateInventory();
        this.updateHistory();
        this.updateStats();
    }

    // Загрузить данные из примера
    loadSampleData() {
        const sampleItems = [
            {
                id: 1,
                name: "Бумага А4",
                category: "Бумага",
                quantity: 8,
                unit: "пачка",
                minQuantity: 5,
                supplier: "ОфисМаркет"
            },
            {
                id: 2,
                name: "Ручка шариковая",
                category: "Письменные принадлежности",
                quantity: 45,
                unit: "шт",
                minQuantity: 50,
                supplier: "КанцТорг"
            },
            {
                id: 3,
                name: "Простой карандаш",
                category: "Письменные принадлежности",
                quantity: 25,
                unit: "шт",
                minQuantity: 30,
                supplier: "КанцТорг"
            },
            {
                id: 4,
                name: "Скрепки",
                category: "Канцелярские мелочи",
                quantity: 12,
                unit: "коробка",
                minQuantity: 10,
                supplier: "ОфисМаркет"
            },
            {
                id: 5,
                name: "Папка-скоросшиватель",
                category: "Папки",
                quantity: 22,
                unit: "шт",
                minQuantity: 20,
                supplier: "Бумажный мир"
            },
            {
                id: 6,
                name: "Стикеры",
                category: "Канцелярские мелочи",
                quantity: 18,
                unit: "блок",
                minQuantity: 15,
                supplier: "ОфисМаркет"
            },
            {
                id: 7,
                name: "Блокнот А5",
                category: "Блокноты",
                quantity: 35,
                unit: "шт",
                minQuantity: 25,
                supplier: "Бумажный мир"
            }
        ];

        const sampleHistory = [
            {
                type: "income",
                itemName: "Бумага А4",
                quantity: 10,
                date: new Date(Date.now() - 86400000 * 2).toISOString(),
                supplier: "ОфисМаркет",
                details: "Пополнение: 10 пачка"
            },
            {
                type: "outcome",
                itemName: "Ручка шариковая",
                quantity: 5,
                date: new Date(Date.now() - 86400000).toISOString(),
                recipient: "Иванов И.И.",
                department: "Бухгалтерия",
                details: "Выдано Иванов И.И. (Бухгалтерия): 5 шт"
            },
            {
                type: "income",
                itemName: "Скрепки",
                quantity: 5,
                date: new Date(Date.now() - 86400000 * 3).toISOString(),
                supplier: "КанцТорг",
                details: "Пополнение: 5 коробка"
            }
        ];

        localStorage.setItem('stationeryItems', JSON.stringify(sampleItems));
        localStorage.setItem('stationeryHistory', JSON.stringify(sampleHistory));
    }

    // Экспорт в CSV
    exportToCSV() {
        const items = this.getItems();
        if (items.length === 0) {
            this.showNotification('Нет данных для экспорта', 'info');
            return;
        }

        const headers = ['Название', 'Категория', 'Количество', 'Единица', 'Мин. запас', 'Поставщик'];
        const csvRows = [
            headers.join(','),
            ...items.map(item => [
                `"${item.name}"`,
                `"${item.category}"`,
                item.quantity,
                `"${item.unit}"`,
                item.minQuantity,
                `"${item.supplier}"`
            ].join(','))
        ];

        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        
        a.href = url;
        a.download = `канцелярия_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        this.showNotification('Данные экспортированы в CSV', 'success');
    }

    // Показать уведомление
    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        const text = document.getElementById('notification-text');
        
        text.textContent = message;
        notification.style.background = type === 'error' ? '#e74c3c' : 
                                       type === 'success' ? '#27ae60' : 
                                       type === 'warning' ? '#f39c12' : '#2c3e50';
        
        notification.style.display = 'block';
        
        setTimeout(() => {
            notification.style.display = 'none';
        }, 3000);
    }

    // Показать модальное окно подтверждения
    showConfirmModal(title, message, onConfirm) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-message').textContent = message;
        document.getElementById('confirm-modal').style.display = 'flex';
        
        const confirmBtn = document.getElementById('modal-confirm');
        const newConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
        
        newConfirmBtn.addEventListener('click', () => {
            onConfirm();
            this.hideAllModals();
        });
    }

    // Показать модальное окно
    showModal(modalId) {
        this.hideAllModals();
        document.getElementById(modalId).style.display = 'flex';
    }

    // Скрыть все модальные окна
    hideAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
    }

    // Загрузка данных при старте
    loadData() {
        this.updateUI();
    }
}

// Инициализация системы при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.stationerySystem = new StationerySystem();
});