const header = document.querySelector<HTMLElement>('#site-header');
const hero = document.querySelector<HTMLElement>('.hero');
const contact = document.querySelector<HTMLElement>('#contact');

if (header && hero) {
  const observer = new IntersectionObserver(([entry]) => {
    header.classList.toggle('on-hero', entry.isIntersecting);
  }, { threshold: 0.08 });

  observer.observe(hero);
}

if (header && contact) {
  const contactObserver = new IntersectionObserver(([entry]) => {
    header.classList.toggle('at-contact', entry.isIntersecting);
  }, { threshold: 0.1 });

  contactObserver.observe(contact);
}

const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('#site-header nav a[href^="#"]')];
const navSections = navLinks.flatMap((link) => {
  const target = link.getAttribute('href');
  const section = target ? document.querySelector<HTMLElement>(target) : null;
  return section ? [section] : [];
});

if (navLinks.length && navSections.length) {
  const navigationObserver = new IntersectionObserver((entries) => {
    const activeEntry = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!activeEntry) return;

    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${activeEntry.target.id}`);
    });
  }, { threshold: [0.25, 0.5, 0.75] });

  navSections.forEach((section) => navigationObserver.observe(section));
}

const form = document.querySelector<HTMLFormElement>('#contact-form');
const formStatus = document.querySelector<HTMLElement>('#form-status');
const cooldownCookieName = 'rht_form_cooldown';
const cooldownDuration = 5 * 60 * 1000;
const successMessage = "I've received your message and will get back to you shortly. If you would like to follow up, email me directly.";
const failureMessage = "We weren't able to send your message. Please try again or email Rachel directly.";

const getCookie = (name: string) => {
  const cookie = document.cookie.split('; ').find((item) => item.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : null;
};

const setSubmissionCooldown = () => {
  const expiresAt = Date.now() + cooldownDuration;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${cooldownCookieName}=${expiresAt}; Max-Age=${cooldownDuration / 1000}; Path=/; SameSite=Lax${secure}`;
};

const formatPhoneNumber = (digits: string) => {
  if (digits.length < 4) return digits;
  if (digits.length < 7) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
};

if (form && formStatus) {
  const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const submitLabel = form.querySelector<HTMLElement>('.submit-label');
  const phoneInput = form.querySelector<HTMLInputElement>('#phone');
  const cooldownUntil = Number(getCookie(cooldownCookieName));

  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      const digits = phoneInput.value.replace(/\D/g, '').slice(0, 10);
      phoneInput.value = formatPhoneNumber(digits);
      phoneInput.setCustomValidity(digits.length > 0 && digits.length !== 10 ? 'Please enter a 10-digit phone number.' : '');
    });
  }

  if (Number.isFinite(cooldownUntil) && cooldownUntil > Date.now()) {
    form.hidden = true;
    formStatus.hidden = false;
    formStatus.textContent = successMessage;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!form.reportValidity()) return;

    formStatus.hidden = false;
    formStatus.className = 'form-status';
    formStatus.textContent = 'Sending your message…';
    form.hidden = true;

    if (submitButton) submitButton.disabled = true;
    if (submitLabel) submitLabel.textContent = 'Sending…';

    try {
      const response = await fetch(form.action, {
        method: form.method,
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      const responseData = await response.json().catch(() => null) as { errors?: Array<{ message?: string }> } | null;

      if (!response.ok) {
        const details = responseData?.errors?.map((error) => error.message).filter(Boolean).join(' ');
        throw new Error(details || failureMessage);
      }

      form.reset();
      setSubmissionCooldown();
      formStatus.classList.add('is-success');
      formStatus.textContent = successMessage;
      formStatus.focus();
    } catch (error) {
      form.hidden = false;
      formStatus.classList.add('is-error');
      formStatus.textContent = error instanceof Error ? error.message : failureMessage;

      if (submitButton) submitButton.disabled = false;
      if (submitLabel) submitLabel.textContent = 'Schedule with Rachel';
    }
  });
}
