import Head from 'next/head';
import { useEffect, useRef, useState } from 'react';
import type { Game } from '../game/game';

// The preview's Next.js host uses the same engine as the standalone Vite entry.
export default function Skyforge() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let game: Game | undefined;
    import('../game/game').then(({ Game }) => {
      if (cancelled || !canvas.current) return;
      try {
        game = new Game(canvas.current);
      } catch (error) {
        console.error('Skyforge konnte nicht starten:', error);
        setFailed(true);
      }
    }).catch(error => {
      console.error('Skyforge konnte nicht geladen werden:', error);
      if (!cancelled) setFailed(true);
    });
    return () => { cancelled = true; game?.dispose(); };
  }, []);

  return <>
    <Head>
      <title>SKYFORGE — Glut über den Wolken</title>
      <meta name="description" content="Ein 3D-Sprungabenteuer zwischen glühendem Stahl und einem endlosen Meer aus Wolken." />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="theme-color" content="#201c22" />
    </Head>
    <canvas ref={canvas} id="game" aria-label="Skyforge: 3D-Plattformspiel über den Wolken" />
    <div id="ui" />
    {failed && <div className="modal-backdrop">
      <div className="menu-panel">
        <span className="menu-eyebrow">SKYFORGE</span>
        <h2>Der Himmel braucht 3D.</h2>
        <p>Das Spiel konnte nicht starten. Prüfe WebGL und die Hardwarebeschleunigung deines Browsers oder versuche es erneut.</p>
        <button className="primary-button" onClick={() => location.reload()}>Erneut versuchen ↗</button>
      </div>
    </div>}
  </>;
}
