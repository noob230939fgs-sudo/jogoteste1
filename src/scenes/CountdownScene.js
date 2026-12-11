import Phaser from 'phaser';
import { SCENES } from '../utils/constants';
import { getGameManager } from '../managers/GameManager';

export default class CountdownScene extends Phaser.Scene {
  constructor() {
    super(SCENES.COUNTDOWN);
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const countText = this.add.text(width / 2, height / 2, '3', {
      fontFamily: 'Cinzel',
      fontSize: '120px',
      color: '#D68CFF',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Initial game preparation while counting
    try {
      getGameManager().startGame();
    } catch (e) {
      console.error(e);
      this.scene.start(SCENES.MENU);
      return;
    }

    let count = 3;
    const timer = this.time.addEvent({
      delay: 1000,
      callback: () => {
        count--;
        if (count > 0) {
          countText.setText(count.toString());
          this.animateNumber(countText);
        } else {
          this.scene.start(SCENES.GAME);
        }
      },
      repeat: 2
    });

    this.animateNumber(countText);
  }

  animateNumber(text) {
    text.setScale(0.5);
    text.setAlpha(0);
    this.tweens.add({
      targets: text,
      scale: 1,
      alpha: 1,
      duration: 300,
      ease: 'Back.easeOut'
    });

    this.tweens.add({
      targets: text,
      scale: 1.5,
      alpha: 0,
      delay: 700,
      duration: 300,
      ease: 'Quad.easeIn'
    });
  }
}
