const { ipcRenderer } = require('electron');

let selectedDevice = null;
let devices = [];

const adbStatus = document.getElementById('adb-status');
const devicesList = document.getElementById('devices-list');
const refreshBtn = document.getElementById('refresh-btn');
const actionsSection = document.getElementById('actions-section');
const deviceInfo = document.getElementById('device-info');
const logOutput = document.getElementById('log-output');
const clearLogBtn = document.getElementById('clear-log');
const customCmdInput = document.getElementById('custom-cmd');
const executeBtn = document.getElementById('execute-btn');

async function init() {
  await checkADB();
  await refreshDevices();
}

async function checkADB() {
  const result = await ipcRenderer.invoke('check-adb');
  if (result.success) {
    updateStatus('ADB Ready: ' + result.version.split('\n')[0], 'ok');
  } else {
    updateStatus('ADB Error: ' + result.error, 'error');
    log('ERROR: ' + result.error);
  }
}

function updateStatus(message, type) {
  const icon = type === 'ok' ? '✓' : type === 'error' ? '✗' : '⚠';
  adbStatus.innerHTML = `<span class="status-icon status-${type}">${icon}</span><span>${message}</span>`;
}

async function refreshDevices() {
  const result = await ipcRenderer.invoke('list-devices');
  if (result.success) {
    devices = result.devices;
    renderDevices();
  } else {
    log('ERROR: ' + result.error);
  }
}

function renderDevices() {
  if (devices.length === 0) {
    devicesList.innerHTML = '<p class="placeholder">No devices connected. Enable USB debugging.</p>';
    actionsSection.style.display = 'none';
    return;
  }

  devicesList.innerHTML = devices.map(device => `
    <div class="device-card ${selectedDevice?.id === device.id ? 'selected' : ''}" 
         data-id="${device.id}">
      <div class="device-id">${device.id}</div>
      <div class="device-status">Status: ${device.status}</div>
      ${device.details ? `<div class="device-status">${device.details}</div>` : ''}
    </div>
  `).join('');

  document.querySelectorAll('.device-card').forEach(card => {
    card.addEventListener('click', () => selectDevice(card.dataset.id));
  });
}

function selectDevice(deviceId) {
  selectedDevice = devices.find(d => d.id === deviceId);
  renderDevices();
  actionsSection.style.display = 'block';
  deviceInfo.innerHTML = `
    Selected: <strong>${selectedDevice.id}</strong><br>
    Status: ${selectedDevice.status}
  `;
  log(`Selected device: ${deviceId}`);
}

document.querySelectorAll('[data-action]').forEach(btn => {
  btn.addEventListener('click', async (e) => {
    if (!selectedDevice) return;
    
    const action = e.target.dataset.action;
    log(`Executing: ${action} on ${selectedDevice.id}`);
    
    let result;
    switch(action) {
      case 'check-status':
        result = await ipcRenderer.invoke('check-device', selectedDevice.id);
        if (result.success) {
          log(`Device Status: Android ${result.status.androidVersion}`);
        } else {
          log(`ERROR: ${result.error}`);
        }
        break;
        
      case 'remove-lock':
        result = await ipcRenderer.invoke('remove-lock', selectedDevice.id);
        if (result.success) {
          log(`SUCCESS: ${result.message}`);
        } else {
          log(`ERROR: ${result.error}`);
        }
        break;
        
      case 'reboot-recovery':
        result = await ipcRenderer.invoke('reboot-recovery', selectedDevice.id);
        log(result.success ? result.message : result.error);
        break;
        
      case 'reboot-bootloader':
        result = await ipcRenderer.invoke('reboot-bootloader', selectedDevice.id);
        log(result.success ? result.message : result.error);
        break;
    }
  });
});

executeBtn.addEventListener('click', async () => {
  if (!selectedDevice || !customCmdInput.value) return;
  
  const command = customCmdInput.value.trim();
  log(`Executing: adb ${command}`);
  
  const result = await ipcRenderer.invoke('execute-command', selectedDevice.id, command);
  if (result.success) {
    log('OUTPUT:\n' + result.output);
  } else {
    log('ERROR: ' + result.error);
  }
});

refreshBtn.addEventListener('click', refreshDevices);

clearLogBtn.addEventListener('click', () => {
  logOutput.innerHTML = '';
});

function log(message) {
  const timestamp = new Date().toLocaleTimeString();
  logOutput.innerHTML += `[${timestamp}] ${message}\n`;
  logOutput.scrollTop = logOutput.scrollHeight;
}

init();