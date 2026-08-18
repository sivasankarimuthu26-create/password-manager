// Utility Functions for Password Manager

// Simple encryption/decryption using base64 and character shifting
// Note: This is for LEARNING purposes only. For production, use crypto libraries!

class SimpleEncryption {
    static encode(str, key) {
        let result = '';
        for (let i = 0; i < str.length; i++) {
            result += String.fromCharCode(str.charCodeAt(i) ^ key.charCodeAt(i % key.length));
        }
        return btoa(result); // Convert to base64
    }

    static decode(encoded, key) {
        try {
            const str = atob(encoded); // Convert from base64
            let result = '';
            for (let i = 0; i < str.length; i++) {
                result += String.fromCharCode(str.charCodeAt(i) ^ key.charCodeAt(i % key.length));
            }
            return result;
        } catch (e) {
            console.error('Decryption failed:', e);
            return null;
        }
    }

    static hashPassword(password) {
        // Simple hash function (not secure for production)
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(16);
    }
}

// Password Strength Meter
class PasswordStrength {
    static calculate(password) {
        if (!password) return { score: 0, label: 'No password' };

        let score = 0;
        const feedback = [];

        // Length checks
        if (password.length >= 8) score += 20;
        if (password.length >= 12) score += 10;
        if (password.length >= 16) score += 10;

        // Character variety checks
        if (/[a-z]/.test(password)) {
            score += 20;
        } else {
            feedback.push('Add lowercase letters');
        }

        if (/[A-Z]/.test(password)) {
            score += 20;
        } else {
            feedback.push('Add uppercase letters');
        }

        if (/[0-9]/.test(password)) {
            score += 10;
        } else {
            feedback.push('Add numbers');
        }

        if (/[^a-zA-Z0-9]/.test(password)) {
            score += 20;
        } else {
            feedback.push('Add special characters');
        }

        let label = 'Weak';
        if (score >= 80) label = 'Strong';
        else if (score >= 60) label = 'Good';
        else if (score >= 40) label = 'Fair';

        return { score: Math.min(score, 100), label, feedback };
    }
}

// Clipboard Utilities
class ClipboardUtils {
    static async copyToClipboard(text) {
        try {
            // Modern API
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            } else {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = text;
                textArea.style.position = 'fixed';
                textArea.style.left = '-999999px';
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                return true;
            }
        } catch (err) {
            console.error('Failed to copy to clipboard:', err);
            return false;
        }
    }
}

// Validation Utilities
class Validation {
    static validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    static validatePassword(password, minLength = 6) {
        return password && password.length >= minLength;
    }

    static validatePasswordEntry(entry) {
        const errors = [];

        if (!entry.siteName || entry.siteName.trim() === '') {
            errors.push('Website/App name is required');
        }

        if (!entry.username || entry.username.trim() === '') {
            errors.push('Username/Email is required');
        }

        if (!entry.password || entry.password.length === 0) {
            errors.push('Password is required');
        }

        return { valid: errors.length === 0, errors };
    }
}

// Date Utilities
class DateUtils {
    static formatDate(date) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(date).toLocaleDateString('en-US', options);
    }

    static getTimeAgo(date) {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        const intervals = {
            year: 31536000,
            month: 2592000,
            week: 604800,
            day: 86400,
            hour: 3600,
            minute: 60
        };

        for (const [name, secondsInInterval] of Object.entries(intervals)) {
            const interval = Math.floor(seconds / secondsInInterval);
            if (interval >= 1) {
                return interval === 1 ? `1 ${name} ago` : `${interval} ${name}s ago`;
            }
        }

        return 'Just now';
    }
}

// UUID Generator (simple)
class UUIDGenerator {
    static generate() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }
}

// DOM Helpers
class DOMHelpers {
    static show(element) {
        if (element) element.classList.remove('hidden');
    }

    static hide(element) {
        if (element) element.classList.add('hidden');
    }

    static toggle(element) {
        if (element) element.classList.toggle('hidden');
    }

    static addClass(element, className) {
        if (element) element.classList.add(className);
    }

    static removeClass(element, className) {
        if (element) element.classList.remove(className);
    }

    static hasClass(element, className) {
        return element ? element.classList.contains(className) : false;
    }

    static setAttr(element, attr, value) {
        if (element) element.setAttribute(attr, value);
    }

    static getAttr(element, attr) {
        return element ? element.getAttribute(attr) : null;
    }

    static setHTML(element, html) {
        if (element) element.innerHTML = html;
    }

    static setText(element, text) {
        if (element) element.textContent = text;
    }

    static on(element, event, handler) {
        if (element) element.addEventListener(event, handler);
    }

    static off(element, event, handler) {
        if (element) element.removeEventListener(event, handler);
    }
}

// Toast Notification
class Toast {
    static show(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 15px 20px;
            background-color: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            border-radius: 6px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
            z-index: 2000;
            animation: slideInUp 0.3s ease;
        `;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'slideOutDown 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }
}

// Export utilities
window.SimpleEncryption = SimpleEncryption;
window.PasswordStrength = PasswordStrength;
window.ClipboardUtils = ClipboardUtils;
window.Validation = Validation;
window.DateUtils = DateUtils;
window.UUIDGenerator = UUIDGenerator;
window.DOMHelpers = DOMHelpers;
window.Toast = Toast;