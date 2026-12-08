import './styles.css';
import { Game } from './game/game';

const canvas=document.getElementById('game') as HTMLCanvasElement;
try {
  new Game(canvas);
} catch(error) {
  console.error('Skyforge konnte nicht starten:',error);
  document.getElementById('ui')!.innerHTML=`<div class="modal-backdrop"><div class="menu-panel"><span class="menu-eyebrow">SKYFORGE</span><h2>Der Himmel braucht 3D.</h2><p>Zum Spielen wird WebGL benötigt. Aktiviere die Hardwarebeschleunigung in deinem Browser und lade das Spiel erneut.</p><button class="primary-button" onclick="location.reload()">Erneut versuchen ↗</button></div></div>`;
}
