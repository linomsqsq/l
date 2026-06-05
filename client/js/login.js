class AuthPageManager {
    constructor() {
        this.loginForm = document.getElementById('loginForm');
        this.registerForm = document.getElementById('registerForm');
        this.tabButtons = document.querySelectorAll('.tab-btn');
        this.authTitle = document.getElementById('authTitle');
        this.authSubtitle = document.getElementById('authSubtitle');
        this.loginPasswordInput = document.getElementById('loginPassword');
        this.registerPasswordInput = document.getElementById('registerPassword');
        this.confirmPasswordInput = document.getElementById('confirmPassword');
        this.loginSubmitBtn = this.loginForm.querySelector('.btn-auth');
        this.registerSubmitBtn = this.registerForm.querySelector('.btn-auth');
        this.init();
    }

    init() {
        this.setupEventListeners();

        if (authManager.isAuthenticated()) {
            window.location.href = 'profile.html';
            return;
        }

        const mode = new URLSearchParams(window.location.search).get('mode');
        if (mode === 'register') {
            this.showRegisterForm();
        } else {
            this.showLoginForm();
        }
    }

    setupEventListeners() {
        this.loginForm.addEventListener('submit', (e) => this.handleLoginSubmit(e));
        this.registerForm.addEventListener('submit', (e) => this.handleRegisterSubmit(e));

        this.tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                if (button.dataset.mode === 'register') {
                    this.showRegisterForm();
                } else {
                    this.showLoginForm();
                }
            });
        });

        const loginToggle = this.loginForm.querySelector('.toggle-password');
        if (loginToggle) {
            loginToggle.addEventListener('click', () => this.togglePasswordVisibility(this.loginPasswordInput, loginToggle));
        }

        this.registerPasswordInput.addEventListener('input', () => this.updatePasswordStrength());
        this.confirmPasswordInput.addEventListener('input', () => this.validatePasswordMatch());

        document.querySelectorAll('.auth-form .btn-social').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const provider = e.currentTarget.classList.contains('btn-google') ? 'google' : 'yandex';
                this.showFormMessage(this.getActiveForm(), `Вход через ${provider} временно недоступен`, 'warning');
            });
        });
    }

    getActiveForm() {
        return this.loginForm.classList.contains('active') ? this.loginForm : this.registerForm;
    }

    showLoginForm() {
        this.loginForm.classList.add('active');
        this.registerForm.classList.remove('active');
        this.tabButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === 'login'));
        this.authTitle.textContent = 'Вход в аккаунт';
        this.authSubtitle.textContent = 'Войдите в свой аккаунт для управления заказами';
        history.replaceState(null, '', 'login.html?mode=login');
    }

    showRegisterForm() {
        this.loginForm.classList.remove('active');
        this.registerForm.classList.add('active');
        this.tabButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === 'register'));
        this.authTitle.textContent = 'Создать аккаунт';
        this.authSubtitle.textContent = 'Присоединяйтесь к сообществу Linomello';
        history.replaceState(null, '', 'login.html?mode=register');
    }

    async handleLoginSubmit(e) {
        e.preventDefault();
        if (!this.validateLoginForm()) return;

        this.setLoading(this.loginSubmitBtn, true);

        const formData = {
            email: document.getElementById('loginEmail').value.trim(),
            password: this.loginPasswordInput.value
        };

        try {
            const result = await authManager.login(formData.email, formData.password);
            if (result.success) {
                this.showFormMessage(this.loginForm, 'Успешный вход!', 'success');
                setTimeout(() => {
                    const returnUrl = new URLSearchParams(window.location.search).get('return') || 'profile.html';
                    window.location.href = returnUrl;
                }, 1000);
            } else {
                this.showFormMessage(this.loginForm, result.error || 'Ошибка входа', 'error');
            }
        } catch (error) {
            this.showFormMessage(this.loginForm, 'Ошибка соединения с сервером', 'error');
            console.error('Login error:', error);
        } finally {
            this.setLoading(this.loginSubmitBtn, false);
        }
    }

    async handleRegisterSubmit(e) {
        e.preventDefault();
        if (!this.validateRegisterForm()) return;

        this.setLoading(this.registerSubmitBtn, true);

        const formData = {
            firstName: document.getElementById('firstName').value.trim(),
            lastName: document.getElementById('lastName').value.trim(),
            email: document.getElementById('registerEmail').value.trim(),
            phone: document.getElementById('phone').value.trim(),
            password: this.registerPasswordInput.value
        };

        try {
            const result = await authManager.register(formData);
            if (result.success) {
                this.showFormMessage(this.registerForm, 'Регистрация успешна! Добро пожаловать!', 'success');
                setTimeout(() => {
                    window.location.href = 'profile.html';
                }, 1500);
            } else {
                this.showFormMessage(this.registerForm, result.error || 'Ошибка регистрации', 'error');
            }
        } catch (error) {
            this.showFormMessage(this.registerForm, 'Ошибка соединения с сервером', 'error');
            console.error('Register error:', error);
        } finally {
            this.setLoading(this.registerSubmitBtn, false);
        }
    }

    validateLoginForm() {
        let isValid = true;
        const errors = [];
        const email = document.getElementById('loginEmail').value.trim();
        const password = this.loginPasswordInput.value;

        if (!email) {
            errors.push('Email обязателен');
            this.highlightError(document.getElementById('loginEmail'));
            isValid = false;
        } else if (!this.isValidEmail(email)) {
            errors.push('Введите корректный email');
            this.highlightError(document.getElementById('loginEmail'));
            isValid = false;
        } else {
            this.clearError(document.getElementById('loginEmail'));
        }

        if (!password) {
            errors.push('Пароль обязателен');
            this.highlightError(this.loginPasswordInput);
            isValid = false;
        } else if (password.length < 6) {
            errors.push('Пароль должен содержать минимум 6 символов');
            this.highlightError(this.loginPasswordInput);
            isValid = false;
        } else {
            this.clearError(this.loginPasswordInput);
        }

        if (errors.length) {
            this.showFormMessage(this.loginForm, errors.join('<br>'), 'error');
        }

        return isValid;
    }

    validateRegisterForm() {
        let isValid = true;
        const errors = [];
        const firstName = document.getElementById('firstName').value.trim();
        const lastName = document.getElementById('lastName').value.trim();
        const email = document.getElementById('registerEmail').value.trim();
        const password = this.registerPasswordInput.value;
        const confirmPassword = this.confirmPasswordInput.value;
        const agreement = document.querySelector('input[name="agreement"]');

        if (!firstName) {
            errors.push('Имя обязательно');
            this.highlightError(document.getElementById('firstName'));
            isValid = false;
        } else {
            this.clearError(document.getElementById('firstName'));
        }

        if (!lastName) {
            errors.push('Фамилия обязательна');
            this.highlightError(document.getElementById('lastName'));
            isValid = false;
        } else {
            this.clearError(document.getElementById('lastName'));
        }

        if (!email) {
            errors.push('Email обязателен');
            this.highlightError(document.getElementById('registerEmail'));
            isValid = false;
        } else if (!this.isValidEmail(email)) {
            errors.push('Введите корректный email');
            this.highlightError(document.getElementById('registerEmail'));
            isValid = false;
        } else {
            this.clearError(document.getElementById('registerEmail'));
        }

        if (!password) {
            errors.push('Пароль обязателен');
            this.highlightError(this.registerPasswordInput);
            isValid = false;
        } else if (password.length < 6) {
            errors.push('Пароль должен содержать минимум 6 символов');
            this.highlightError(this.registerPasswordInput);
            isValid = false;
        } else {
            this.clearError(this.registerPasswordInput);
        }

        if (password !== confirmPassword) {
            errors.push('Пароли не совпадают');
            this.highlightError(this.confirmPasswordInput);
            isValid = false;
        } else {
            this.clearError(this.confirmPasswordInput);
        }

        if (!agreement || !agreement.checked) {
            errors.push('Необходимо согласие с условиями использования');
            isValid = false;
        }

        if (errors.length) {
            this.showFormMessage(this.registerForm, errors.join('<br>'), 'error');
        }

        return isValid;
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    highlightError(input) {
        if (input) input.classList.add('error');
    }

    clearError(input) {
        if (input) input.classList.remove('error');
    }

    togglePasswordVisibility(input, button) {
        const type = input.type === 'password' ? 'text' : 'password';
        input.type = type;
        button.textContent = type === 'password' ? '👁️' : '👁️‍🗨️';
    }

    updatePasswordStrength() {
        const password = this.registerPasswordInput.value;
        const strengthBar = document.querySelector('.strength-fill');
        const strengthText = document.querySelector('.strength-text');
        let strength = 0;
        let text = 'Слабый пароль';
        let color = '#ff4444';

        if (password.length >= 6) strength++;
        if (password.match(/[a-z]/) && password.match(/[A-Z]/)) strength++;
        if (password.match(/\d/)) strength++;
        if (password.match(/[^a-zA-Z\d]/)) strength++;

        switch (strength) {
            case 1:
                text = 'Слабый пароль';
                color = '#ff4444';
                break;
            case 2:
                text = 'Средний пароль';
                color = '#ffaa00';
                break;
            case 3:
                text = 'Хороший пароль';
                color = '#ffdd00';
                break;
            case 4:
                text = 'Надежный пароль';
                color = '#00c851';
                break;
        }

        strengthBar.style.width = `${strength * 25}%`;
        strengthBar.style.background = color;
        strengthText.textContent = text;
        strengthText.style.color = color;
    }

    validatePasswordMatch() {
        const password = this.registerPasswordInput.value;
        const confirmPassword = this.confirmPasswordInput.value;

        if (confirmPassword && password !== confirmPassword) {
            this.highlightError(this.confirmPasswordInput);
        } else if (confirmPassword) {
            this.clearError(this.confirmPasswordInput);
        }
    }

    setLoading(button, loading) {
        const btnText = button.querySelector('.btn-text');
        const btnLoading = button.querySelector('.btn-loading');
        if (loading) {
            btnText.style.display = 'none';
            btnLoading.style.display = 'inline';
            button.disabled = true;
        } else {
            btnText.style.display = 'inline';
            btnLoading.style.display = 'none';
            button.disabled = false;
        }
    }

    showFormMessage(form, message, type = 'info') {
        const existingMessage = form.querySelector('.auth-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `auth-message auth-message-${type}`;
        messageDiv.innerHTML = message;
        messageDiv.style.cssText = `padding: 15px; margin: 20px 0; border-radius: 5px; text-align: center; font-weight: 500;`;

        if (type === 'success') {
            messageDiv.style.background = '#d4edda';
            messageDiv.style.color = '#155724';
            messageDiv.style.border = '1px solid #c3e6cb';
        } else if (type === 'error') {
            messageDiv.style.background = '#f8d7da';
            messageDiv.style.color = '#721c24';
            messageDiv.style.border = '1px solid #f5c6cb';
        } else if (type === 'warning') {
            messageDiv.style.background = '#fff3cd';
            messageDiv.style.color = '#856404';
            messageDiv.style.border = '1px solid #ffeaa7';
        }

        form.insertBefore(messageDiv, form.firstChild);

        if (type === 'success') {
            setTimeout(() => messageDiv.remove(), 3000);
        }
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    new AuthPageManager();
});
