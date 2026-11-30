// An express.Router whose async route handlers forward errors to the error
// middleware in server.js (Express 4 does not do this by itself).
const express = require('express');

module.exports = function asyncRouter() {
  const router = express.Router();
  for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
    const original = router[method].bind(router);
    router[method] = (path, ...handlers) =>
      original(path, ...handlers.map((fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)));
  }
  return router;
};
