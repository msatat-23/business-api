// Thin wrapper: the real handler is compiled by `nest build` (tsc keeps the
// decorator metadata that NestJS dependency injection needs; esbuild drops it).
module.exports = require('../../dist/netlify.handler');