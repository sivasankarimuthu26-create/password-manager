// Storage Management for Password Manager

class PasswordStorage {
    constructor() {
        this.storageKey = 'passwordManager';
        this.masterPasswordKey = 'masterPasswordHash';
        this.currentMasterPassword = null;
    }

    // Initialize storage
    init() {
        if (!this.getMasterPassword()) {
            return false; // Master password not set
        }
        return true;
    }

    // Master Password Management
    setMasterPassword(password) {
        const hash = SimpleEncryption.hashPassword(password);
        localStorage.setItem(this.masterPasswordKey, hash);
        this.currentMasterPassword = password;
        return true;
    }

    getMasterPassword() {
        return localStorage.getItem(this.masterPasswordKey);
    }

    verifyMasterPassword(password) {
        const storedHash = this.getMasterPassword();
        if (!storedHash) return false;
        const inputHash = SimpleEncryption.hashPassword(password);
        return storedHash === inputHash;
    }

    setCurrentMasterPassword(password) {
        this.currentMasterPassword = password;
    }

    clearCurrentMasterPassword() {
        this.currentMasterPassword = null;
    }

    // Password Entry Management
    addPassword(entry) {
        if (!this.currentMasterPassword) {
            throw new Error('Master password not set');
        }

        // Validate entry
        const validation = Validation.validatePasswordEntry(entry);
        if (!validation.valid) {
            throw new Error(validation.errors.join(', '));
        }

        // Create new entry with metadata
        const newEntry = {
            id: UUIDGenerator.generate(),
            siteName: entry.siteName.trim(),
            username: entry.username.trim(),
            password: entry.password, // Will be encrypted before storage
            notes: entry.notes ? entry.notes.trim() : '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Encrypt sensitive fields
        newEntry.password = SimpleEncryption.encode(newEntry.password, this.currentMasterPassword);

        // Get existing entries
        let entries = this.getAllPasswordsDecrypted();
        entries.push(newEntry);

        // Save to localStorage
        localStorage.setItem(this.storageKey, JSON.stringify(entries));

        return newEntry;
    }

    getPassword(id) {
        if (!this.currentMasterPassword) {
            throw new Error('Master password not set');
        }

        const entries = JSON.parse(localStorage.getItem(this.storageKey)) || [];
        const entry = entries.find(e => e.id === id);

        if (entry) {
            // Decrypt password
            entry.password = SimpleEncryption.decode(entry.password, this.currentMasterPassword);
        }

        return entry;
    }

    getAllPasswordsEncrypted() {
        return JSON.parse(localStorage.getItem(this.storageKey)) || [];
    }

    getAllPasswordsDecrypted() {
        if (!this.currentMasterPassword) {
            throw new Error('Master password not set');
        }

        const entries = this.getAllPasswordsEncrypted();
        return entries.map(entry => ({
            ...entry,
            password: SimpleEncryption.decode(entry.password, this.currentMasterPassword)
        }));
    }

    updatePassword(id, updates) {
        if (!this.currentMasterPassword) {
            throw new Error('Master password not set');
        }

        const entries = JSON.parse(localStorage.getItem(this.storageKey)) || [];
        const index = entries.findIndex(e => e.id === id);

        if (index === -1) {
            throw new Error('Password entry not found');
        }

        // Update fields
        entries[index] = {
            ...entries[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };

        // Re-encrypt password if it was updated
        if (updates.password && updates.password !== entries[index].password) {
            entries[index].password = SimpleEncryption.encode(updates.password, this.currentMasterPassword);
        }

        localStorage.setItem(this.storageKey, JSON.stringify(entries));
        return entries[index];
    }

    deletePassword(id) {
        let entries = JSON.parse(localStorage.getItem(this.storageKey)) || [];
        entries = entries.filter(e => e.id !== id);
        localStorage.setItem(this.storageKey, JSON.stringify(entries));
        return true;
    }

    deleteAllPasswords() {
        localStorage.removeItem(this.storageKey);
        return true;
    }

    // Search and Filter
    searchPasswords(query) {
        if (!this.currentMasterPassword) {
            throw new Error('Master password not set');
        }

        const entries = this.getAllPasswordsDecrypted();
        const lowerQuery = query.toLowerCase();

        return entries.filter(entry =>
            entry.siteName.toLowerCase().includes(lowerQuery) ||
            entry.username.toLowerCase().includes(lowerQuery) ||
            entry.notes.toLowerCase().includes(lowerQuery)
        );
    }

    // Data Export/Import
    exportData() {
        if (!this.currentMasterPassword) {
            throw new Error('Master password not set');
        }

        const entries = this.getAllPasswordsDecrypted();
        return JSON.stringify(entries, null, 2);
    }

    exportAsCSV() {
        if (!this.currentMasterPassword) {
            throw new Error('Master password not set');
        }

        const entries = this.getAllPasswordsDecrypted();
        let csv = 'Website,Username,Password,Notes,Created,Updated\n';

        entries.forEach(entry => {
            const escaped = (str) => `"${(str || '').replace(/"/g, '""')}"`;
            csv += `${escaped(entry.siteName)},${escaped(entry.username)},${escaped(entry.password)},${escaped(entry.notes)},${entry.createdAt},${entry.updatedAt}\n`;
        });

        return csv;
    }

    importData(jsonString) {
        if (!this.currentMasterPassword) {
            throw new Error('Master password not set');
        }

        try {
            const importedEntries = JSON.parse(jsonString);

            if (!Array.isArray(importedEntries)) {
                throw new Error('Invalid data format');
            }

            let entries = this.getAllPasswordsEncrypted();

            // Add imported entries
            importedEntries.forEach(entry => {
                const newEntry = {
                    id: entry.id || UUIDGenerator.generate(),
                    siteName: entry.siteName,
                    username: entry.username,
                    password: SimpleEncryption.encode(entry.password, this.currentMasterPassword),
                    notes: entry.notes || '',
                    createdAt: entry.createdAt || new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                entries.push(newEntry);
            });

            localStorage.setItem(this.storageKey, JSON.stringify(entries));
            return true;
        } catch (error) {
            throw new Error('Failed to import data: ' + error.message);
        }
    }

    // Storage Statistics
    getStats() {
        const entries = this.getAllPasswordsEncrypted();
        const totalSize = JSON.stringify(localStorage).length;

        return {
            totalPasswords: entries.length,
            storageUsed: totalSize,
            storageLimit: 5 * 1024 * 1024, // ~5MB (browser limit)
            percentUsed: (totalSize / (5 * 1024 * 1024) * 100).toFixed(2)
        };
    }

    // Clear all data
    clearAllData() {
        localStorage.removeItem(this.storageKey);
        localStorage.removeItem(this.masterPasswordKey);
        this.currentMasterPassword = null;
    }
}

// Create global instance
window.storage = new PasswordStorage();