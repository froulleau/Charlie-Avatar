(() => {
  'use strict';
  if (globalThis.CharlieMeeting2610) return;

  const clean = value => String(value ?? '').replace(/\u00ad/g, '').replace(/\s+/gu, ' ').trim();
  const fold = value => clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const exclude = 'nav,aside,script,style,template,button,svg,textarea,details,[data-message-author-role="tool"],[hidden],[aria-hidden="true"],.sr-only,[data-testid*="copy" i]';
  const selector = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,table,pre,dl,figcaption';
  const isSource = value => /^(?:sources?|références?)\s*(?:[:：]|$)/iu.test(value);
  const isNote = value => /^(?:note|lecture|unité|périmètre|hypothèse|attention|précision)s?\s*[:：]|^\*\s*\S/iu.test(value);
  const isMinutes = question => {
    const q = fold(question);
    return /\b(releve|compte[ -]rendu|synthese|recap(?:itulatif)?|bilan)\b.{0,65}\b(reunion|decisions?|actions?|echanges?|seance)\b/.test(q) ||
      /\b(resum\w*|recapitul\w*|list\w*|rappell?\w*|rappel\w*|synthetis\w*|consign\w*|not\w*)\b.{0,55}\b(decisions?|actions? (?:convenues|decidees))\b/.test(q) ||
      /\b(qu.a.t.on decide|qu.avons.nous decide|qu.est.ce qu.on a decide|quelles (?:sont les |sont nos )?decisions (?:avons|a.t.on|ont ete prises))\b/.test(q);
  };

  function textOf(element, lines = false, includeLists = false, visual = false) {
    const format = value => lines ? String(value ?? '').split(/\n+/).map(clean).filter(Boolean).join('\n') : clean(value);
    // Read rendered text, with app controls and nested lists excluded. Citation controls are read separately.
    const exclusions=visual ? exclude.replace(',[aria-hidden="true"]','') : exclude;
    const ignored = includeLists ? exclusions : exclusions + ',ul,ol';
    const hidden = element.querySelector(ignored);
    if (!hidden) return format(element.innerText ?? element.textContent);
    function read(node, top) {
      if (node.nodeType === 3) return node.nodeValue;
      if (node.nodeType !== 1 || (!top && (node.matches(ignored) ||
          (node.getClientRects().length === 0 && getComputedStyle(node).display === 'none')))) return '';
      if (node.tagName === 'BR') return '\n';
      const content = [...node.childNodes].map(child => read(child, false)).join('');
      if (includeLists && /^(?:TD|TH)$/.test(node.tagName)) return content + ' ';
      const block = includeLists ? /^(?:P|DIV|LI|TR|H[1-6]|BLOCKQUOTE|PRE)$/ : /^(?:P|DIV)$/;
      return !top && block.test(node.tagName) ? '\n' + content + '\n' : content;
    }
    return format(read(element, true));
  }

  function tableFrom(element) {
    const rows = [...element.rows].filter(row => row.closest('table') === element && !row.closest('[hidden],[aria-hidden="true"]'));
    let clipped = rows.length > 45;
    const result = rows.slice(0, 45).map(row => {
      if (row.cells.length > 12) clipped = true;
      return [...row.cells].slice(0, 12).map(cell => ({
        text: textOf(cell), header: cell.tagName === 'TH',
        cols: Math.max(1, Math.min(12, cell.colSpan || 1)),
        rows: Math.max(1, Math.min(45, cell.rowSpan || 1))
      }));
    });
    return {kind: 'table', caption: element.caption ? textOf(element.caption) : '', rows: result, clipped};
  }

  function collect(root, fallback) {
    const blocks = [], sources = [];
    let inSources = false, clipped = false;
    function addSource(value) {
      value = clean(value);
      if (value && !sources.includes(value)) sources.push(value);
    }
    function add(kind, value) {
      if (!value) return;
      const inline = /(?:[.!?]\s+|\s+[—|]\s+|\s+\()((?:sources?|références?)\s*[:：]\s*\S.*)$/iu.exec(value);
      if (inline && !isSource(value)) {
        const offset = value.indexOf(inline[1], inline.index);
        add(kind, clean(value.slice(0, offset).replace(/\s+(?:[—|]|\()\s*$/u, '')));
        let citation = inline[1].replace(/^(?:sources?|références?)\s*[:：]\s*/iu, '');
        if (inline[0].trimStart().startsWith('(')) citation = citation.replace(/\)$/, '');
        addSource(citation);
        return;
      }
      if (isSource(value)) {
        const label = clean(value.replace(/^(?:sources?|références?)\s*[:：]?\s*/iu, ''));
        if (label) addSource(label);
        inSources = label ? false : kind === 'heading' ? 'section' : 'next';
        return;
      }
      if (inSources && kind !== 'heading') {
        addSource(value);
        if (inSources === 'next' && kind !== 'item') inSources = false;
        return;
      }
      inSources = false;
      if (blocks.length < 180) blocks.push({kind, text: value}); else clipped = true;
    }
    const chunks = root ? [...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)] : [];
    for (const element of chunks) {
      if (element.closest(exclude) || !element.getClientRects().length) continue;
      const parent = element.parentElement;
      if (parent?.closest('table,pre,blockquote,dl')) continue;
      if (parent?.closest('li') && element.tagName !== 'LI') continue;
      if (element.tagName === 'TABLE') {
        inSources = false;
        if (blocks.length < 180) blocks.push(tableFrom(element)); else clipped = true;
        continue;
      }
      const kind = /^H[1-6]$/.test(element.tagName) ? 'heading' : element.tagName === 'LI' ? 'item' : 'line';
      const value = textOf(element, kind === 'line');
      for (const line of value.split('\n')) add(kind, line);
    }
    if (!blocks.length && !sources.length) {
      const visibleText = root && !root.closest(exclude) ? textOf(root, true) || fallback || '' : String(fallback || '');
      for (const line of visibleText.split(/\n+/)) add('line', clean(line));
    }
    if (root) {
      for (const element of root.querySelectorAll('a[href],button[data-testid*="citation" i],[data-testid*="citation" i] button')) {
        if (element.closest('[aria-hidden="true"],[hidden],.sr-only') || !element.getClientRects().length) continue;
        const href = element.getAttribute('href') || '';
        const name = clean(element.innerText || element.getAttribute('aria-label') || element.title);
        const explicit = /cit(?:ation|e)|source/i.test(element.getAttribute('data-testid') || '') || element.closest('[data-testid*="citation" i]');
        if (explicit && name) addSource(name);
        else if (/^https?:\/\//i.test(href) && name && !sources.some(source => source.includes(name))) {
          // A normal link in a reply may be unrelated to its evidence.
          const context = clean(element.closest('p,li')?.innerText);
          if (isSource(context)) addSource(name);
        }
      }
    }
    return {blocks, sources, clipped};
  }

  function splitCards(blocks) {
    const found = [];
    blocks.forEach((block, index) => {
      if (!block.text || block.kind === 'heading') return;
      // Only pair explicitly year-labelled values. Never infer a missing unit or scope.
      const yearStart = /(?:\s*[;；]\s*|(?<=[.!?])\s+)(?=(?:(?:en|pour)\s+)?(?:19|20)\d{2}\b)/iu;
      const segments = block.text.split(yearStart);
      const pairs = segments.map(segment => /^(?:[-•*]\s*)?(?:(?:en|pour)\s+)?((?:19|20)\d{2})\s*[:,：–—-]\s*(\S.*)$/iu.exec(segment));
      if (pairs.every(Boolean)) for (const pair of pairs) found.push({year: pair[1], value: pair[2], index});
    });
    if (found.length !== 2 || found[0].year === found[1].year || found[1].index - found[0].index > 1) return null;
    return found;
  }

  function brief(blocks) {
    const selected = [];
    let statements = 0, pendingHeadings = [];
    for (const block of blocks) {
      if (block.kind === 'heading') {
        pendingHeadings.push(block);
        continue;
      }
      if (statements >= 3) break;
      selected.push(...pendingHeadings, block);
      pendingHeadings = [];
      statements++;
    }
    if (!selected.length) selected.push(...pendingHeadings.slice(0, 3));
    return selected;
  }

  function extractAnswer(question, root, fallback) {
    const {blocks, sources, clipped} = collect(root, fallback);
    if (!blocks.length && !sources.length) return null;
    const minutes = isMinutes(question);
    const tableAt = blocks.findIndex(block => block.kind === 'table');
    if (minutes) {
      return {type: 'minutes', blocks, sources, partial: clipped || blocks.some(block => block.clipped)};
    }
    if (tableAt !== -1) {
      // Keep neighbouring labels and notes with the table. Preserve its original rows,
      // columns, units, headings and any cells spanning more than one year.
      const keep = blocks.filter((block, i) => i === tableAt || i === tableAt - 1 ||
        (i === tableAt - 2 && block.kind === 'heading') || (block.text && isNote(block.text)));
      return {type: 'table', blocks: keep, sources, partial: clipped || keep.length < blocks.length || blocks[tableAt].clipped};
    }
    const pair = splitCards(blocks);
    if (pair) {
      const first = pair[0].index, last = pair[1].index;
      const before = blocks.slice(Math.max(0, first - 2), first);
      const after = blocks.slice(last + 1).filter(block => isNote(block.text));
      return {type: 'cards', before, cards: pair.map(({year, value}) => ({year, value})), after, sources,
        partial: clipped || before.length < first || after.length < blocks.length - last - 1};
    }
    const selected = brief(blocks);
    return {type: 'brief', blocks: selected, sources, partial: clipped || selected.length < blocks.length};
  }

  function transcriptText(element, assistant=false) {
    if (element.closest('details,[hidden],[inert],[aria-hidden="true"],.sr-only,[data-message-author-role="tool"]')) return '';
    if (!element.getClientRects().length && getComputedStyle(element).display === 'none') return '';
    const content=textOf(element,true,true);
    // Word animations sometimes put all visible text in aria-hidden spans.
    if(!content && assistant && element.querySelector('span[aria-hidden="true"]'))return textOf(element,true,true,true);
    return content;
  }
  globalThis.CharlieMeeting2610 = {extractAnswer, isMinutes, transcriptText};
})();
