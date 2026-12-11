import Phaser from 'phaser';
import { SCENES } from '../utils/constants';
import { initializeDatabase } from '../database/Database';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  async preload() {
    // Initialize DB
    try {
      await initializeDatabase();
    } catch (error) {
      console.error('Failed to initialize database:', error);
    }

    // Progress bar
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x19132B, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    this.load.on('progress', (value) => {
      progressBar.clear();
      progressBar.fillStyle(0x7138B8, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
    });

    // We'll use fonts from Google Fonts already loaded in index.html
    // but we can add a small delay to ensure they are ready
  }

  create() {
    this.scene.start(SCENES.MENU);
  }
}
