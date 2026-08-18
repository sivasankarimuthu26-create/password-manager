// Main Application Logic for Password Manager

class PasswordManagerApp {
    constructor() {
        this.storage = window.storage;
        this.currentEditId = null;
        this.isLoggedIn = false;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.checkMasterPassword();
    }

    setupEventListeners() {
        // Master Password Setup
        document.getElementById('setMasterPasswordBtn').addEventListener('click', () => this.setMasterPassword());

        // Master Password Login
        document.getElementById('unlockBtn').addEventListener('click', () => this.unlockApp());
        document.getElementById('loginPassword').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.unlockApp();
        });

        // Add Password Button
        document.getElementById('addPasswordBtn').addEventListener('click', () => this.openPasswordModal());

        // Password Form
        document.getElementById('passwordForm').addEventListener('submit', (e) => this.savePassword(e));
        document.getElementById('cancelBtn').addEventListener('click', () => this.closePasswordModal());
        document.getElementById('togglePassword').addEventListener('click', () => this.togglePasswordVisibility());

        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => this.filterPasswords(e.target.value));

        // Logout
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
    }

    checkMasterPassword() {
        if (this.storage.getMasterPassword()) {
            // Master password exists, show login
            document.getElementById('masterPasswordLogin').classList.remove('hidden');
            document.getElementById('masterPasswordSetup').classList.add('hidden');
            document.getElementById('mainApp').classList.add('hidden');
        } else {
            // No master password, show setup
            document.getElementById('masterPasswordSetup').classList.remove('hidden');
            document.getElementById('masterPasswordLogin').classList.add('hidden');
            document.getElementById('mainApp').classList.add('hidden');
        }
    }

    setMasterPassword() {
        const password = document.getElementById('masterPasswordInput').value;
        const confirm = document.getElementById('masterPasswordConfirm').value;

        if (!password || !confirm) {
            Toast.show('Please fill in all fields', 'error');
            return;
        }

        if (password !== confirm) {
            Toast.show('Passwords do not match', 'error');
            return;
        }

        if (password.length < 8) {
            Toast.show('Master password must be at least 8 characters', 'error');
            return;
        }

        try {
            this.storage.setMasterPassword(password);
            this.storage.setCurrentMasterPassword(password);
            Toast.show('Master password set successfully!', 'success');
            
            // Move to app
            setTimeout(() => {
                this.isLoggedIn = true;
                this.showApp();
            }, 500);
        } catch (error) {
            Toast.show('Error setting master password: ' + error.message, 'error');
        }
    }

    unlockApp() {
        const password = document.getElementById('loginPassword').value;

        if (!password) {
            Toast.show('Please enter your master password', 'error');
            return;
        }

        if (!this.storage.verifyMasterPassword(password)) {
            Toast.show('Incorrect master password', 'error');
            return;
        }

        this.storage.setCurrentMasterPassword(password);
        this.isLoggedIn = true;
        document.getElementById('loginPassword').value = '';
        this.showApp();
        Toast.show('Welcome back!', 'success');
    }

    showApp() {
        document.getElementById('mainApp').classList.remove('hidden');
        document.getElementById('masterPasswordLogin').classList.add('hidden');
        document.getElementById('masterPasswordSetup').classList.add('hidden');
        this.renderPasswordList();
    }

    logout() {
        if (confirm('Are you sure you want to logout? Your passwords will remain encrypted.')) {
            this.isLoggedIn = false;
            this.storage.clearCurrentMasterPassword();
            this.checkMasterPassword();
            document.getElementById('searchInput').value = '';
            Toast.show('Logged out successfully', 'success');
        }
    }

    openPasswordModal() {
        this.currentEditId = null;
        document.getElementById('modalTitle').textContent = 'Add New Password';
        document.getElementById('passwordForm').reset();
        document.getElementById('passwordModal').classList.remove('hidden');
    }

    closePasswordModal() {
        document.getElementById('passwordModal').classList.add('hidden');
        this.currentEditId = null;
        document.getElementById('passwordForm').reset();
    }

    togglePasswordVisibility() {
        const input = document.getElementById('password');
        const button = document.getElementById('togglePassword');
        if (input.type === 'password') {
            input.type = 'text';
            button.textContent = '🙈';
        } else {
            input.type = 'password';
            button.textContent = '👁️';
        }
    }

    savePassword(e) {
        e.preventDefault();

        const formData = {
            siteName: document.getElementById('siteName').value,
            username: document.getElementById('username').value,
            password: document.getElementById('password').value,
            notes: document.getElementById('notes').value
        };

        try {
            if (this.currentEditId) {
                // Update existing password
                this.storage.updatePassword(this.currentEditId, {
                    siteName: formData.siteName,
                    username: formData.username,
                    password: formData.password,
                    notes: formData.notes
                });
                Toast.show('Password updated successfully!', 'success');
            } else {
                // Add new password
                this.storage.addPassword(formData);
                Toast.show('Password saved successfully!', 'success');
            }

            this.closePasswordModal();
            this.renderPasswordList();
        } catch (error) {
            Toast.show('Error: ' + error.message, 'error');
        }
    }

    editPassword(id) {
        try {
            const entry = this.storage.getPassword(id);
            if (!entry) return;

            this.currentEditId = id;
            document.getElementById('modalTitle').textContent = 'Edit Password';
            document.getElementById('siteName').value = entry.siteName;
            document.getElementById('username').value = entry.username;
            document.getElementById('password').value = entry.password;
            document.getElementById('notes').value = entry.notes;
            document.getElementById('password').type = 'password';
            document.getElementById('togglePassword').textContent = '👁️';

            document.getElementById('passwordModal').classList.remove('hidden');
        } catch (error) {
            Toast.show('Error loading password: ' + error.message, 'error');
        }
    }

    deletePassword(id) {
        if (confirm('Are you sure you want to delete this password? This cannot be undone.')) {
            try {
                this.storage.deletePassword(id);
                Toast.show('Password deleted successfully', 'success');
                this.renderPasswordList();
            } catch (error) {
                Toast.show('Error: ' + error.message, 'error');
            }
        }
    }

    async copyToClipboard(text, button) {
        const success = await ClipboardUtils.copyToClipboard(text);
        if (success) {
            button.textContent = '✓ Copied';
            button.classList.add('copied');
            setTimeout(() => {
                button.textContent = 'Copy';
                button.classList.remove('copied');
            }, 2000);
        } else {
            Toast.show('Failed to copy to clipboard', 'error');
        }
    }

    filterPasswords(query) {
        if (!this.isLoggedIn) return;

        try {
            if (!query.trim()) {
                this.renderPasswordList();
                return;
            }

            const filtered = this.storage.searchPasswords(query);
            this.renderPasswordCards(filtered);
        } catch (error) {
            Toast.show('Error searching passwords: ' + error.message, 'error');
        }
    }

    renderPasswordList() {
        if (!this.isLoggedIn) return;

        try {
            const passwords = this.storage.getAllPasswordsDecrypted();
            this.renderPasswordCards(passwords);
        } catch (error) {
            Toast.show('Error loading passwords: ' + error.message, 'error');
        }
    }

    renderPasswordCards(passwords) {
        const container = document.getElementById('passwordList');
        const emptyState = document.getElementById('emptyState');

        if (passwords.length === 0) {
            emptyState.classList.remove('hidden');
            container.innerHTML = '';
            return;
        }

        emptyState.classList.add('hidden');
        container.innerHTML = passwords.map(entry => this.createPasswordCard(entry)).join('');

        // Attach event listeners to buttons
        passwords.forEach(entry => {
            const card = container.querySelector(`[data-id="${entry.id}"]`);
            if (card) {
                const copyBtn = card.querySelector('.copy-btn');
                const revealBtn = card.querySelector('.reveal-btn');
                const editBtn = card.querySelector('.edit-btn');
                const deleteBtn = card.querySelector('.delete-btn');

                copyBtn.addEventListener('click', () => this.copyToClipboard(entry.password, copyBtn));
                revealBtn.addEventListener('click', () => this.togglePasswordReveal(card, entry));
                editBtn.addEventListener('click', () => this.editPassword(entry.id));
                deleteBtn.addEventListener('click', () => this.deletePassword(entry.id));
            }
        });
    }

    togglePasswordReveal(card, entry) {
        const revealBtn = card.querySelector('.reveal-btn');
        const passwordSpan = card.querySelector('.password-value');
        const isMasked = passwordSpan.classList.contains('password-masked');

        if (isMasked) {
            passwordSpan.textContent = entry.password;
            passwordSpan.classList.remove('password-masked');
            revealBtn.textContent = 'Hide';
        } else {
            passwordSpan.textContent = '●'.repeat(entry.password.length);
            passwordSpan.classList.add('password-masked');
            revealBtn.textContent = 'Show';
        }
    }

    createPasswordCard(entry) {
        const maskedPassword = '●'.repeat(entry.password.length);
        const createdDate = DateUtils.formatDate(entry.createdAt);

        return `
            <div class="password-card" data-id="${entry.id}">
                <div class="password-card-header">
                    <h3>${entry.siteName}</h3>
                </div>

                <div class="password-field">
                    <label>Username/Email</label>
                    <div class="password-field-content">
                        <span>${entry.username}</span>
                    </div>
                </div>

                <div class="password-field">
                    <label>Password</label>
                    <div class="password-field-content">
                        <span class="password-value password-masked">${maskedPassword}</span>
                    </div>
                </div>

                ${entry.notes ? `
                    <div class="password-field">
                        <label>Notes</label>
                        <div class="password-field-content">
                            <span>${entry.notes}</span>
                        </div>
                    </div>
                ` : ''}

                <div class="password-field">
                    <label>Created</label>
                    <div class="password-field-content">
                        <span>${createdDate}</span>
                    </div>
                </div>

                <div class="password-card-actions">
                    <button class="btn btn-primary copy-btn">Copy Password</button>
                    <button class="btn btn-secondary reveal-btn">Show</button>
                    <button class="btn btn-secondary edit-btn">Edit</button>
                    <button class="btn btn-danger delete-btn">Delete</button>
                </div>
            </div>
        `;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new PasswordManagerApp();
});