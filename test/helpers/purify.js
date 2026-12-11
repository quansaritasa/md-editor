'use strict';

/* build() sanitizes through DOMPurify by default. Most tests assert exact
   markup, so they configure an identity stand-in; sanitize.test.js uses the
   real thing bound to a jsdom window. */

const { JSDOM } = require('jsdom');

const passthrough = { isSupported: true, sanitize: (html) => html };

function real() {
  return require('dompurify')(new JSDOM('').window);
}

module.exports = { passthrough, real };
