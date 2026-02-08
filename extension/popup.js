const button = document.getElementById('autofillButton');
const status = document.getElementById('status');
const saveButton = document.getElementById('saveSettings');
const authTokenInput = document.getElementById('authToken');
const jobDescriptionInput = document.getElementById('jobDescription');
const settingsStatus = document.getElementById('settingsStatus');

const setStatus = (message, state = 'info') => {
  status.textContent = message;
  status.classList.remove('is-loading', 'is-success', 'is-error');
  if (state === 'loading') {
    status.classList.add('is-loading');
  }
  if (state === 'success') {
    status.classList.add('is-success');
  }
  if (state === 'error') {
    status.classList.add('is-error');
  }
};

const setSettingsStatus = (message, isError = false) => {
  settingsStatus.textContent = message;
  settingsStatus.classList.toggle('error', isError);
};

const loadSettings = async () => {
  const values = await chrome.storage.local.get(['auth_token', 'job_description']);
  authTokenInput.value = values.auth_token || '';
  jobDescriptionInput.value = values.job_description || '';
};

const saveSettings = async () => {
  const authToken = authTokenInput.value.trim();
  const jobDescription = jobDescriptionInput.value.trim();

  if (!authToken) {
    setSettingsStatus('Auth token is required.', true);
    return;
  }
  if (!jobDescription) {
    setSettingsStatus('Job description is required.', true);
    return;
  }

  await chrome.storage.local.set({
    auth_token: authToken,
    job_description: jobDescription,
  });
  setSettingsStatus('Settings saved.', false);
};

saveButton.addEventListener('click', () => {
  saveSettings().catch((error) => {
    setSettingsStatus('Unable to save settings.', true);
    console.error(error);
  });
});

authTokenInput.addEventListener('input', () => setSettingsStatus(''));
jobDescriptionInput.addEventListener('input', () => setSettingsStatus(''));

button.addEventListener('click', async () => {
  button.disabled = true;
  setStatus('Requesting autofill data...', 'loading');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      setStatus('No active tab found.', 'error');
      return;
    }

    const result = await chrome.runtime.sendMessage({ type: 'GET_AUTOFILL_DATA' });
    if (!result?.ok) {
      setStatus(result?.error || 'Unable to fetch autofill data.', 'error');
      return;
    }

    setStatus('Applying autofill data...', 'loading');
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: 'AUTOFILL_PAGE',
      data: result.data,
    });
    if (response?.ok) {
      setStatus(`Autofill complete for ${response.filled} fields.`, 'success');
    } else {
      setStatus('Autofill did not respond.', 'error');
    }
  } catch (error) {
    setStatus('Autofill failed.', 'error');
    console.error(error);
  } finally {
    button.disabled = false;
  }
});

loadSettings().catch((error) => {
  setSettingsStatus('Unable to load settings.', true);
  console.error(error);
});
