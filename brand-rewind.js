(function () {
  'use strict';
  if (window.__roseRewindFlipE) return;
  window.__roseRewindFlipE = true;
  var pattern = /Rose\s+Rewind\b|\bRewind\s+of the Day/gi;
  var skip = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, TITLE: 1, NOSCRIPT: 1 };

  function flipTextNode(node) {
    var text = node.nodeValue;
    if (!text || !/(Rose\s+Rewind|Rewind\s+of the Day)/i.test(text)) return;
    var frag = document.createDocumentFragment();
    var last = 0;
    var m;
    pattern.lastIndex = 0;
    while ((m = pattern.exec(text))) {
      var word = m[0];
      var rewindAt = word.toLowerCase().indexOf('rewind');
      var eIndex = m.index + rewindAt + 1;
      frag.appendChild(document.createTextNode(text.slice(last, eIndex)));
      var span = document.createElement('span');
      span.className = 'rewind-e';
      span.textContent = word.charAt(rewindAt + 1);
      frag.appendChild(span);
      last = eIndex + 1;
    }
    if (!last) return;
    frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (root.parentNode && !(root.parentNode.classList && root.parentNode.classList.contains('rewind-e'))) flipTextNode(root);
      return;
    }
    if (root.nodeType !== 1 || skip[root.tagName]) return;
    if (root.classList && root.classList.contains('rewind-e')) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (var i = 0; i < nodes.length; i++) flipTextNode(nodes[i]);
  }

  function start() {
    if (!document.getElementById('rewind-e-style')) {
      var style = document.createElement('style');
      style.id = 'rewind-e-style';
      style.textContent = '.rewind-e{display:inline-block;text-transform:uppercase;transform:scaleX(-1);}';
      (document.head || document.documentElement).appendChild(style);
    }
    walk(document.body);
    new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var added = mutations[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          if (added[j].nodeType === 1 && added[j].classList && added[j].classList.contains('rewind-e')) continue;
          walk(added[j]);
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
