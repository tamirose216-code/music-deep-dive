(function () {
  'use strict';
  if (window.__roseRewindFlipE) return;
  window.__roseRewindFlipE = true;
  var pattern = /\b(rewind|replay|relive)(s|ed|ing)?\b/gi;
  var skip = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, TITLE: 1, NOSCRIPT: 1 };

  function flipTextNode(node) {
    var text = node.nodeValue;
    if (!text || !/rewind|replay|relive/i.test(text)) return;
    var next = text.replace(pattern, function (word) {
      return word.charAt(0) + '\u018E' + word.slice(2);
    });
    if (next !== text) node.nodeValue = next;
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      flipTextNode(root);
      return;
    }
    if (root.nodeType !== 1 || skip[root.tagName]) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (var i = 0; i < nodes.length; i++) flipTextNode(nodes[i]);
  }

  function start() {
    walk(document.body);
    new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var added = mutations[i].addedNodes;
        for (var j = 0; j < added.length; j++) walk(added[j]);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
