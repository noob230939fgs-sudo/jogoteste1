import Phaser from 'phaser';
import { CARD_CONFIG, COLORS } from '../utils/constants';

export class QuestionCard extends Phaser.GameObjects.Container {
  constructor(scene, x, y, question, onRevealComplete, onNextClick) {
    super(scene, x, y);

    this.scene = scene;
    this.question = question;
    this.onRevealComplete = onRevealComplete;
    this.onNextClick = onNextClick;
    this.state = 'CLOSED'; // CLOSED, REVEALING, REVEALED
    this.isAnimating = false;
    this.pointerDownTime = 0;
    this.holdTimer = null;

    this.createCard();
    this.setupInteractions();

    scene.add.existing(this);
  }

  createCard() {
    const width = 320;
    const height = 450;
    const borderRadius = 20;

    // Back of card (face down)
    this.backCard = this.scene.add.graphics();
    this.backCard.fillStyle(COLORS.PRIMARY_DARK, 1);
    this.backCard.fillRoundedRect(-width/2, -height/2, width, height, borderRadius);
    this.backCard.lineStyle(2, COLORS.PRIMARY_LUMINOUS, 0.5);
    this.backCard.strokeRoundedRect(-width/2, -height/2, width, height, borderRadius);
    this.backCard.setDepth(1);

    // Question mark on back
    this.backText = this.scene.add.text(0, -30, '?', {
      fontFamily: 'Cinzel',
      fontSize: '80px',
      color: '#D68CFF',
      fontWeight: '700'
    }).setOrigin(0.5).setDepth(2);

    this.backHint = this.scene.add.text(0, 60, 'Segure para desvirar', {
      fontFamily: 'Inter',
      fontSize: '14px',
      color: '#A99DBB',
      fontWeight: '500'
    }).setOrigin(0.5).setDepth(2);

    // Front of card (face up)
    this.frontCard = this.scene.add.graphics();
    this.frontCard.fillStyle(COLORS.SURFACE_ELEVATED, 1);
    this.frontCard.fillRoundedRect(-width/2, -height/2, width, height, borderRadius);
    this.frontCard.lineStyle(2, COLORS.PRIMARY_LUMINOUS, 0.8);
    this.frontCard.strokeRoundedRect(-width/2, -height/2, width, height, borderRadius);
    this.frontCard.setDepth(1);
    this.frontCard.setVisible(false);

    // Question text on front
    this.frontText = this.scene.add.text(0, 0, this.question.text, {
      fontFamily: 'Cinzel',
      fontSize: '24px',
      color: '#F7F1FF',
      fontWeight: '600',
      wordWrap: { width: width - 40 },
      align: 'center'
    }).setOrigin(0.5).setDepth(2);
    this.frontText.setVisible(false);

    // Next button
    this.nextBtn = this.scene.add.container(0, 180);
    const btnBg = this.scene.add.graphics();
    btnBg.fillStyle(COLORS.PRIMARY, 1);
    btnBg.fillRoundedRect(-120, -25, 240, 50, 25);
    btnBg.lineStyle(1, COLORS.PRIMARY_LUMINOUS, 0.5);
    btnBg.strokeRoundedRect(-120, -25, 240, 50, 25);
    this.nextBtn.add(btnBg);

    const btnText = this.scene.add.text(0, 0, 'PRÓXIMA PERGUNTA', {
      fontFamily: 'Inter',
      fontSize: '14px',
      color: '#F7F1FF',
      fontWeight: '600',
      letterSpacing: '1px'
    }).setOrigin(0.5);
    this.nextBtn.add(btnText);
    this.nextBtn.setDepth(3);
    this.nextBtn.setVisible(false);
    this.nextBtn.setInteractive(new Phaser.Geom.Rectangle(-120, -25, 240, 50), Phaser.Geom.Rectangle.Contains);

    this.nextBtn.on('pointerdown', () => {
      if (this.onNextClick) this.onNextClick();
    });

    // Add all to container
    this.add([
      this.backCard,
      this.backText,
      this.backHint,
      this.frontCard,
      this.frontText,
      this.nextBtn
    ]);

    // Make container interactive
    this.setSize(width, height);
    this.setInteractive(new Phaser.Geom.Rectangle(-width/2, -height/2, width, height), Phaser.Geom.Rectangle.Contains);
  }

  setupInteractions() {
    this.on('pointerdown', (pointer) => {
      if (this.state !== 'CLOSED' || this.isAnimating) return;
      this.pointerDownTime = this.scene.time.now;
      this.startHoldTimer();
    });

    this.on('pointerup', (pointer) => {
      this.cancelHoldTimer();
    });

    this.on('pointerout', (pointer) => {
      this.cancelHoldTimer();
    });
  }

  startHoldTimer() {
    this.holdTimer = this.scene.time.delayedCall(CARD_CONFIG.HOLD_TIME, () => {
      this.reveal();
    });
  }

  cancelHoldTimer() {
    if (this.holdTimer) {
      this.holdTimer.remove();
      this.holdTimer = null;
    }
  }

  reveal() {
    if (this.state !== 'CLOSED' || this.isAnimating) return;

    this.isAnimating = true;
    this.state = 'REVEALING';
    this.cancelHoldTimer();

    // Vibration feedback
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }

    // Flip animation using scaleX
    this.scene.tweens.add({
      targets: this,
      scaleX: 0,
      duration: CARD_CONFIG.FLIP_DURATION / 2,
      ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
      onComplete: () => {
        // Switch faces
        this.backCard.setVisible(false);
        this.backText.setVisible(false);
        this.backHint.setVisible(false);

        this.frontCard.setVisible(true);
        this.frontText.setVisible(true);

        // Second half of flip
        this.scene.tweens.add({
          targets: this,
          scaleX: 1,
          duration: CARD_CONFIG.FLIP_DURATION / 2,
          ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
          onComplete: () => {
            this.state = 'REVEALED';
            this.isAnimating = false;
            this.nextBtn.setVisible(true);
            if (this.onRevealComplete) this.onRevealComplete();
          }
        });
      }
    });
  }

  resetForNextQuestion(question) {
    this.question = question;
    this.state = 'CLOSED';
    this.isAnimating = false;

    // Update text
    this.frontText.setText(question.text);

    // Reset visibility
    this.backCard.setVisible(true);
    this.backText.setVisible(true);
    this.backHint.setVisible(true);
    this.frontCard.setVisible(false);
    this.frontText.setVisible(false);
    this.nextBtn.setVisible(false);
    this.setScale(1);
  }

  destroy() {
    this.cancelHoldTimer();
    super.destroy();
  }
}
