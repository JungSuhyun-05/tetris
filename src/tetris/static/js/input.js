export function attachInput(game, onChange) {
  const held = new Map();
  const prevent = new Set(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','Shift']);
  function action(key) {
    switch (key) {
      case 'ArrowLeft': case 'a': case 'A': game.move(-1); break;
      case 'ArrowRight': case 'd': case 'D': game.move(1); break;
      case 'ArrowDown': case 's': case 'S': game.softDrop(); break;
      case 'ArrowUp': case 'x': case 'X': game.rotate(1); break;
      case 'z': case 'Z': game.rotate(-1); break;
      case ' ': game.hardDrop(); break;
      case 'c': case 'C': case 'Shift': game.hold(); break;
      case 'p': case 'P': game.paused = !game.paused; break;
      case 'r': case 'R': game.reset(); break;
    }
    onChange();
  }
  const down = event => {
    if (prevent.has(event.key)) event.preventDefault();
    if (event.repeat || held.has(event.key)) return;
    action(event.key); held.set(event.key, { elapsed: 0, moved: false });
  };
  const up = event => held.delete(event.key);
  window.addEventListener('keydown', down); window.addEventListener('keyup', up);
  window.addEventListener('blur', () => held.clear());
  const pointerAction = control => ({ left:'ArrowLeft',right:'ArrowRight',down:'ArrowDown','rotate-left':'z','rotate-right':'ArrowUp',drop:' ',hold:'c' }[control]);
  document.querySelectorAll('[data-control]').forEach(button => {
    const press = event => { event.preventDefault(); action(pointerAction(button.dataset.control)); };
    button.addEventListener('pointerdown', press);
  });
  return dt => {
    for (const [key, state] of held) if (['ArrowLeft','ArrowRight','ArrowDown'].includes(key)) {
      state.elapsed += dt;
      const delay = key === 'ArrowDown' ? 45 : 160, interval = key === 'ArrowDown' ? 45 : 45;
      if (state.elapsed > delay && (state.elapsed - delay) % interval < dt) { action(key); state.moved = true; }
    }
  };
}
