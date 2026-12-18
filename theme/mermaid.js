// Draws the ```mermaid blocks. If the library does not load, the source text stays on the page.
(() => {
  const blocks = [...document.querySelectorAll('code.language-mermaid')];
  if (!blocks.length) return;

  const html = document.documentElement;
  const isDark = () => ['coal', 'navy', 'ayu'].some((name) => html.classList.contains(name));
  // textContent drops any spans that highlight.js added.
  const diagrams = blocks.map((code) => ({ shown: code.parentElement, source: code.textContent }));
  let count = 0;

  async function draw(mermaid, dark) {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: dark ? 'dark' : 'neutral',
      themeVariables: { fontSize: '14px' },
      fontFamily: getComputedStyle(document.body).fontFamily,
      flowchart: { useMaxWidth: false, nodeSpacing: 8, rankSpacing: 32, padding: 6, wrappingWidth: 280, minNodeWidth: 60 },
    });
    for (const diagram of diagrams) {
      const box = document.createElement('div');
      box.className = 'mermaid-box';
      box.tabIndex = 0; // lets the keyboard scroll a wide diagram
      diagram.shown.before(box);
      try {
        // Mermaid measures labels inside the box, so the page's text styles count.
        const { svg } = await mermaid.render(`diagram-${count++}`, diagram.source, box);
        box.innerHTML = svg;
        diagram.shown.remove();
        diagram.shown = box;
      } catch (error) {
        box.remove();
        console.error(error);
      }
    }
  }

  const drawn = (async () => {
    const { default: mermaid } = await import('https://cdn.jsdelivr.net/npm/mermaid@13.0.0/dist/mermaid.esm.min.mjs');
    await document.fonts.ready;
    let dark = isDark();
    await draw(mermaid, dark);

    let queue = Promise.resolve();
    const follow = () => {
      if (isDark() === dark) return;
      dark = !dark;
      const next = dark;
      queue = queue.then(() => draw(mermaid, next));
    };
    new MutationObserver(follow).observe(html, { attributeFilter: ['class'] });
    follow(); // the reader may have switched during the first draw
  })();
  drawn.catch(console.error);

  // mdBook's print page prints 100 ms after load. Wait for the diagrams first.
  const print = window.print.bind(window);
  window.print = () => drawn.then(print, print);
})();
