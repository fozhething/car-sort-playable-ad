'use strict';

exports.load = function () {
  console.log('[playable-builder] load');
};

exports.unload = function () {
  console.log('[playable-builder] unload');
};

exports.configs = {
  'web-mobile': {
    hooks: './hooks.js',
  },
};
