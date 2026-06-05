class CollectionPage {
    constructor() {
        this.collectionId = this.getCollectionId();
        this.collection = null;
        this.products = [];
        this.init();
    }

    getCollectionId() {
        const params = new URLSearchParams(window.location.search);
        return params.get('id');
    }

    async init() {
        if (!this.collectionId) {
            this.showNotFound();
            return;
        }

        await this.loadCollection();
        await this.loadCollectionProducts();
    }

    async loadCollection() {
        try {
            const response = await fetch(`/api/collections/${this.collectionId}`);
            if (!response.ok) {
                this.showNotFound();
                return;
            }

            const data = await response.json();
            this.collection = data.collection;
            this.renderCollectionInfo();
        } catch (error) {
            console.error('Ошибка загрузки коллекции:', error);
            this.showNotFound();
        }
    }

    async loadCollectionProducts() {
        try {
            const response = await fetch(`/api/products?collection=${this.collectionId}`);
            const data = await response.json();
            this.products = data.products || [];
            this.renderProducts();
            this.updateProductCount();
        } catch (error) {
            console.error('Ошибка загрузки товаров коллекции:', error);
            this.renderProducts();
            this.updateProductCount();
        }
    }

    renderCollectionInfo() {
        const title = document.getElementById('collectionTitle');
        const titleLarge = document.getElementById('collectionTitleLarge');
        const description = document.getElementById('collectionDescription');
        const subtitle = document.getElementById('collectionSubtitle');
        const image = document.getElementById('collectionImage');

        if (title) title.textContent = this.collection.name;
        if (titleLarge) titleLarge.textContent = this.collection.name;
        if (description) description.textContent = this.collection.description || 'Уникальная подборка мебели под ваш интерьер.';
        if (subtitle) subtitle.textContent = this.collection.description || 'Премиальная мебель для стильных интерьеров.';

        if (image) {
            if (this.collection.image_url) {
                image.style.backgroundImage = `url('${this.collection.image_url}')`;
            } else {
                image.innerHTML = `<div class="collection-detail-icon">${this.getCollectionIcon(this.collection.name)}</div>`;
            }
        }
    }

    renderProducts() {
        const grid = document.getElementById('collectionProductsGrid');
        if (!grid) return;

        if (!this.products.length) {
            grid.innerHTML = '<p class="no-products">В этой коллекции пока нет товаров</p>';
            return;
        }

        grid.innerHTML = this.products.map(product => {
            const imageUrl = product.image_url && product.image_url.trim() 
                ? (product.image_url.startsWith('http') ? product.image_url : `/${product.image_url.replace(/^\/+/, '')}`)
                : `https://via.placeholder.com/480x360/8B7355/FFFFFF?text=${encodeURIComponent(product.name)}`;
            const collectionName = product.collection_name || (this.collection && this.collection.name) || 'Linomello';
            const categoryName = product.category_name || 'Мебель';

            return `
                <div class="product-card" onclick="window.location.href='product.html?id=${product.id}'" style="cursor: pointer;">
                    <div class="product-image">
                        <img src="${imageUrl}" alt="${product.name}" loading="lazy" />
                    </div>
                    <div class="product-info">
                        <div class="product-category-line">
                            <span class="product-category">${categoryName}</span>
                            <span class="product-collection">${collectionName}</span>
                        </div>
                        <h3 class="product-name">${product.name}</h3>
                        <div class="product-price-block">
                            <span class="product-price">${this.formatPrice(product.price)} ₽</span>
                            ${product.old_price ? `<span class="product-old-price">${this.formatPrice(product.old_price)} ₽</span>` : ''}
                        </div>
                        <div class="product-actions-row">
                            <button class="btn-details" onclick="event.stopPropagation(); window.location.href='product.html?id=${product.id}'">
                                Подробнее
                            </button>
                            <button class="btn-add-to-cart" onclick="event.stopPropagation(); window.addToCart(${product.id})">
                                <span>В корзину</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateProductCount() {
        const countElement = document.getElementById('collectionCount');
        if (!countElement) return;
        const count = this.products.length;
        countElement.textContent = `${count} ${this.getWordForm(count, ['товар', 'товара', 'товаров'])}`;
    }

    showNotFound() {
        const title = document.getElementById('collectionTitle');
        const container = document.querySelector('.collection-detail-page .container');
        if (title) title.textContent = 'Коллекция не найдена';
        if (container) container.innerHTML = '<p class="no-products">Коллекция не найдена или была удалена.</p>';
    }

    getCollectionIcon(collectionName) {
        const icons = {
            'Милан': '🏛️',
            'Флоренция': '🎭',
            'Венеция': '⚜️',
            'Неаполь': '🌊',
            'Рим': '🏟️',
            'Тоскана': '🍷'
        };
        return icons[collectionName] || '🎨';
    }

    viewProduct(productId) {
        window.location.href = `product.html?id=${productId}`;
    }

    formatPrice(price) {
        return new Intl.NumberFormat('ru-RU').format(price);
    }

    getWordForm(number, words) {
        const cases = [2, 0, 1, 1, 1, 2];
        return words[(number % 100 > 4 && number % 100 < 20) ? 2 : cases[(number % 10 < 5) ? number % 10 : 5]];
    }
}

const collectionPage = new CollectionPage();
