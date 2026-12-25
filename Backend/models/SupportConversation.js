const mongoose = require("mongoose");

const supportMessageSchema = new mongoose.Schema({
  senderType: { type: String, enum: ["customer", "support"], required: true },
  senderRole: { type: String, enum: ["customer", "manager", "admin"], required: true },
  text: { type: String, required: true, trim: true, maxlength: 2000 },
}, { timestamps: { createdAt: true, updatedAt: false } });

const supportConversationSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  messages: { type: [supportMessageSchema], default: [] },
}, { timestamps: true });

module.exports = mongoose.model("SupportConversation", supportConversationSchema);
