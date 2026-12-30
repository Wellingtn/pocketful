'use strict';
/* Roda todos os testes: node testes/rodar.js */
require('fs').readdirSync(__dirname).filter((f) => f.endsWith('.test.js')).sort().forEach((f) => require('./' + f));
