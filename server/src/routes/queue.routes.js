// Exposes the token-only live board publicly for waiting-room displays.
const express = require("express");
const controller = require("../controllers/queue.controller");

const router = express.Router();
router.get("/board", controller.board);

module.exports = router;
