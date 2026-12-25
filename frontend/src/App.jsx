import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Common/Navbar";

import Footer from "./components/Common/Footer";
import "./App.css";
import About from "./pages/About";
import Home from "./pages/Home";
import Hotels from "./pages/Hotels";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import RecoveryDesign from "./pages/RecoveryDesign";

import Dashboard from "./Admin/Dashboard";
import Booking from "./Admin/Booking";
import MyBookings from "./Admin/MyBookings";
import Payment from "./Admin/Payment";
import BookingSuccess from "./Admin/BookingSuccess";
import Reviews from "./Admin/Reviews";
import Messages from "./Admin/Messages";
import Profile from "./Admin/Profile";
import Settings from "./Admin/Settings";

import MDashboard from "./Manager/MDashboard";
import ManagerHelp from "./Manager/ManagerHelp";

import ProtectedRoute from "./components/Common/ProtectedRoute";

export default function App() {
  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/hotels" element={<Hotels />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<RecoveryDesign />} />
        <Route path="/reset-password" element={<RecoveryDesign reset />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/booking" element={<Booking />} />
        {/* <Route path="/Mdashboard" element={<MDashboard />} /> */}

        <Route element={<ProtectedRoute />}>
          <Route path="/booking-success" element={<BookingSuccess />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/payment" element={<Payment />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
          <Route path="/messages" element={<Messages />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["manager", "admin"]} />}>
          <Route path="/Mdashboard" element={<MDashboard />} />
          <Route path="/manager-help" element={<ManagerHelp />} />
        </Route>
        <Route path="/admin-dashboard" element={<Navigate to="/" replace />} />
      </Routes>

      <Footer />
    </>
  );
}
