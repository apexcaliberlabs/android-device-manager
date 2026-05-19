const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs');

class ADBWrapper {
  constructor() {
    this.adbPath = this.getADBPath();
  }

  getADBPath() {
    const platform = process.platform;
    const adbDir = path.join(__dirname, '../../resources/platform-tools');
    
    if (platform === 'win32') {
      return path.join(adbDir, 'adb.exe');
    } else {
      return path.join(adbDir, 'adb');
    }
  }

  checkADB() {
    return new Promise((resolve, reject) => {
      if (!fs.existsSync(this.adbPath)) {
        reject(new Error('ADB not found. Please install Android Platform Tools.'));
        return;
      }
      
      exec(`"${this.adbPath}" version`, (error, stdout) => {
        if (error) {
          reject(error);
        } else {
          resolve(stdout);
        }
      });
    });
  }

  async listDevices() {
    return new Promise((resolve, reject) => {
      exec(`"${this.adbPath}" devices -l`, (error, stdout) => {
        if (error) {
          reject(error);
          return;
        }
        
        const lines = stdout.trim().split('\n');
        const devices = [];
        
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (line && !line.startsWith('*')) {
            const parts = line.split(/\s+/);
            devices.push({
              id: parts[0],
              status: parts[1],
              details: parts.slice(2).join(' ')
            });
          }
        }
        
        resolve(devices);
      });
    });
  }

  async checkDeviceStatus(deviceId) {
    return new Promise((resolve, reject) => {
      exec(`"${this.adbPath}" -s ${deviceId} shell getprop ro.build.version.release`, 
        (error, stdout) => {
          if (error) {
            reject(new Error('Device not authorized. Check USB debugging.'));
          } else {
            resolve({
              androidVersion: stdout.trim(),
              authorized: true
            });
          }
        }
      );
    });
  }

  async removeScreenLock(deviceId) {
    return new Promise((resolve, reject) => {
      const commands = [
        `shell rm /data/system/gesture.key`,
        `shell rm /data/system/password.key`,
        `shell rm /data/system/locksettings.db*`,
        `reboot`
      ];
      
      let completed = 0;
      const runCommand = (index) => {
        if (index >= commands.length) {
          resolve('Screen lock removal commands executed. Device rebooting...');
          return;
        }
        
        exec(`"${this.adbPath}" -s ${deviceId} ${commands[index]}`, (error) => {
          if (error && index < 3) {
            reject(new Error(`Command failed: ${commands[index]}`));
          } else {
            completed++;
            runCommand(index + 1);
          }
        });
      };
      
      runCommand(0);
    });
  }

  async rebootToBootloader(deviceId) {
    return new Promise((resolve, reject) => {
      exec(`"${this.adbPath}" -s ${deviceId} reboot bootloader`, (error) => {
        if (error) reject(error);
        else resolve('Device rebooted to bootloader');
      });
    });
  }

  async rebootToRecovery(deviceId) {
    return new Promise((resolve, reject) => {
      exec(`"${this.adbPath}" -s ${deviceId} reboot recovery`, (error) => {
        if (error) reject(error);
        else resolve('Device rebooted to recovery');
      });
    });
  }

  async executeCommand(deviceId, command) {
    return new Promise((resolve, reject) => {
      exec(`"${this.adbPath}" -s ${deviceId} ${command}`, (error, stdout, stderr) => {
        if (error) {
          reject(error);
        } else {
          resolve(stdout || stderr);
        }
      });
    });
  }
}

module.exports = ADBWrapper;