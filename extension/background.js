// Background service worker for autofill API requests.
const CONFIG = {
  apiBaseUrl: 'http://localhost:5000',
};

const getStoredSettings = async () => {
  return await chrome.storage.local.get([
    'api_base_url',
    'auth_token',
    'job_description',
    'role',
    'company',
  ]);
};

const buildAutofillPayload = (settings) => {
  const payload = {
    job_description: settings.job_description,
  };

  if (settings.role) {
    payload.role = settings.role;
  }
  if (settings.company) {
    payload.company = settings.company;
  }

  return payload;
};

const requestAutofillData = async () => {
  const settings = await getStoredSettings();
  const token = settings.auth_token;
  const apiBaseUrl = settings.api_base_url || CONFIG.apiBaseUrl;

  if (!token) {
    console.warn('[Autofill] Missing auth_token in chrome.storage.local');
    return { ok: false, error: 'Missing auth token in extension storage.' };
  }
  if (!settings.job_description) {
    console.warn('[Autofill] Missing job_description in chrome.storage.local');
    return { ok: false, error: 'Missing job description in extension storage.' };
  }

  console.info('[Autofill] Sending autofill request to backend');

  const response = await fetch(`${apiBaseUrl}/api/generate/autofill`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(buildAutofillPayload(settings)),
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (error) {
      return {
        ok: false,
        error: 'Autofill response was not valid JSON.',
      };
    }
  }

  if (!response.ok) {
    console.error('[Autofill] Backend request failed', response.status);
    return {
      ok: false,
      error: data?.error || data?.message || 'Autofill request failed.',
    };
  }

  return { ok: true, data };
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'GET_AUTOFILL_DATA') {
    return;
  }

  requestAutofillData()
    .then((result) => sendResponse(result))
    .catch((error) => {
      sendResponse({
        ok: false,
        error: error?.message || 'Autofill request failed.',
      });
    });

  return true;
});
