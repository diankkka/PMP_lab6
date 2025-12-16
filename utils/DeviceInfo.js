// ============================================
// utils/DeviceInfo.js — FIXED FOR EXPO
// ============================================

import * as Device from 'expo-device';
import Constants from 'expo-constants';

class DeviceInfo {
  static async getDeviceInfo() {
    try {
      const deviceId =
        Constants.installationId ||
        Constants.sessionId ||
        'unknown-device';

      return {
        device_id: deviceId,
        device_name: Device.deviceName || 'Unknown Device',
        device_model: `${Device.manufacturer || 'Unknown'} ${Device.modelName || 'Unknown'}`,
        os_version: `${Device.osName || 'Unknown'} ${Device.osVersion || ''}`,
      };
    } catch (error) {
      console.error('❌ Помилка отримання device info:', error);
      return {
        device_id: 'error-device',
        device_name: 'Unknown',
        device_model: 'Unknown',
        os_version: 'Unknown',
      };
    }
  }
}

export default DeviceInfo;
