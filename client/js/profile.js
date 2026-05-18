class ProfileManager {
    constructor() {
        this.user = null;
        this.userPhotos = [];
        this.init();
    }

    async init() {
        if (!authManager.requireAuth()) return;

        await this.loadUserProfile();
        await this.loadUserPhotos();
        this.setupEventListeners();
        this.loadUserStats();
    }

    async loadUserProfile() {
        try {
            const response = await fetch('/api/users/profile', {
                headers: authManager.getAuthHeaders()
            });

            if (!response.ok) {
                throw new Error('Ошибка загрузки профиля');
            }

            const data = await response.json();
            this.user = data.user;
            this.populateForm(data.user);
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
            this.showDemoProfile();
        }
    }

    async loadUserPhotos() {
        try {
            const response = await fetch('/api/users/photos', {
                headers: authManager.getAuthHeaders()
            });
            if (!response.ok) {
                throw new Error('Ошибка загрузки фотографий');
            }
            const data = await response.json();
            this.userPhotos = data.photos || [];
            this.renderPhotoGallery();
        } catch (error) {
            console.error(error);
            this.userPhotos = [];
            this.renderPhotoGallery();
        }
    }

    populateForm(user) {
        document.getElementById('firstName').value = user.first_name || '';
        document.getElementById('lastName').value = user.last_name || '';
        document.getElementById('email').value = user.email || '';
        document.getElementById('phone').value = user.phone || '';

        const avatarImg = document.getElementById('userAvatar');
        if (user.avatar_url) {
            avatarImg.src = user.avatar_url;
        } else {
            avatarImg.src = 'data:image/svg+xml;base64,' + btoa('<svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="60" fill="#f3ece3"/><text x="60" y="70" text-anchor="middle" font-family="Arial" font-size="40" fill="#c5b3a2">👤</text></svg>');
        }

        document.getElementById('userName').textContent = `${user.first_name || ''} ${user.last_name || ''}`.trim();
        document.getElementById('userEmail').textContent = user.email || '';
    }

    showDemoProfile() {
        this.user = {
            first_name: 'Иван',
            last_name: 'Петров',
            email: 'user@example.com',
            phone: '+7 (999) 987-65-43',
            created_at: new Date().toISOString()
        };
        this.populateForm(this.user);
    }

    setupEventListeners() {
        const form = document.getElementById('profileForm');
        if (form) {
            form.addEventListener('submit', (e) => this.handleSubmit(e));
        }

        const avatarInput = document.getElementById('avatarInput');
        if (avatarInput) {
            avatarInput.addEventListener('change', (e) => this.handleAvatarUpload(e));
        }

        const photoInput = document.getElementById('photoInput');
        if (photoInput) {
            photoInput.addEventListener('change', (e) => this.handlePhotosUpload(e));
        }
    }

    async handleSubmit(e) {
        e.preventDefault();

        const formData = {
            firstName: document.getElementById('firstName').value.trim(),
            lastName: document.getElementById('lastName').value.trim(),
            phone: document.getElementById('phone').value.trim()
        };

        if (!formData.firstName || !formData.lastName) {
            this.showMessage('Пожалуйста, заполните имя и фамилию', 'error');
            return;
        }

        try {
            const response = await fetch('/api/users/profile', {
                method: 'PUT',
                headers: authManager.getAuthHeaders(),
                body: JSON.stringify(formData)
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Ошибка обновления профиля');
            }

            this.user.first_name = formData.firstName;
            this.user.last_name = formData.lastName;
            this.showMessage('Профиль успешно обновлен', 'success');

            if (authManager.currentUser) {
                authManager.currentUser.firstName = formData.firstName;
                authManager.currentUser.lastName = formData.lastName;
                if (data.token) {
                    authManager.token = data.token;
                    localStorage.setItem('luxury_token', data.token);
                }
                authManager.updateNavigation();
            }
            document.getElementById('userName').textContent = `${formData.firstName} ${formData.lastName}`;
        } catch (error) {
            this.showMessage(error.message, 'error');
        }
    }

    async handleAvatarUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            this.showMessage('Файл слишком большой. Максимум 2MB', 'error');
            return;
        }
        if (!file.type.startsWith('image/')) {
            this.showMessage('Выберите изображение', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('avatar', file);

        try {
            const response = await fetch('/api/users/avatar', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${authManager.token}` },
                body: formData
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Ошибка загрузки аватара');
            }

            document.getElementById('userAvatar').src = data.avatarUrl;
            this.showMessage('Аватар обновлен', 'success');
        } catch (error) {
            this.showMessage(error.message, 'error');
        }
    }

    async handlePhotosUpload(e) {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;

        const formData = new FormData();
        files.forEach((file) => {
            if (file.type.startsWith('image/')) {
                formData.append('photos', file);
            }
        });

        try {
            const response = await fetch('/api/users/photos', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${authManager.token}` },
                body: formData
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Ошибка загрузки фотографий');
            }

            this.showMessage('Фотографии добавлены', 'success');
            await this.loadUserPhotos();
        } catch (error) {
            this.showMessage(error.message, 'error');
        } finally {
            e.target.value = '';
        }
    }

    async deletePhoto(photoId) {
        if (!confirm('Удалить эту фотографию?')) return;

        try {
            const response = await fetch(`/api/users/photos/${photoId}`, {
                method: 'DELETE',
                headers: authManager.getAuthHeaders()
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Ошибка удаления фотографии');
            }
            this.showMessage('Фотография удалена', 'success');
            await this.loadUserPhotos();
        } catch (error) {
            this.showMessage(error.message, 'error');
        }
    }

    renderPhotoGallery() {
        const gallery = document.getElementById('photoGallery');
        if (!gallery) return;

        if (!this.userPhotos.length) {
            gallery.innerHTML = `
                <div class="photo-empty">
                    <span>📷</span>
                    Здесь появятся фото клиента.
                </div>
            `;
            return;
        }

        gallery.innerHTML = this.userPhotos.map(photo => `
            <div class="photo-item">
                <img src="${photo.photo_url}" alt="Фото клиента">
                <button type="button" title="Удалить" onclick="profileManager.deletePhoto(${photo.id})">✕</button>
            </div>
        `).join('');
    }

    loadUserStats() {
        const memberSince = this.user && this.user.created_at ? new Date(this.user.created_at).getFullYear() : new Date().getFullYear();
        const totalOrders = 3;
        const totalSpent = 868000;

        const statsCard = document.querySelector('.profile-hero .profile-subtitle');
        if (statsCard) {
            statsCard.textContent = `С нами с ${memberSince}`;
        }
    }

    showMessage(message, type = 'info') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `profile-message profile-message-${type}`;
        messageDiv.textContent = message;
        messageDiv.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            padding: 14px 18px;
            border-radius: 12px;
            z-index: 1000;
            color: white;
            font-weight: 600;
            box-shadow: 0 10px 24px rgba(0,0,0,0.16);
        `;

        if (type === 'success') {
            messageDiv.style.background = '#28a745';
        } else if (type === 'error') {
            messageDiv.style.background = '#dc3545';
        } else {
            messageDiv.style.background = '#1f8dd6';
        }

        document.body.appendChild(messageDiv);
        setTimeout(() => messageDiv.remove(), 3000);
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.profileManager = new ProfileManager();
});