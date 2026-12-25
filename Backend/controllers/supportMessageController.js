const mongoose = require("mongoose");
const User = require("../models/User");
const SupportConversation = require("../models/SupportConversation");

const cleanText = (value) => typeof value === "string" ? value.trim() : "";

exports.getMyConversation = async (req, res) => {
  try {
    if (req.user.role !== "customer") return res.status(403).json({ message: "Customer account required" });
    const conversation = await SupportConversation.findOne({ customer: req.user._id }).lean();
    return res.status(200).json({ conversation });
  } catch (error) {
    console.error("Get customer support conversation error:", error.message);
    return res.status(500).json({ message: "Unable to load your messages" });
  }
};

exports.sendCustomerMessage = async (req, res) => {
  try {
    if (req.user.role !== "customer") return res.status(403).json({ message: "Customer account required" });
    const text = cleanText(req.body.text);
    if (!text) return res.status(400).json({ message: "Write a message before sending" });
    if (text.length > 2000) return res.status(400).json({ message: "Message must be 2000 characters or fewer" });

    const conversation = await SupportConversation.findOneAndUpdate(
      { customer: req.user._id },
      {
        $setOnInsert: { customer: req.user._id },
        $push: { messages: { senderType: "customer", senderRole: "customer", text } },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );
    return res.status(201).json({ message: "Message sent to SmartStay Support", conversation });
  } catch (error) {
    console.error("Send customer support message error:", error.message);
    return res.status(500).json({ message: "Unable to send your message" });
  }
};

exports.getSupportInbox = async (_req, res) => {
  try {
    const conversations = await SupportConversation.find({ "messages.0": { $exists: true } })
      .populate("customer", "name email")
      .sort({ updatedAt: -1 })
      .lean();
    return res.status(200).json({ conversations });
  } catch (error) {
    console.error("Get support inbox error:", error.message);
    return res.status(500).json({ message: "Unable to load support messages" });
  }
};

exports.replyToCustomer = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.customerId)) return res.status(400).json({ message: "Invalid customer id" });
    const customer = await User.findOne({ _id: req.params.customerId, role: "customer" }).select("_id").lean();
    if (!customer) return res.status(404).json({ message: "Customer account not found" });
    const text = cleanText(req.body.text);
    if (!text) return res.status(400).json({ message: "Write a reply before sending" });
    if (text.length > 2000) return res.status(400).json({ message: "Message must be 2000 characters or fewer" });

    const conversation = await SupportConversation.findOneAndUpdate(
      { customer: req.params.customerId },
      {
        $setOnInsert: { customer: req.params.customerId },
        $push: { messages: { senderType: "support", senderRole: req.user.role, text } },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    ).populate("customer", "name email");
    return res.status(201).json({ message: "Reply sent", conversation });
  } catch (error) {
    console.error("Reply to customer error:", error.message);
    return res.status(500).json({ message: "Unable to send reply" });
  }
};
