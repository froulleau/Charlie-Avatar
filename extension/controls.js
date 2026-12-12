(() => {
  'use strict';
  if (globalThis.CharlieControls2611) return;

  const icons = {
    meeting: ['M3 4h18M5 5v11h14V5M12 16v5m-4 0 4-3 4 3', 'M3 4h18M5 5v11h14V5M12 16v5m-4 0 4-3 4 3M10 8h4v4h-4z'],
    captions: ['M4.5 5h15A2.5 2.5 0 0 1 22 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 16.5v-9A2.5 2.5 0 0 1 4.5 5zM10 10a2.7 2.7 0 1 0 0 4m8-4a2.7 2.7 0 1 0 0 4']
  };
  const labels = {meeting: 'Mode réunion', captions: 'Sous-titres'};
  function button(kind, click) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'charlie-control';
    element.setAttribute('data-control', kind);
    element.setAttribute('aria-label', labels[kind]);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.append(document.createElementNS(ns, 'path'));
    element.append(svg);
    element.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (element.getAttribute('aria-disabled') !== 'true') click();
    });
    update(element, false, false, labels[kind]);
    return element;
  }
  function update(element, pressed, available, title) {
    if (!element) return;
    const attr = (node, name, value) => {
      if (node.getAttribute(name) !== value) node.setAttribute(name, value);
    };
    const drawings = icons[element.getAttribute('data-control')];
    attr(element, 'aria-pressed', String(pressed));
    attr(element, 'aria-disabled', String(!available));
    attr(element, 'title', title);
    const symbol=(pressed&&drawings[1])||drawings[0];
    attr(element.querySelector('path'), 'd', symbol);
  }

  globalThis.CharlieControls2611 = Object.freeze({button, update});
})();
