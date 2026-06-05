// Современная админ-панель с полным функционалом

class AdminPanelModern {
    constructor() {
        this.currentSection = 'dashboard';
        this.editingId = null;
        this.editingType = null;
        this.uploadedImageUrl = null;
        this.currentProductImage = null;
        this.ordersCache = [];
        this.usersCache = [];
        this.init();
    }

    async init() {
        // Проверяем права администратора
        if (!authManager.isAdmin()) {
            window.location.href = 'admin-login.html';
            return;
        }

        this.showMessage('Админ авторизован', 'success');
        this.setupNavigation();
        await this.loadDashboard();
        this.setupEventListeners();
    }

    setupNavigation() {
        const navItems = document.querySelectorAll('.admin-nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.showSection(section);
                
                navItems.forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');
            });
        });
    }

    showSection(section) {
        this.currentSection = section;
        
        document.querySelectorAll('.admin-section').forEach(sec => {
            sec.classList.remove('active');
        });
        
        let sectionEl = document.getElementById(section);
        if (sectionEl) {
            sectionEl.classList.add('active');
        }

        // Загружаем данные для секции
        switch(section) {
            case 'products': this.loadProducts(); break;
            case 'categories': this.loadCategories(); break;
            case 'collections': this.loadCollections(); break;
            case 'users': this.loadUsers(); break;
            case 'orders': this.loadOrders(); break;
        }
    }

    async loadDashboard() {
        try {
            const response = await fetch('/api/admin/stats', {
                headers: authManager.getAuthHeaders()
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            const stats = data.stats || data;
            
            document.getElementById('totalUsers').textContent = stats.totalUsers || 0;
            document.getElementById('totalProducts').textContent = stats.totalProducts || 0;
            document.getElementById('totalCategories').textContent = stats.totalCategories || 0;
            document.getElementById('totalCollections').textContent = stats.totalCollections || 0;
            document.getElementById('totalOrders').textContent = stats.totalOrders || 0;
            document.getElementById('pendingOrders').textContent = `В ожидании: ${stats.pendingOrders || 0}`;
            document.getElementById('totalRevenue').textContent = (stats.totalRevenue || 0) + ' ₽';

            await this.loadRecentOrders();
        } catch (error) {
            console.error('Ошибка загрузки дашборда:', error);
            document.getElementById('totalUsers').textContent = '—';
            document.getElementById('totalProducts').textContent = '—';
            document.getElementById('totalCategories').textContent = '—';
            document.getElementById('totalCollections').textContent = '—';
            document.getElementById('totalOrders').textContent = '—';
            document.getElementById('pendingOrders').textContent = 'В ожидании: —';
            document.getElementById('totalRevenue').textContent = '—';
            document.getElementById('recentOrders').innerHTML = '<div class="admin-empty"><div class="empty-icon">⚠️</div><div class="empty-text">Не удалось загрузить последние заказы</div></div>';
        }
    }

    async loadRecentOrders() {
        try {
            const response = await fetch('/api/admin/orders', {
                headers: authManager.getAuthHeaders()
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            const orders = (data.orders || []).slice(0, 5);
            this.displayRecentOrders(orders);
        } catch (error) {
            console.error('Ошибка загрузки последних заказов:', error);
            document.getElementById('recentOrders').innerHTML = '<div class="admin-empty"><div class="empty-icon">⚠️</div><div class="empty-text">Не удалось загрузить последние заказы</div></div>';
        }
    }

    displayRecentOrders(orders) {
        const container = document.getElementById('recentOrders');
        if (!container) return;

        if (orders.length === 0) {
            container.innerHTML = '<div class="admin-empty"><div class="empty-icon">📦</div><div class="empty-text">Нет последних заказов</div></div>';
            return;
        }

        container.innerHTML = orders.map(order => {
            const fullName = `${order.first_name || ''} ${order.last_name || ''}`.trim();
            const customerLabel = order.customer_name || fullName || 'Гость';
            return `
                <div class="table-row">
                    <div>#${order.id}</div>
                    <div>${customerLabel}</div>
                    <div>${order.total_amount} ₽</div>
                    <div><span class="order-status ${order.status}">${this.orderStatusLabel(order.status)}</span></div>
                    <div>${new Date(order.created_at).toLocaleDateString('ru-RU')}</div>
                    <div></div>
                </div>
            `;
        }).join('');
    }

    async exportOrders() {
        try {
            const response = await fetch('/api/admin/orders', {
                headers: authManager.getAuthHeaders()
            });
            if (!response.ok) throw new Error('Не удалось получить заказы');

            const data = await response.json();
            const orders = data.orders || [];
            if (!orders.length) {
                alert('Нет заказов для экспорта');
                return;
            }

            const csv = [
                ['ID заказа', 'Клиент', 'Сумма', 'Статус', 'Дата']
            ].concat(orders.map(order => [
                order.id,
                `${order.first_name || ''} ${order.last_name || ''}`.trim() || 'Гость',
                `${order.total_amount} ₽`,
                this.orderStatusLabel(order.status),
                new Date(order.created_at).toLocaleString('ru-RU')
            ].map(value => `"${String(value).replace(/"/g, '""')}"`)));

            const csvContent = '\uFEFF' + csv.map(row => row.join(';')).join('\r\n');
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'заказы.csv';
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
        } catch (error) {
            alert('Ошибка экспорта заказов: ' + error.message);
        }
    }

    async viewUser(id) {
        try {
            const response = await fetch('/api/admin/users', {
                headers: authManager.getAuthHeaders()
            });
            if (!response.ok) throw new Error('Не удалось загрузить пользователя');

            const data = await response.json();
            const user = (data.users || []).find(u => u.id === id);
            if (!user) {
                alert('Пользователь не найден');
                return;
            }

            const modal = document.createElement('div');
            modal.className = 'admin-modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>👤 Пользователь #${user.id}</h2>
                        <button class="modal-close-btn" onclick="this.closest('.admin-modal').remove()">✕</button>
                    </div>
                    <div class="modal-body">
                        <p><strong>Имя:</strong> ${user.first_name} ${user.last_name}</p>
                        <p><strong>Email:</strong> ${user.email}</p>
                        <p><strong>Роль:</strong> ${user.role}</p>
                        <p><strong>Зарегистрирован:</strong> ${new Date(user.created_at).toLocaleString('ru-RU')}</p>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-cancel" onclick="this.closest('.admin-modal').remove()">Закрыть</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        } catch (error) {
            alert('Ошибка просмотра пользователя: ' + error.message);
        }
    }

    editOrder(id) {
        const order = this.ordersCache.find(o => o.id === id);
        if (!order) {
            alert('Заказ не найден. Обновите страницу и попробуйте снова.');
            return;
        }

        const statuses = ['pending', 'confirmed', 'production', 'ready', 'shipped', 'delivered', 'cancelled'];
        const options = statuses.map(status => `
            <option value="${status}" ${order.status === status ? 'selected' : ''}>${this.orderStatusLabel(status)}</option>
        `).join('');

        const modal = document.createElement('div');
        modal.className = 'admin-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Изменить статус заказа #${order.id}</h2>
                    <button class="modal-close-btn" onclick="this.closest('.admin-modal').remove()">✕</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label>Статус</label>
                        <select id="orderStatusSelect">${options}</select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-cancel" onclick="this.closest('.admin-modal').remove()">Отмена</button>
                    <button class="btn btn-primary" onclick="adminPanel.saveOrderStatus(${order.id})">Сохранить</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    async saveOrderStatus(id) {
        const select = document.getElementById('orderStatusSelect');
        if (!select) return;
        const status = select.value;

        try {
            const response = await fetch(`/api/admin/orders/${id}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...authManager.getAuthHeaders()
                },
                body: JSON.stringify({ status })
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Ошибка обновления статуса');
            }

            this.showMessage('✅ Статус заказа обновлен', 'success');
            document.querySelector('.admin-modal')?.remove();
            await this.loadOrders();
            await this.loadDashboard();
        } catch (error) {
            alert('Ошибка сохранения статуса заказа: ' + error.message);
        }
    }

    async loadProducts() {
        try {
            const response = await fetch('/api/admin/products', {
                headers: authManager.getAuthHeaders()
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            this.displayProducts(data.products || []);
        } catch (error) {
            console.error('Ошибка загрузки товаров:', error);
            const table = document.getElementById('productsTable');
            if (table) {
                table.innerHTML = `<div class="admin-empty"><div class="empty-icon">⚠️</div><div class="empty-text">Ошибка загрузки товаров</div></div>`;
            }
        }
    }

    displayProducts(products) {
        const table = document.getElementById('productsTable');
        if (!table) return;

        if (products.length === 0) {
            table.innerHTML = '<div class="admin-empty"><div class="empty-icon">📦</div><div class="empty-text">Нет товаров</div></div>';
            return;
        }

        table.innerHTML = products.map(product => `
            <div class="table-row">
                <div><img src="${product.image_url || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23f0f0f0%22 width=%2250%22 height=%2250%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2224%22%3E🛋️%3C/text%3E%3C/svg%3E'}" alt="${product.name}" class="admin-table-img" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23f0f0f0%22 width=%2250%22 height=%2250%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2224%22%3E🛋️%3C/text%3E%3C/svg%3E'"></div>
                <div><strong>${product.name}</strong></div>
                <div>${product.price} ₽</div>
                <div>${product.category_name || '-'}</div>
                <div>${product.is_featured ? '⭐ Featured' : 'Regular'}</div>
                <div class="admin-table-actions">
                    <button class="btn btn-edit btn-small" onclick="adminPanel.editProduct(${product.id})">✏️ Ред.</button>
                    <button class="btn btn-delete btn-small" onclick="adminPanel.deleteProduct(${product.id})">🗑️ Удал.</button>
                </div>
            </div>
        `).join('');
    }

    async autoFillProductImages() {
        try {
            const response = await fetch('/api/admin/products/auto-fill-images', {
                method: 'POST',
                headers: authManager.getAuthHeaders()
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Ошибка автоматического назначения изображений');
            }

            this.showMessage(data.message || 'Изображения назначены', 'success');
            this.loadProducts();
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    }

    async autoUploadProductImages() {
        try {
            const response = await fetch('/api/admin/products/auto-upload-images', {
                method: 'POST',
                headers: authManager.getAuthHeaders()
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Ошибка автоматической загрузки изображений');
            }

            this.showMessage(data.message || 'Изображения загружены', 'success');
            this.loadProducts();
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    }

    async loadCategories() {
        try {
            const response = await fetch('/api/admin/categories', {
                headers: authManager.getAuthHeaders()
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            this.displayCategories(data.categories || []);
        } catch (error) {
            console.error('Ошибка загрузки категорий:', error);
            document.getElementById('categoriesTable').innerHTML = '<div class="admin-empty"><div class="empty-icon">⚠️</div><div class="empty-text">Ошибка загрузки категорий</div></div>';
        }
    }

    displayCategories(categories) {
        const table = document.getElementById('categoriesTable');
        if (!table) return;

        if (categories.length === 0) {
            table.innerHTML = '<div class="admin-empty"><div class="empty-icon">📁</div><div class="empty-text">Нет категорий</div></div>';
            return;
        }

        table.innerHTML = `<div class="table-row categories-row">
                <div><strong>Изображение</strong></div>
                <div><strong>Название</strong></div>
                <div><strong>Описание</strong></div>
                <div><strong>Действия</strong></div>
            </div>` + categories.map(cat => `
            <div class="table-row categories-row">
                <div><img src="${cat.image_url || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23f0f0f0%22 width=%2250%22 height=%2250%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2224%22%3E📁%3C/text%3E%3C/svg%3E'}" alt="${cat.name}" class="admin-table-img" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23f0f0f0%22 width=%2250%22 height=%2250%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2224%22%3E📁%3C/text%3E%3C/svg%3E'"></div>
                <div><strong>${cat.name}</strong></div>
                <div>${cat.description || '-'}</div>
                <div class="admin-table-actions">
                    <button class="btn btn-edit btn-small" onclick="adminPanel.editCategory(${cat.id})">✏️ Редактировать</button>
                    <button class="btn btn-delete btn-small" onclick="adminPanel.deleteCategory(${cat.id})">🗑️ Удалить</button>
                </div>
            </div>
        `).join('');
    }

    async loadCollections() {
        try {
            const response = await fetch('/api/admin/collections', {
                headers: authManager.getAuthHeaders()
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            this.displayCollections(data.collections || []);
        } catch (error) {
            console.error('Ошибка загрузки коллекций:', error);
            const table = document.getElementById('collectionsTable');
            if (table) {
                table.innerHTML = '<div class="admin-empty"><div class="empty-icon">⚠️</div><div class="empty-text">Ошибка загрузки коллекций</div></div>';
            }
        }
    }

    displayCollections(collections) {
        const table = document.getElementById('collectionsTable');
        if (!table) return;

        if (collections.length === 0) {
            table.innerHTML = '<div class="admin-empty"><div class="empty-icon">🎨</div><div class="empty-text">Нет коллекций</div></div>';
            return;
        }

        table.innerHTML = `<div class="table-row collections-row">
                <div><strong>Изображение</strong></div>
                <div><strong>Название</strong></div>
                <div><strong>Описание</strong></div>
                <div><strong>Действия</strong></div>
            </div>` + collections.map(col => `
            <div class="table-row collections-row">
                <div><img src="${col.image_url || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23f0f0f0%22 width=%2250%22 height=%2250%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2224%22%3E🎨%3C/text%3E%3C/svg%3E'}" alt="${col.name}" class="admin-table-img" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2250%22 height=%2250%22%3E%3Crect fill=%22%23f0f0f0%22 width=%2250%22 height=%2250%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2224%22%3E🎨%3C/text%3E%3C/svg%3E'"></div>
                <div><strong>${col.name}</strong></div>
                <div>${col.description || '-'}</div>
                <div class="admin-table-actions">
                    <button class="btn btn-edit btn-small" onclick="adminPanel.editCollection(${col.id})">✏️ Ред.</button>
                    <button class="btn btn-delete btn-small" onclick="adminPanel.deleteCollection(${col.id})">🗑️ Удал.</button>
                </div>
            </div>
        `).join('');
    }

    async loadUsers() {
        try {
            const response = await fetch('/api/admin/users', {
                headers: authManager.getAuthHeaders()
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            this.displayUsers(data.users || []);
        } catch (error) {
            console.error('Ошибка загрузки пользователей:', error);
            const table = document.getElementById('usersTable');
            if (table) {
                table.innerHTML = '<div class="admin-empty"><div class="empty-icon">⚠️</div><div class="empty-text">Ошибка загрузки пользователей</div></div>';
            }
        }
    }

    displayUsers(users) {
        const table = document.getElementById('usersTable');
        if (!table) return;

        if (users.length === 0) {
            table.innerHTML = '<div class="admin-empty"><div class="empty-icon">👥</div><div class="empty-text">Нет пользователей</div></div>';
            return;
        }

        table.innerHTML = users.map(user => `
            <div class="table-row">
                <div>#${user.id}</div>
                <div><strong>${user.first_name} ${user.last_name}</strong></div>
                <div>${user.email}</div>
                <div><span class="status ${user.role === 'admin' ? 'active' : ''}">${user.role}</span></div>
                <div>${new Date(user.created_at).toLocaleDateString('ru-RU')}</div>
                <div class="admin-table-actions">
                    <button class="btn btn-view btn-small" onclick="adminPanel.viewUser(${user.id})">👁️ Просмотр</button>
                </div>
            </div>
        `).join('');
    }

    async loadOrders() {
        try {
            const response = await fetch('/api/admin/orders', {
                headers: authManager.getAuthHeaders()
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            this.ordersCache = data.orders || [];
            this.displayOrders(this.ordersCache);
        } catch (error) {
            console.error('Ошибка загрузки заказов:', error);
            const table = document.getElementById('ordersTable');
            if (table) {
                table.innerHTML = '<div class="admin-empty"><div class="empty-icon">⚠️</div><div class="empty-text">Ошибка загрузки заказов</div></div>';
            }
        }
    }

    orderStatusLabel(status) {
        const labels = {
            pending: 'Ожидает',
            confirmed: 'Подтвержден',
            production: 'В производстве',
            ready: 'Готов к выдаче',
            shipped: 'Отправлен',
            delivered: 'Доставлен',
            cancelled: 'Отменен'
        };
        return labels[status] || status;
    }

    displayOrders(orders) {
        const table = document.getElementById('ordersTable');
        if (!table) return;

        if (orders.length === 0) {
            table.innerHTML = '<div class="admin-empty"><div class="empty-icon">📦</div><div class="empty-text">Нет заказов</div></div>';
            return;
        }

        table.innerHTML = orders.map(order => `
            <div class="table-row">
                <div>#${order.id}</div>
                <div><strong>${order.customer_name || 'Гость'}</strong></div>
                <div>${order.total_amount} ₽</div>
                <div><span class="order-status ${order.status}">${this.orderStatusLabel(order.status)}</span></div>
                <div>${new Date(order.created_at).toLocaleDateString('ru-RU')}</div>
                <div class="admin-table-actions">
                    <button class="btn btn-edit btn-small" onclick="adminPanel.editOrder(${order.id})">✏️ Ред.</button>
                </div>
            </div>
        `).join('');
    }

    // ДОБАВЛЕНИЕ/РЕДАКТИРОВАНИЕ

    addProduct() {
        this.editingType = 'product';
        this.editingId = null;
        this.showProductModal(null);
    }

    editProduct(id) {
        this.editingType = 'product';
        this.editingId = id;
        this.showProductModal(id);
    }

    showProductModal(id) {
        this.currentProductImage = null;
        const modal = document.createElement('div');
        modal.className = 'admin-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>${id ? '📝 Редактирование товара' : '➕ Новый товар'}</h2>
                    <button class="modal-close-btn" onclick="this.closest('.admin-modal').remove()">✕</button>
                </div>
                <div class="modal-body">
                    <form id="productForm">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Название *</label>
                                <input type="text" id="productName" required>
                            </div>
                            <div class="form-group">
                                <label>Цена *</label>
                                <input type="number" id="productPrice" step="0.01" required>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Старая цена</label>
                                <input type="number" id="productOldPrice" step="0.01">
                            </div>
                            <div class="form-group">
                                <label>Категория</label>
                                <select id="productCategory"></select>
                            </div>
                        </div>
                        <div class="form-group full">
                            <label>Описание</label>
                            <textarea id="productDescription"></textarea>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label>Материал</label>
                                <input type="text" id="productMaterial">
                            </div>
                            <div class="form-group">
                                <label>Размеры</label>
                                <input type="text" id="productDimensions">
                            </div>
                        </div>
                        <div class="image-select-group">
                            <label class="image-select-label">Изображения товара</label>
                            <div class="image-select-controls">
                                <select id="productImageSelect" class="image-select">
                                    <option value="">Выберите изображение...</option>
                                </select>
                                <button type="button" class="image-upload-btn" onclick="document.getElementById('productImageInput').click()">
                                    <span>📸 Загрузить новые</span>
                                    <span class="image-upload-spinner"></span>
                                </button>
                                <input type="file" id="productImageInput" class="image-input" accept="image/*" multiple>
                            </div>
                            <div class="image-preview" id="productImagePreview"></div>
                        </div>
                        <div class="form-group checkbox">
                            <input type="checkbox" id="productFeatured">
                            <label>⭐ Избранный товар</label>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-cancel" onclick="this.closest('.admin-modal').remove()">Отмена</button>
                    <button class="btn btn-primary" onclick="adminPanel.saveProduct()">💾 Сохранить</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        this.loadCategoriesSelect();
        this.setupImageUpload('product');

        if (id) {
            this.loadProductData(id);
        }
    }

    loadCategoriesSelect() {
        fetch('/api/categories')
            .then(r => {
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                return r.json();
            })
            .then(data => {
                const select = document.getElementById('productCategory');
                if (select) {
                    select.innerHTML = (data.categories || []).map(cat => 
                        `<option value="${cat.id}">${cat.name}</option>`
                    ).join('');
                }
            })
            .catch(error => {
                console.error('Ошибка загрузки категорий для селекта:', error);
            });
    }

    setupImageUpload(type) {
        if (type === 'product') {
            this.loadProductImages();
            this.setupProductImageUpload();
        }
    }

    setupProductImageUpload() {
        const input = document.getElementById('productImageInput');
        if (!input) return;

        input.addEventListener('change', async (e) => {
            const files = Array.from(e.target.files);
            if (!files.length) return;

            const btn = input.previousElementSibling;
            const spinner = btn.querySelector('.image-upload-spinner');
            if (spinner) spinner.style.display = 'inline-block';

            const uploadedUrls = [];
            try {
                for (const file of files) {
                    const formData = new FormData();
                    formData.append('image', file);

                    const response = await fetch('/api/admin/upload-product-image', {
                        method: 'POST',
                        body: formData,
                        headers: {
                            'Authorization': `Bearer ${authManager.token}`
                        }
                    });

                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
                    }

                    const data = await response.json();
                    if (data.url) {
                        uploadedUrls.push(data.url);
                        this.showMessage('Изображение загружено', 'success');
                    } else {
                        throw new Error('Сервер не вернул URL изображения');
                    }
                }

                if (!this.uploadedGalleryUrls) this.uploadedGalleryUrls = [];
                this.uploadedGalleryUrls = [...new Set([...(this.uploadedGalleryUrls || []), ...uploadedUrls])];
                if (!this.uploadedImageUrl && this.uploadedGalleryUrls.length) {
                    this.uploadedImageUrl = this.uploadedGalleryUrls[0];
                }

                this.renderProductGalleryPreviews();
                this.loadProductImages();
            } catch (error) {
                console.error('Ошибка загрузки изображения:', error);
                alert('❌ Ошибка загрузки изображения:\n' + error.message);
            } finally {
                if (spinner) spinner.style.display = 'none';
                input.value = '';
            }
        });
    }

    async loadProductImages() {
        try {
            const response = await fetch('/api/admin/product-images', {
                headers: authManager.getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            const select = document.getElementById('productImageSelect');
            if (!select) return;

            // Очищаем селект, оставляя только опцию по умолчанию
            select.innerHTML = '<option value="">Выберите изображение...</option>';

            // Добавляем изображения
            (data.images || []).forEach(image => {
                const option = document.createElement('option');
                option.value = image.url;
                option.textContent = image.filename;
                select.appendChild(option);
            });

            // Устанавливаем текущее изображение, если оно есть
            if (this.currentProductImage) {
                select.value = this.currentProductImage;
            } else if (this.uploadedImageUrl) {
                select.value = this.uploadedImageUrl;
            }

            // Обработчик изменения селекта
            select.addEventListener('change', (e) => {
                const selectedUrl = e.target.value;
                if (selectedUrl) {
                    this.uploadedImageUrl = selectedUrl;
                    this.showImagePreview('product', selectedUrl);
                } else {
                    this.uploadedImageUrl = null;
                    this.clearImagePreview('product');
                }
            });

        } catch (error) {
            console.error('Ошибка загрузки списка изображений:', error);
            const select = document.getElementById('productImageSelect');
            if (select) {
                select.innerHTML = '<option value="">Ошибка загрузки изображений</option>';
            }
        }
    }

    showImagePreview(type, url) {
        if (type === 'product') {
            if (!this.uploadedGalleryUrls) this.uploadedGalleryUrls = [];
            if (!this.uploadedGalleryUrls.includes(url)) {
                this.uploadedGalleryUrls.push(url);
            }
            this.renderProductGalleryPreviews();
            return;
        }

        const preview = document.getElementById(type + 'ImagePreview');
        if (!preview) {
            console.warn(`Element #${type}ImagePreview not found`);
            return;
        }
        
        preview.innerHTML = `
            <div class="preview-item">
                <img src="${url}" alt="Preview" style="max-width: 200px; max-height: 200px; border-radius: 8px;">
                <button type="button" class="preview-remove" onclick="this.parentElement.remove()" style="position: absolute; top: -8px; right: -8px; background: #ff4444; color: white; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; font-size: 16px;">✕</button>
            </div>
        `;
    }

    renderProductGalleryPreviews() {
        const preview = document.getElementById('productImagePreview');
        if (!preview) return;

        preview.innerHTML = (this.uploadedGalleryUrls || []).map(url => `
            <div class="preview-item">
                <img src="${url}" alt="Preview" />
                <button type="button" class="preview-remove" data-url="${url}">✕</button>
            </div>
        `).join('');

        preview.querySelectorAll('.preview-remove').forEach(button => {
            button.addEventListener('click', () => {
                const url = button.dataset.url;
                this.removeProductGalleryImage(url);
            });
        });
    }

    removeProductGalleryImage(url) {
        if (!this.uploadedGalleryUrls) return;
        this.uploadedGalleryUrls = this.uploadedGalleryUrls.filter(item => item !== url);
        if (this.uploadedImageUrl === url) {
            this.uploadedImageUrl = this.uploadedGalleryUrls[0] || null;
        }
        this.renderProductGalleryPreviews();
    }

    clearImagePreview(type) {
        const preview = document.getElementById(type + 'ImagePreview');
        if (preview) {
            preview.innerHTML = '';
        }
    }

    loadProductData(id) {
        fetch(`/api/products/${id}`)
            .then(r => {
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                return r.json();
            })
            .then(data => {
                const product = data.product;
                document.getElementById('productName').value = product.name;
                document.getElementById('productPrice').value = product.price;
                document.getElementById('productOldPrice').value = product.old_price || '';
                document.getElementById('productCategory').value = product.category_id || '';
                document.getElementById('productDescription').value = product.description || '';
                document.getElementById('productMaterial').value = product.material || '';
                document.getElementById('productDimensions').value = product.dimensions || '';
                document.getElementById('productFeatured').checked = product.is_featured;

                const gallery = Array.isArray(product.gallery) ? product.gallery : [];
                if (gallery.length) {
                    this.uploadedGalleryUrls = gallery;
                    this.uploadedImageUrl = product.image_url || gallery[0];
                    this.renderProductGalleryPreviews();
                } else if (product.image_url) {
                    this.uploadedGalleryUrls = [product.image_url];
                    this.uploadedImageUrl = product.image_url;
                    this.renderProductGalleryPreviews();
                }
            })
            .catch(error => {
                console.error('Ошибка загрузки товара:', error);
                alert('Ошибка загрузки товара: ' + error.message);
            });
    }

    async saveProduct() {
        const name = document.getElementById('productName').value;
        const price = document.getElementById('productPrice').value;
        const oldPrice = document.getElementById('productOldPrice').value;
        const categoryId = document.getElementById('productCategory').value;
        const description = document.getElementById('productDescription').value;
        const material = document.getElementById('productMaterial').value;
        const dimensions = document.getElementById('productDimensions').value;
        const isFeatured = document.getElementById('productFeatured').checked;

        if (!name || !price) {
            alert('Заполните обязательные поля');
            return;
        }

        const productData = {
            name, price, category_id: categoryId, 
            description, material, dimensions, is_featured: isFeatured
        };

        if (oldPrice) productData.old_price = oldPrice;
        if (this.uploadedImageUrl) {
            productData.image_url = this.uploadedImageUrl;
        }
        if (this.uploadedGalleryUrls && this.uploadedGalleryUrls.length) {
            productData.gallery = this.uploadedGalleryUrls;
            if (!productData.image_url) {
                productData.image_url = this.uploadedGalleryUrls[0];
            }
        }

        try {
            const endpoint = this.editingId ? 
                `/api/admin/products/${this.editingId}` : 
                '/api/admin/products';
            
            const method = this.editingId ? 'PUT' : 'POST';

            const response = await fetch(endpoint, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    ...authManager.getAuthHeaders()
                },
                body: JSON.stringify(productData)
            });

            if (response.ok) {
                this.showMessage('✅ Товар успешно сохранен!', 'success');
                document.querySelector('.admin-modal')?.remove();
                this.uploadedImageUrl = null;
                this.loadProducts();
            } else {
                const err = await response.json();
                alert('Ошибка: ' + (err.error || 'Неизвестная ошибка'));
            }
        } catch (error) {
            alert('Ошибка сохранения: ' + error.message);
        }
    }

    async deleteProduct(id) {
        if (!confirm('Вы уверены? Это действие необратимо.')) return;

        try {
            const response = await fetch(`/api/admin/products/${id}`, {
                method: 'DELETE',
                headers: authManager.getAuthHeaders()
            });

            if (response.ok) {
                this.showMessage('✅ Товар удален!', 'success');
                this.loadProducts();
            } else {
                alert('Ошибка удаления');
            }
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    }

    // КАТЕГОРИИ
    addCategory() {
        this.editCategory(null);
    }

    editCategory(id) {
        this.editingId = id;
        this.editingType = 'category';
        this.currentCategoryImage = null;
        const modal = document.createElement('div');
        modal.className = 'admin-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>${id ? '📝 Редактирование категории' : '➕ Новая категория'}</h2>
                    <button class="modal-close-btn" onclick="this.closest('.admin-modal').remove()">✕</button>
                </div>
                <div class="modal-body">
                    <form id="categoryForm">
                        <div class="form-group">
                            <label>Название *</label>
                            <input type="text" id="catName" required>
                        </div>
                        <div class="form-group">
                            <label>Описание</label>
                            <textarea id="catDesc"></textarea>
                        </div>
                        <div class="image-select-group">
                            <label class="image-select-label">Изображение категории</label>
                            <div class="image-select-controls">
                                <select id="categoryImageSelect" class="image-select">
                                    <option value="">Выберите изображение...</option>
                                </select>
                                <button type="button" class="image-upload-btn" onclick="document.getElementById('categoryImageInput').click()">
                                    <span>📸 Загрузить новые</span>
                                    <span class="image-upload-spinner"></span>
                                </button>
                                <input type="file" id="categoryImageInput" class="image-input" accept="image/*" multiple>
                            </div>
                            <div class="image-preview" id="categoryImagePreview"></div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-cancel" onclick="this.closest('.admin-modal').remove()">Отмена</button>
                    <button class="btn btn-primary" onclick="adminPanel.saveCategoryData()">💾 Сохранить</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        this.setupCategoryImageUpload();
        this.loadCategoryImages();

        // Загружаем данные если редактируем существующую категорию
        if (id) {
            fetch(`/api/admin/categories/${id}`)
                .then(r => {
                    if (!r.ok) throw new Error(`HTTP ${r.status}`);
                    return r.json();
                })
                    .then(data => {
                    const cat = data.category;
                    document.getElementById('catName').value = cat.name;
                    document.getElementById('catDesc').value = cat.description || '';
                    if (cat.image_url) {
                        this.currentCategoryImage = cat.image_url;
                        this.showImagePreview('category', cat.image_url);
                    }
                })
                .catch(error => {
                    console.error('Ошибка загрузки категории:', error);
                    alert('Ошибка загрузки категории');
                });
        }
    }

    async saveCategoryData(id) {
        const name = document.getElementById('catName').value;
        const description = document.getElementById('catDesc').value;
        const image_url = this.currentCategoryImage || document.getElementById('catImage')?.value || '';

        if (!name) {
            alert('Название категории обязательно');
            return;
        }

        try {
            const endpoint = this.editingId ? `/api/admin/categories/${this.editingId}` : '/api/admin/categories';
            const method = this.editingId ? 'PUT' : 'POST';

            const response = await fetch(endpoint, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    ...authManager.getAuthHeaders()
                },
                body: JSON.stringify({ name, description, image_url })
            });

            if (response.ok) {
                this.showMessage('✅ Категория сохранена!', 'success');
                document.querySelector('.admin-modal')?.remove();
                this.loadCategories();
            } else {
                const err = await response.json();
                alert('Ошибка: ' + (err.error || 'Неизвестная ошибка'));
            }
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    }

    setupCategoryImageUpload() {
        const input = document.getElementById('categoryImageInput');
        if (!input) return;

        input.addEventListener('change', async (e) => {
            const files = Array.from(e.target.files);
            if (!files.length) return;

            const btn = input.previousElementSibling;
            const spinner = btn.querySelector('.image-upload-spinner');
            if (spinner) spinner.style.display = 'inline-block';

            const uploadedUrls = [];
            try {
                for (const file of files) {
                    const formData = new FormData();
                    formData.append('image', file);

                    const response = await fetch('/api/admin/upload-product-image', {
                        method: 'POST',
                        body: formData,
                        headers: {
                            'Authorization': `Bearer ${authManager.token}`
                        }
                    });

                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
                    }

                    const data = await response.json();
                    if (data.url) {
                        uploadedUrls.push(data.url);
                    } else {
                        throw new Error('Сервер не вернул URL изображения');
                    }
                }

                if (uploadedUrls.length) {
                    this.currentCategoryImage = uploadedUrls[0];
                    this.showImagePreview('category', uploadedUrls[0]);
                    this.showMessage('✅ Изображение загружено!', 'success');
                }
            } catch (error) {
                console.error('Ошибка загрузки изображения:', error);
                alert('❌ Ошибка загрузки изображения:\n' + error.message);
            } finally {
                if (spinner) spinner.style.display = 'none';
                input.value = '';
            }
        });
    }

    async loadCategoryImages() {
        try {
            const response = await fetch('/api/admin/product-images', {
                headers: authManager.getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            const select = document.getElementById('categoryImageSelect');
            if (!select) return;

            select.innerHTML = '<option value="">Выберите изображение...</option>';

            (data.images || []).forEach(image => {
                const option = document.createElement('option');
                option.value = image.url;
                option.textContent = image.filename;
                select.appendChild(option);
            });

            if (this.currentCategoryImage) {
                select.value = this.currentCategoryImage;
            }

            select.addEventListener('change', (e) => {
                const selectedUrl = e.target.value;
                if (selectedUrl) {
                    this.currentCategoryImage = selectedUrl;
                    this.showImagePreview('category', selectedUrl);
                } else {
                    this.currentCategoryImage = null;
                    this.clearImagePreview('category');
                }
            });

        } catch (error) {
            console.error('Ошибка загрузки списка изображений:', error);
            const select = document.getElementById('categoryImageSelect');
            if (select) {
                select.innerHTML = '<option value="">Ошибка загрузки изображений</option>';
            }
        }
    }

    async deleteCategory(id) {
        if (!confirm('Удалить категорию?')) return;

        try {
            const response = await fetch(`/api/admin/categories/${id}`, {
                method: 'DELETE',
                headers: authManager.getAuthHeaders()
            });

            if (response.ok) {
                this.showMessage('✅ Категория удалена!', 'success');
                this.loadCategories();
            }
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    }

    // КОЛЛЕКЦИИ
    addCollection() {
        this.editCollection(null);
    }

    editCollection(id) {
        this.editingId = id;
        this.editingType = 'collection';
        this.currentCollectionImage = null;
        const modal = document.createElement('div');
        modal.className = 'admin-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>${id ? '🎨 Редактирование коллекции' : '🎨 Новая коллекция'}</h2>
                    <button class="modal-close-btn" onclick="this.closest('.admin-modal').remove()">✕</button>
                </div>
                <div class="modal-body">
                    <form id="collectionForm">
                        <div class="form-group">
                            <label>Название *</label>
                            <input type="text" id="colName" required>
                        </div>
                        <div class="form-group">
                            <label>Описание</label>
                            <textarea id="colDesc"></textarea>
                        </div>
                        <div class="image-select-group">
                            <label class="image-select-label">Изображение коллекции</label>
                            <div class="image-select-controls">
                                <select id="collectionImageSelect" class="image-select">
                                    <option value="">Выберите изображение...</option>
                                </select>
                                <button type="button" class="image-upload-btn" onclick="document.getElementById('collectionImageInput').click()">
                                    <span>📸 Загрузить новые</span>
                                    <span class="image-upload-spinner"></span>
                                </button>
                                <input type="file" id="collectionImageInput" class="image-input" accept="image/*" multiple>
                            </div>
                            <div class="image-preview" id="collectionImagePreview"></div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-cancel" onclick="this.closest('.admin-modal').remove()">Отмена</button>
                    <button class="btn btn-primary" onclick="adminPanel.saveCollectionData()">💾 Сохранить</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        this.setupCollectionImageUpload();
        this.loadCollectionImages();

        // Загружаем данные если редактируем существующую коллекцию
        if (id) {
            fetch(`/api/admin/collections/${id}`, { headers: authManager.getAuthHeaders() })
                .then(r => {
                    if (!r.ok) throw new Error(`HTTP ${r.status}`);
                    return r.json();
                })
                .then(data => {
                    const col = data.collection;
                    document.getElementById('colName').value = col.name;
                    document.getElementById('colDesc').value = col.description || '';
                    if (col.image_url) {
                        this.currentCollectionImage = col.image_url;
                        this.showImagePreview('collection', col.image_url);
                    }
                })
                .catch(error => {
                    console.error('Ошибка загрузки коллекции:', error);
                    alert('Ошибка загрузки коллекции');
                });
        }
    }

    async saveCollectionData(id) {
        const name = document.getElementById('colName').value;
        const description = document.getElementById('colDesc').value;
        const image_url = this.currentCollectionImage || '';

        if (!name) {
            alert('Название коллекции обязательно');
            return;
        }

        try {
            const endpoint = this.editingId ? `/api/admin/collections/${this.editingId}` : '/api/admin/collections';
            const method = this.editingId ? 'PUT' : 'POST';

            const response = await fetch(endpoint, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    ...authManager.getAuthHeaders()
                },
                body: JSON.stringify({ name, description, image_url })
            });

            if (response.ok) {
                this.showMessage('✅ Коллекция сохранена!', 'success');
                document.querySelector('.admin-modal')?.remove();
                this.loadCollections();
            } else {
                const err = await response.json();
                alert('Ошибка: ' + (err.error || 'Неизвестная ошибка'));
            }
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    }

    setupCollectionImageUpload() {
        const input = document.getElementById('collectionImageInput');
        if (!input) return;

        input.addEventListener('change', async (e) => {
            const files = Array.from(e.target.files);
            if (!files.length) return;

            const btn = input.previousElementSibling;
            const spinner = btn.querySelector('.image-upload-spinner');
            if (spinner) spinner.style.display = 'inline-block';

            const uploadedUrls = [];
            try {
                for (const file of files) {
                    const formData = new FormData();
                    formData.append('image', file);

                    const response = await fetch('/api/admin/upload-product-image', {
                        method: 'POST',
                        body: formData,
                        headers: {
                            'Authorization': `Bearer ${authManager.token}`
                        }
                    });

                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
                    }

                    const data = await response.json();
                    if (data.url) {
                        uploadedUrls.push(data.url);
                    } else {
                        throw new Error('Сервер не вернул URL изображения');
                    }
                }

                if (uploadedUrls.length) {
                    this.currentCollectionImage = uploadedUrls[0];
                    this.showImagePreview('collection', uploadedUrls[0]);
                    this.showMessage('✅ Изображение загружено!', 'success');
                }
            } catch (error) {
                console.error('Ошибка загрузки изображения:', error);
                alert('❌ Ошибка загрузки изображения:\n' + error.message);
            } finally {
                if (spinner) spinner.style.display = 'none';
                input.value = '';
            }
        });
    }

    async loadCollectionImages() {
        try {
            const response = await fetch('/api/admin/product-images', {
                headers: authManager.getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            const select = document.getElementById('collectionImageSelect');
            if (!select) return;

            select.innerHTML = '<option value="">Выберите изображение...</option>';

            (data.images || []).forEach(image => {
                const option = document.createElement('option');
                option.value = image.url;
                option.textContent = image.filename;
                select.appendChild(option);
            });

            if (this.currentCollectionImage) {
                select.value = this.currentCollectionImage;
            }

            select.addEventListener('change', (e) => {
                const selectedUrl = e.target.value;
                if (selectedUrl) {
                    this.currentCollectionImage = selectedUrl;
                    this.showImagePreview('collection', selectedUrl);
                } else {
                    this.currentCollectionImage = null;
                    this.clearImagePreview('collection');
                }
            });

        } catch (error) {
            console.error('Ошибка загрузки списка изображений:', error);
            const select = document.getElementById('collectionImageSelect');
            if (select) {
                select.innerHTML = '<option value="">Ошибка загрузки изображений</option>';
            }
        }
    }

    async uploadCollectionImage() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const formData = new FormData();
            formData.append('image', file);

            try {
                const response = await fetch('/api/admin/upload-collection-image', {
                    method: 'POST',
                    headers: authManager.getAuthHeaders(),
                    body: formData
                });

                if (response.ok) {
                    const data = await response.json();
                    this.currentCollectionImage = data.imageUrl;
                    this.showImagePreview('collection', data.imageUrl);
                    this.showMessage('✅ Изображение загружено!', 'success');
                } else {
                    const err = await response.json();
                    alert('Ошибка загрузки: ' + (err.error || 'Неизвестная ошибка'));
                }
            } catch (error) {
                alert('Ошибка загрузки: ' + error.message);
            }
        };
        input.click();
    }

    async deleteCollection(id) {
        if (!confirm('Удалить коллекцию?')) return;

        try {
            const response = await fetch(`/api/admin/collections/${id}`, {
                method: 'DELETE',
                headers: authManager.getAuthHeaders()
            });

            if (response.ok) {
                this.showMessage('✅ Коллекция удалена!', 'success');
                this.loadCollections();
            } else {
                const err = await response.json();
                alert('Ошибка: ' + (err.error || 'Неизвестная ошибка'));
            }
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    }

    // ПОМОЩНИКИ

    showMessage(text, type = 'success') {
        const box = document.createElement('div');
        box.className = `message-box ${type}`;
        box.innerHTML = `
            <span class="message-icon">${type === 'success' ? '✅' : '❌'}</span>
            <span class="message-text">${text}</span>
        `;
        document.body.appendChild(box);

        setTimeout(() => box.remove(), 3000);
    }

    setupEventListeners() {
        // Админ-панель инициализирована
    }
}

// Инициализация
let adminPanel = new AdminPanelModern();
window.adminManager = adminPanel;
window.adminPanel = adminPanel;
