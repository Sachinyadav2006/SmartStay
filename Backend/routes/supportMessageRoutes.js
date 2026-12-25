const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const supportMessageController = require("../controllers/supportMessageController");

const router = express.Router();
router.use(authMiddleware);
router.get("/me", supportMessageController.getMyConversation);
router.post("/me", supportMessageController.sendCustomerMessage);

module.exports = router;
