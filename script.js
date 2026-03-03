// Waitlist Form Handler
// ============================================
// CONFIGURATION: Replace with your Google Apps Script Web App URL
// See google-apps-script/SETUP.md for setup instructions
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxFD_orS0hCmMwLew5CPzLxoVq9IWlktzDy8PkGurnLlqjax6NdgeahKDqXK7VHPR0E7Q/exec';
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('waitlist-form');
    const signupPage = document.getElementById('signup-page');
    const thankyouPage = document.getElementById('thankyou-page');
    const submissionCountEl = document.getElementById('submission-count');

    // Initialize submission count from localStorage (fallback)
    let submissionCount = parseInt(localStorage.getItem('threadbase_submission_count')) || 0;

    // Form submission handler
    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        // Validate form
        if (!validateForm()) {
            return;
        }

        // Show loading state
        const submitBtn = form.querySelector('.submit-btn');
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;

        // Collect form data
        const formData = {
            email: document.getElementById('email').value.trim(),
            firstName: document.getElementById('firstName').value.trim(),
            companyName: document.getElementById('companyName').value.trim(),
            teamSize: document.getElementById('teamSize').value,
            tools: Array.from(document.querySelectorAll('input[name="tools"]:checked')).map(cb => cb.value),
            biggestPain: document.getElementById('biggestPain').value,
            submittedAt: new Date().toISOString()
        };

        try {
            // Check if Google Script URL is configured
            if (GOOGLE_SCRIPT_URL.includes('YOUR_SCRIPT_ID')) {
                console.warn('Google Script URL not configured. Using localStorage fallback.');
                // Fallback to localStorage for testing
                await handleLocalFallback(formData);
            } else {
                // Send to Google Sheets
                await submitToGoogleSheets(formData);
            }

            // Show thank you page
            showThankYouPage(submissionCount + 1);

            // Reset form
            form.reset();
        } catch (error) {
            console.error('Submission error:', error);
            alert('Something went wrong. Please try again.');
        } finally {
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
        }
    });

    /**
     * Submit form data to Google Sheets via Apps Script
     * Uses no-cors mode since Google Script doesn't support CORS headers
     */
    async function submitToGoogleSheets(data) {
        // Convert data to URL-encoded format
        const formData = new URLSearchParams();
        formData.append('email', data.email);
        formData.append('firstName', data.firstName);
        formData.append('companyName', data.companyName);
        formData.append('teamSize', data.teamSize);
        formData.append('tools', JSON.stringify(data.tools));
        formData.append('biggestPain', data.biggestPain);
        formData.append('submittedAt', data.submittedAt);

        try {
            // Try with cors mode first (won't work with Google Script but try anyway)
            const response = await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formData.toString()
            });

            if (response.ok) {
                const result = await response.json();
                if (result.success) {
                    submissionCount = result.submissionCount;
                    localStorage.setItem('threadbase_submission_count', submissionCount);
                    storeSubmission(data);
                    return result;
                }
            }
        } catch (e) {
            // Expected to fail due to CORS - continue to no-cors fallback
            console.log('CORS restriction detected, using no-cors mode');
        }

        // Fallback: Use no-cors mode (sends data but can't read response)
        await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: formData.toString()
        });

        // Data was sent - update count locally
        submissionCount++;
        localStorage.setItem('threadbase_submission_count', submissionCount);
        storeSubmission(data);

        console.log('Data sent to Google Sheets successfully (no-cors mode)');
        
        return {
            success: true,
            submissionCount: submissionCount,
            mode: 'no-cors'
        };
    }

    /**
     * Fallback handler when Google Script is not configured
     */
    async function handleLocalFallback(data) {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Increment submission count
        submissionCount++;
        localStorage.setItem('threadbase_submission_count', submissionCount);

        // Store submission data locally
        storeSubmission(data);

        return { success: true, submissionCount: submissionCount };
    }

    // Form validation
    function validateForm() {
        let isValid = true;

        // Clear previous errors
        document.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
        document.querySelectorAll('.error-message').forEach(el => el.remove());

        // Validate email
        const email = document.getElementById('email');
        if (!email.value.trim() || !isValidEmail(email.value)) {
            showError(email, 'Please enter a valid email address');
            isValid = false;
        }

        // Validate first name
        const firstName = document.getElementById('firstName');
        if (!firstName.value.trim()) {
            showError(firstName, 'First name is required');
            isValid = false;
        }

        return isValid;
    }

    // Email validation helper
    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    // Show error on field
    function showError(field, message) {
        field.classList.add('error');
        const errorEl = document.createElement('div');
        errorEl.className = 'error-message';
        errorEl.textContent = message;
        field.parentNode.appendChild(errorEl);
    }

    // Store submission (local backup)
    function storeSubmission(data) {
        let submissions = JSON.parse(localStorage.getItem('threadbase_submissions')) || [];
        submissions.push(data);
        localStorage.setItem('threadbase_submissions', JSON.stringify(submissions));
        console.log('Submission stored:', data);
    }

    // Show thank you page
    function showThankYouPage(count) {
        signupPage.classList.remove('active');
        thankyouPage.classList.add('active');
        submissionCountEl.textContent = count;

        // Add animation to the count
        animateNumber(submissionCountEl, count);
    }

    // Animate number counting up
    function animateNumber(element, target) {
        let current = 0;
        const increment = Math.ceil(target / 20);
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                element.textContent = target;
                clearInterval(timer);
            } else {
                element.textContent = current;
            }
        }, 30);
    }

    // Input focus effects - clear errors on input
    document.querySelectorAll('input, select').forEach(field => {
        field.addEventListener('input', function() {
            this.classList.remove('error');
            const errorMsg = this.parentNode.querySelector('.error-message');
            if (errorMsg) {
                errorMsg.remove();
            }
        });
    });
});

// Social share functions
function shareTwitter() {
    const text = encodeURIComponent('I just joined the Threadbase waitlist! Excited to replace meetings with smart async threads. Join me! 🚀');
    const url = encodeURIComponent(window.location.href);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank', 'width=600,height=400');
}

function shareLinkedIn() {
    const url = encodeURIComponent(window.location.href);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`, '_blank', 'width=600,height=400');
}

// Utility function to get all submissions (for admin purposes)
function getAllSubmissions() {
    return JSON.parse(localStorage.getItem('threadbase_submissions')) || [];
}

// Utility function to reset count (for testing)
function resetSubmissions() {
    localStorage.removeItem('threadbase_submission_count');
    localStorage.removeItem('threadbase_submissions');
    console.log('Submissions reset');
}
