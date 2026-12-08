export function startLoop(update: (dt: number) => void, render: () => void) {
  const step = 1 / 60;
  let previous = performance.now();
  let accumulator = 0;
  let running = true;
  function frame(now: number) {
    if (!running) return;
    accumulator += Math.min((now - previous) / 1000, 0.1);
    previous = now;
    while (accumulator >= step) {
      update(step);
      accumulator -= step;
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return () => { running = false; };
}
