import './styles/main.css';
import { Game } from './game/game.js';

const canvas = document.getElementById('game-canvas');
const uiLayer = document.getElementById('ui-layer');
const touchControls = document.getElementById('touch-controls');

const game = new Game({ canvas, uiLayer, touchControls });
game.start();
