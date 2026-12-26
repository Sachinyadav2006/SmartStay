
const { expirePendingBookings } = require("./services/bookingInventory");
const { startEmailWorker } = require("./services/emailNotifications");
const authroute = require("./routes/authroute");
const bookingRoutes = require("./routes/bookingRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const profileRoutes = require("./routes/profileRoutes");
const managerRoutes = require("./routes/managerRoutes");
const hotelRoutes = require("./routes/hotelRoutes");
const supportMessageRoutes = require("./routes/supportMessageRoutes");


require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();

app.use(cors());
// app.use(express.json());
app.use(express.json({ limit: "4mb" }));

app.get("/", (req, res) => {
  res.send("SmartStay Backend is running!");
});
app.use("/api/auth", authroute);
app.use("/api/bookings", bookingRoutes);
app.use("/api/hotels", hotelRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/messages", supportMessageRoutes);
app.use("/api/auth/profile", profileRoutes);
app.use("/api/manager", managerRoutes);
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  const cleanExpired = () => expirePendingBookings().catch((error) =>
    console.error("Booking expiry cleanup failed:", error.message));
  await cleanExpired();
  setInterval(cleanExpired, 15000).unref();
  startEmailWorker();

  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
};
// 
// startServer();
startServer().catch((error) => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});
