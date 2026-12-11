import Phaser from 'phaser';
import { SCENES } from './utils/constants';
import BootScene from './scenes/BootScene';
import MenuScene from './scenes/MenuScene';
import CountdownScene from './scenes/CountdownScene';
import GameScene from './scenes/GameScene';
import GameOverScene from './scenes/GameOverScene';
import QuestionManagementScene from './scenes/QuestionManagementScene';
import AddQuestionScene from './scenes/AddQuestionScene';
import EditQuestionScene from './scenes/EditQuestionScene';
import SettingsModalScene from './scenes/SettingsModalScene';

const config = {
  type: Phaser.AUTO,
  width: 400,
  height: 800,
  parent: 'game-container',
  backgroundColor: '#100D1C',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [
    BootScene,
    MenuScene,
    CountdownScene,
    GameScene,
    GameOverScene,
    QuestionManagementScene,
    AddQuestionScene,
    EditQuestionScene,
    SettingsModalScene
  ],
  dom: {
    createContainer: true
  }
};

const game = new Phaser.Game(config);

export default game;
