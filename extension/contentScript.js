// Content script that fills job application forms with structured data.
const ALLOWED_ORIGINS = ['http://localhost:5173'];

const isValidString = (value) => typeof value === 'string' && value.trim().length > 0;

const handleExtensionSync = (event) => {
  if (event.source !== window) return;
  if (!ALLOWED_ORIGINS.includes(event.origin)) return;

  const { type, payload } = event.data || {};
  if (type !== 'JAA_EXTENSION_SYNC') return;

  const authToken = payload?.auth_token;
  const jobDescription = payload?.job_description;

  if (!isValidString(authToken) || !isValidString(jobDescription)) {
    console.warn('[Autofill] Sync message missing required fields');
    return;
  }

  chrome.storage.local
    .set({ auth_token: authToken, job_description: jobDescription })
    .then(() => {
      console.info('[Autofill] Extension settings updated from web app');
    })
    .catch((error) => {
      console.error('[Autofill] Failed to save extension settings', error);
    });
};

window.addEventListener('message', handleExtensionSync);

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'AUTOFILL_PAGE') {
    return;
  }

  const payload = message?.data || message?.payload || {};
  const data = {
    full_name: payload.full_name || payload.fullName || 'Autofill preview',
    email: payload.email || 'autofill@example.com',
    phone: payload.phone || payload.phone_number || '555-555-5555',
    location: payload.location || 'Remote',
    linkedin: payload.linkedin || payload.linkedin_url || 'https://linkedin.com',
    portfolio: payload.portfolio || payload.portfolio_url || 'https://portfolio.com',
    summary: payload.summary || payload.resume_summary || 'Autofill preview summary',
  };

  // Map of autofill keys to labels/synonyms. Extend this list to improve matching.
  const FIELD_SYNONYMS = {
    full_name: ['full name', 'name', 'applicant name', 'legal name'],
    email: ['email', 'email address', 'e-mail'],
    phone: ['phone', 'phone number', 'mobile', 'cell', 'telephone'],
    location: ['location', 'city', 'country', 'address', 'region'],
    linkedin: ['linkedin', 'linked in', 'linkedin profile'],
    portfolio: ['portfolio', 'website', 'personal site', 'homepage', 'portfolio url'],
    summary: ['summary', 'about me', 'profile', 'cover letter', 'bio', 'introduction'],
  };

  const elements = Array.from(document.querySelectorAll('input, textarea, select'));
  const matches = [];

  const normalize = (value) =>
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  const getLabelText = (element) => {
    const id = element.getAttribute('id');
    if (id) {
      const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
      if (label?.textContent) return label.textContent;
    }
    const parentLabel = element.closest('label');
    if (parentLabel?.textContent) return parentLabel.textContent;
    return '';
  };

  const buildFieldText = (element) =>
    [
      element.getAttribute('name'),
      element.getAttribute('id'),
      element.getAttribute('placeholder'),
      element.getAttribute('aria-label'),
      getLabelText(element),
    ]
      .filter(Boolean)
      .join(' ');

  const matchFieldKey = (fieldText) => {
    const normalized = normalize(fieldText);
    if (!normalized) return null;

    return Object.entries(FIELD_SYNONYMS).find(([, synonyms]) =>
      synonyms.some((synonym) => normalized.includes(normalize(synonym))),
    )?.[0];
  };

  const getFieldText = (element) => normalize(buildFieldText(element));

  const isEmpty = (element) => {
    if (element.tagName === 'SELECT') {
      return !element.value;
    }
    return !element.value;
  };

  const shouldSkip = (element) => {
    if (element.disabled || element.readOnly) return true;
    if (element.tagName === 'INPUT') {
      const type = normalize(element.getAttribute('type'));
      if (['hidden', 'submit', 'button', 'checkbox', 'radio', 'file'].includes(type)) {
        return true;
      }
    }
    return false;
  };

  const setValue = (element, value) => {
    const nativeSetter = Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(element),
      'value',
    )?.set;
    if (nativeSetter) {
      nativeSetter.call(element, value);
    } else {
      element.value = value;
    }
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const fillSelect = (element, value) => {
    const target = normalize(value);
    const option = Array.from(element.options).find((opt) =>
      normalize(opt.textContent).includes(target),
    );
    if (!option) return false;
    element.value = option.value;
    element.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };

  elements.forEach((element) => {
    if (shouldSkip(element) || !isEmpty(element)) return;
    const fieldText = getFieldText(element);
    const key = matchFieldKey(fieldText);
    if (!key) return;
    const value = data[key];
    if (!value) return;

    let filled = false;
    if (element.tagName === 'SELECT') {
      filled = fillSelect(element, value);
    } else {
      setValue(element, value);
      filled = true;
    }

    if (filled) {
      matches.push({ key, name: element.getAttribute('name'), id: element.id });
      console.info('[Autofill] Filled field', key, element);
    }
  });

  sendResponse({ ok: true, filled: matches.length, matches });
});
