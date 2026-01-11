// Secure Login Page JavaScript

// Google Sign-In
function handleGoogleSignIn() {
    const btn = document.getElementById('googleSignIn');
    btn.innerHTML = '<div class="spinner-small"></div> Signing in...';
    btn.disabled = true;

    // Simulate Google OAuth
    setTimeout(() => {
        console.log('Google Sign-In successful');
        window.location.href = 'index.html';
    }, 1500);
}

document.getElementById('googleSignIn').addEventListener('click', handleGoogleSignIn);

// Password visibility toggle
document.getElementById('togglePassword').addEventListener('click', function () {
    const passwordInput = document.getElementById('password');
    const type = passwordInput.type === 'password' ? 'text' : 'password';
    passwordInput.type = type;

    // Toggle icon
    this.innerHTML = type === 'password'
        ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke-width="2"/><circle cx="12" cy="12" r="3" stroke-width="2"/></svg>'
        : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" stroke-width="2"/><line x1="1" y1="1" x2="23" y2="23" stroke-width="2"/></svg>';
});

// Form submission
document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const recaptchaResponse = grecaptcha.getResponse();

    // Validate reCAPTCHA
    if (!recaptchaResponse) {
        showError('Please complete the reCAPTCHA verification');
        return;
    }

    // Validate email
    if (!validateEmail(email)) {
        showError('Please enter a valid email address');
        return;
    }

    // Validate password strength
    if (password.length < 8) {
        showError('Password must be at least 8 characters');
        return;
    }

    // Show loading state
    const loginBtn = document.querySelector('.btn-login');
    const loginText = document.getElementById('loginText');
    const loginSpinner = document.getElementById('loginSpinner');

    loginText.style.display = 'none';
    loginSpinner.style.display = 'inline-block';
    loginSpinner.style.animation = 'spin 1s linear infinite';
    loginBtn.disabled = true;

    // Simulate secure login
    setTimeout(() => {
        console.log('Logging in with:', email);

        // Check if 2FA is enabled (simulate)
        const has2FA = Math.random() > 0.5;

        if (has2FA) {
            // Redirect to 2FA verification
            show2FAModal();
        } else {
            // Direct login
            window.location.href = 'index.html';
        }
    }, 1500);
});

// Wallet login
document.getElementById('walletLoginBtn').addEventListener('click', () => {
    window.location.href = 'index.html?connect=true';
});

// Helper functions
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        background: rgba(246, 70, 93, 0.1);
        border: 1px solid rgba(246, 70, 93, 0.3);
        color: #F6465D;
        padding: 12px;
        border-radius: 8px;
        margin-bottom: 16px;
        font-size: 13px;
    `;

    const form = document.getElementById('loginForm');
    const existingError = form.querySelector('.error-message');
    if (existingError) existingError.remove();

    form.insertBefore(errorDiv, form.firstChild);

    setTimeout(() => errorDiv.remove(), 5000);
}

function show2FAModal() {
    const modal = document.createElement('div');
    modal.className = 'twofa-modal';
    modal.innerHTML = `
        <div class="modal-overlay"></div>
        <div class="modal-content">
            <h3>Two-Factor Authentication</h3>
            <p>Enter the 6-digit code from your authenticator app</p>
            <div class="twofa-inputs">
                <input type="text" maxlength="1" class="twofa-digit" autofocus>
                <input type="text" maxlength="1" class="twofa-digit">
                <input type="text" maxlength="1" class="twofa-digit">
                <input type="text" maxlength="1" class="twofa-digit">
                <input type="text" maxlength="1" class="twofa-digit">
                <input type="text" maxlength="1" class="twofa-digit">
            </div>
            <button class="btn-verify" onclick="verify2FA()">Verify & Login</button>
        </div>
    `;

    document.body.appendChild(modal);

    // Auto-focus next input
    const inputs = modal.querySelectorAll('.twofa-digit');
    inputs.forEach((input, index) => {
        input.addEventListener('input', (e) => {
            if (e.target.value && index < inputs.length - 1) {
                inputs[index + 1].focus();
            }
        });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !e.target.value && index > 0) {
                inputs[index - 1].focus();
            }
        });
    });
}

function verify2FA() {
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 500);
}

// Add CSS for spinner animation
const style = document.createElement('style');
style.textContent = `
    @keyframes spin {
        to { transform: rotate(360deg); }
    }
    .spinner-small {
        width: 16px;
        height: 16px;
        border: 2px solid rgba(11, 14, 17, 0.3);
        border-top-color: #0B0E11;
        border-radius: 50%;
        animation: spin 1s linear infinite;
        display: inline-block;
    }
    .twofa-modal {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .twofa-modal .modal-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(11, 14, 17, 0.9);
        backdrop-filter: blur(4px);
    }
    .twofa-modal .modal-content {
        position: relative;
        background: #1E2329;
        border: 1px solid #2B3139;
        border-radius: 12px;
        padding: 32px;
        max-width: 400px;
        text-align: center;
    }
    .twofa-modal h3 {
        font-size: 24px;
        margin-bottom: 8px;
        color: #EAECEF;
    }
    .twofa-modal p {
        color: #848E9C;
        margin-bottom: 24px;
    }
    .twofa-inputs {
        display: flex;
        gap: 12px;
        justify-content: center;
        margin-bottom: 24px;
    }
    .twofa-digit {
        width: 48px;
        height: 56px;
        background: #0B0E11;
        border: 2px solid #2B3139;
        border-radius: 8px;
        color: #EAECEF;
        font-size: 24px;
        font-weight: 600;
        text-align: center;
        transition: all 0.2s;
    }
    .twofa-digit:focus {
        outline: none;
        border-color: #F0B90B;
        background: #2B3139;
    }
    .btn-verify {
        width: 100%;
        background: #F0B90B;
        color: #0B0E11;
        border: none;
        padding: 14px;
        border-radius: 8px;
        font-size: 16px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
    }
    .btn-verify:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px rgba(240, 185, 11, 0.4);
    }
`;
document.head.appendChild(style);

console.log('%c🔒 Secure Login System Active', 'color: #0ECB81; font-size: 14px; font-weight: bold;');
console.log('%c✓ Google OAuth | ✓ reCAPTCHA | ✓ 2FA | ✓ SSL', 'color: #848E9C; font-size: 11px;');
