const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  manager: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  readKeys: { type: [String], default: [] },
}, { timestamps: true });

module.exports = mongoose.model("ManagerNotificationState", schema);
