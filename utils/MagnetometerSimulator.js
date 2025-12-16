
class MagnetometerSimulator {
  constructor() {
    this.currentAzimuth = 0;
    this.rotationSpeed = 2;
    this.lastUpdate = Date.now();
  }

  simulateAzimuth() {
    const now = Date.now();
    const deltaTime = (now - this.lastUpdate) / 1000;
    this.lastUpdate = now;

    if (Math.random() < 0.1) {
      this.rotationSpeed = (Math.random() - 0.5) * 10;
    }

    this.currentAzimuth += this.rotationSpeed * deltaTime;

    if (this.currentAzimuth < 0) this.currentAzimuth += 360;
    if (this.currentAzimuth >= 360) this.currentAzimuth -= 360;

    const noise = (Math.random() - 0.5) * 5;
    let azimuth = this.currentAzimuth + noise;

    if (azimuth < 0) azimuth += 360;
    if (azimuth >= 360) azimuth -= 360;

    return parseFloat(azimuth.toFixed(1));
  }

  simulateMagneticField() {
    const base = 45;
    const variation = (Math.random() - 0.5) * 10;
    return parseFloat((base + variation).toFixed(2));
  }

  getDirectionName(azimuth) {
    if (azimuth >= 337.5 || azimuth < 22.5) return 'Північ (N)';
    if (azimuth >= 22.5 && azimuth < 67.5) return 'Північний схід (NE)';
    if (azimuth >= 67.5 && azimuth < 112.5) return 'Схід (E)';
    if (azimuth >= 112.5 && azimuth < 157.5) return 'Південний схід (SE)';
    if (azimuth >= 157.5 && azimuth < 202.5) return 'Південь (S)';
    if (azimuth >= 202.5 && azimuth < 247.5) return 'Південний захід (SW)';
    if (azimuth >= 247.5 && azimuth < 292.5) return 'Захід (W)';
    if (azimuth >= 292.5 && azimuth < 337.5) return 'Північний захід (NW)';
    return 'Невідомо';
  }

  getDirectionArrow(azimuth) {
    if (azimuth >= 337.5 || azimuth < 22.5) return '⬆️';
    if (azimuth >= 22.5 && azimuth < 67.5) return '↗️';
    if (azimuth >= 67.5 && azimuth < 112.5) return '➡️';
    if (azimuth >= 112.5 && azimuth < 157.5) return '↘️';
    if (azimuth >= 157.5 && azimuth < 202.5) return '⬇️';
    if (azimuth >= 202.5 && azimuth < 247.5) return '↙️';
    if (azimuth >= 247.5 && azimuth < 292.5) return '⬅️';
    if (azimuth >= 292.5 && azimuth < 337.5) return '↖️';
    return '🧭';
  }

  getDirectionColor(azimuth) {
    if (azimuth >= 337.5 || azimuth < 22.5) return '#e74c3c';
    if (azimuth >= 22.5 && azimuth < 67.5) return '#e67e22';
    if (azimuth >= 67.5 && azimuth < 112.5) return '#f39c12';
    if (azimuth >= 112.5 && azimuth < 157.5) return '#27ae60';
    if (azimuth >= 157.5 && azimuth < 202.5) return '#16a085';
    if (azimuth >= 202.5 && azimuth < 247.5) return '#2980b9';
    if (azimuth >= 247.5 && azimuth < 292.5) return '#8e44ad';
    if (azimuth >= 292.5 && azimuth < 337.5) return '#c0392b';
    return '#95a5a6';
  }
}

export default new MagnetometerSimulator();