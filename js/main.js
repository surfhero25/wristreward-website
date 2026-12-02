// WristReward - Main JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                const headerOffset = 80;
                const elementPosition = target.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    let lastScroll = 0;

    window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset;

        if (currentScroll > 100) {
            navbar.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
        } else {
            navbar.style.boxShadow = 'none';
        }

        lastScroll = currentScroll;
    });

    // Waitlist submission: the Worker endpoint is deliberately same-origin so it can be
    // attached later without exposing a third-party form destination in the page.
    const waitlistForm = document.getElementById('waitlist-form');
    if (waitlistForm) {
        const emailInput = document.getElementById('waitlist-email');
        const submitButton = waitlistForm.querySelector('button[type="submit"]');
        const status = document.getElementById('waitlist-status');
        const emailError = document.getElementById('waitlist-email-error');
        let emailTouched = false;

        const setEmailError = (show) => {
            emailInput.setAttribute('aria-invalid', String(show));
            emailError.hidden = !show;
        };

        const validateEmail = () => {
            const valid = emailInput.validity.valid;
            setEmailError(!valid);
            return valid;
        };

        emailError.hidden = true;

        emailInput.addEventListener('blur', () => {
            emailTouched = true;
            validateEmail();
        });

        emailInput.addEventListener('input', () => {
            if (emailTouched) validateEmail();
        });

        waitlistForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            emailTouched = true;
            if (!validateEmail()) {
                emailInput.focus();
                return;
            }

            status.textContent = '';
            submitButton.disabled = true;
            submitButton.textContent = 'Joining…';

            try {
                const response = await fetch(waitlistForm.action, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({
                        email: emailInput.value,
                        website: document.getElementById('waitlist-website').value
                    })
                });
                const result = await response.json().catch(() => ({}));
                if (!response.ok || !result.ok) {
                    throw new Error(result.error || 'The waitlist is not available yet. Please try again later.');
                }

                waitlistForm.hidden = true;
                status.classList.add('is-success');
                status.textContent = 'Thanks — you’re on the WristReward waitlist.';
            } catch (error) {
                status.classList.remove('is-success');
                status.textContent = error.message || 'We could not save your email. Please try again later.';
                submitButton.disabled = false;
                submitButton.textContent = 'Join Waitlist';
            }
        });
    }

    // Animate elements on scroll
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe elements for animation
    document.querySelectorAll('.step, .partner-card, .badge, .feature-list li').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });

    // Add animate-in class styles
    const style = document.createElement('style');
    style.textContent = `
        .animate-in {
            opacity: 1 !important;
            transform: translateY(0) !important;
        }
    `;
    document.head.appendChild(style);

    // Mobile menu toggle (for future implementation)
    // const menuToggle = document.querySelector('.menu-toggle');
    // const navLinks = document.querySelector('.nav-links');
    // if (menuToggle && navLinks) {
    //     menuToggle.addEventListener('click', () => {
    //         navLinks.classList.toggle('active');
    //     });
    // }

    console.log('WristReward website loaded successfully');
});
