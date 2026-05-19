const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const ADBWrapper = require('./adb-wrapper');

let mainWindow;
let adb;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
}

app.whenReady().then(() => {
  adb = new ADBWrapper();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// IPC Handlers
ipcMain.handle('check-adb', async () => {
  try {
    const version = await adb.checkADB();
    return { success: true, version };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('list-devices', async () => {
  try {
    const devices = await adb.listDevices();
    return { success: true, devices };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('check-device', async (event, deviceId) => {
  try {
    const status = await adb.checkDeviceStatus(deviceId);
    return { success: true, status };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('remove-lock', async (event, deviceId) => {
  try {
    const result = await dialog.showMessageBox(mainWindow, {
      type: 'warning',
      title: 'Confirm Screen Lock Removal',
      message: 'This will remove the screen lock from the device.',
      detail: 'Device will reboot. Ensure you have authorization.',
      buttons: ['Cancel', 'Proceed'],
      defaultId: 0
    });
    
    if (result.response === 1) {
      const result = await adb.removeScreenLock(deviceId);
      return { success: true, message: result };
    } else {
      return { success: false, message: 'Operation cancelled' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('reboot-recovery', async (event, deviceId) => {
  try {
    const result = await adb.rebootToRecovery(deviceId);
    return { success: true, message: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('reboot-bootloader', async (event, deviceId) => {
  try {
    const result = await adb.rebootToBootloader(deviceId);
    return { success: true, message: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('execute-command', async (event, deviceId, command) => {
  try {
    const result = await adb.executeCommand(deviceId, command);
    return { success: true, output: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});