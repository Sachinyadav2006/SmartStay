const mongoose = require("mongoose");
const Hotel = require("../models/Hotel");
const Staff = require("../models/Staff");

const editableFields = ["name", "email", "phone", "role", "status"];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatStaff = (staff) => ({
  ...staff,
  hotel: staff.hotelId?.hotelName || "",
});

const sendError = (res, error, fallback) => {
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: "A team member with this email already exists." });
  }
  console.error(fallback, error.message);
  return res.status(500).json({ message: fallback });
};

const findOwnedHotel = (hotelId, managerId) =>
  Hotel.findOne({ _id: hotelId, manager: managerId }).select("_id hotelName city").lean();

exports.getStaff = async (req, res) => {
  try {
    const filter = { manager: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search?.trim()) {
      const search = escapeRegex(req.query.search.trim());
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { role: { $regex: search, $options: "i" } },
      ];
    }

    const staff = await Staff.find(filter)
      .populate("hotelId", "hotelName city")
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ staff: staff.map(formatStaff) });
  } catch (error) {
    return sendError(res, error, "Unable to fetch team members");
  }
};

exports.createStaff = async (req, res) => {
  try {
    const { hotelId, name, email, phone, role } = req.body;
    if (!mongoose.isValidObjectId(hotelId)) {
      return res.status(400).json({ message: "Select a valid hotel" });
    }
    const hotel = await findOwnedHotel(hotelId, req.user._id);
    if (!hotel) return res.status(404).json({ message: "Hotel not found for this manager" });

    const member = await Staff.create({
      manager: req.user._id,
      hotelId: hotel._id,
      name,
      email,
      phone: phone || "",
      role,
      status: "Active",
    });
    const created = await Staff.findById(member._id).populate("hotelId", "hotelName city").lean();
    return res.status(201).json({ message: "Team member added successfully", staff: formatStaff(created) });
  } catch (error) {
    return sendError(res, error, "Unable to add team member");
  }
};

exports.updateStaff = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid team member id" });
    }

    const updates = {};
    for (const field of editableFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (req.body.hotelId !== undefined) {
      if (!mongoose.isValidObjectId(req.body.hotelId)) {
        return res.status(400).json({ message: "Select a valid hotel" });
      }
      const hotel = await findOwnedHotel(req.body.hotelId, req.user._id);
      if (!hotel) return res.status(404).json({ message: "Hotel not found for this manager" });
      updates.hotelId = hotel._id;
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: "Provide at least one team member field to update" });
    }

    const member = await Staff.findOneAndUpdate(
      { _id: req.params.id, manager: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("hotelId", "hotelName city").lean();
    if (!member) return res.status(404).json({ message: "Team member not found" });
    return res.status(200).json({ message: "Team member updated successfully", staff: formatStaff(member) });
  } catch (error) {
    return sendError(res, error, "Unable to update team member");
  }
};

exports.deleteStaff = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid team member id" });
    }
    const member = await Staff.findOneAndDelete({ _id: req.params.id, manager: req.user._id });
    if (!member) return res.status(404).json({ message: "Team member not found" });
    return res.status(200).json({ message: "Team member removed successfully", staffId: member._id });
  } catch (error) {
    return sendError(res, error, "Unable to remove team member");
  }
};
