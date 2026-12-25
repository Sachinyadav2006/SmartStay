
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MDashboard.css";
import SupportMessages from "./SupportMessages";
import ManagerTools from "./ManagerTools";
import { managerRequest } from "./managerApi";
import { createManagerBooking, createManagerHotel, createManagerRoom, createManagerStaff, deleteManagerHotel, deleteManagerRoom, deleteManagerStaff, getManagerBookings, getManagerCustomers, getManagerDashboard, getManagerHotels, getManagerProfile, getManagerRooms, getManagerStaff, updateManagerBookingStatus, updateManagerHotel, updateManagerHotelStatus, updateManagerProfile, updateManagerRoom, updateManagerStaff } from "./managerApi";


const menuGroups = [
  { label: "MAIN", items: ["Dashboard", "Hotels", "Rooms", "Room Calendar", "Bookings", "Payments", "Customers"] },
  { label: "OPERATIONS", items: ["Staff", "Guest Reviews", "Support Messages", "Notifications", "Reports"] },
];
const icons = { Dashboard: "▦", Hotels: "⌂", Rooms: "▤", "Room Calendar": "▦", Bookings: "▣", Payments: "₹", Customers: "♙", Staff: "♧", "Guest Reviews": "☆", "Support Messages": "☏", Notifications: "♢", Reports: "▥", "Profile & Account": "♙" };
const toolPages = ["Notifications", "Guest Reviews", "Room Calendar", "Payments", "Reports"];

const money = (value) => `₹${Number(value).toLocaleString("en-IN")}`;
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const formatDate = (value) => value ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "—";
const fileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error("Unable to read the selected image"));
  reader.readAsDataURL(file);
});
const formatRelativeTime = (value) => {
  if (!value) return "Recently";
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};
const normalizeBooking = (booking) => ({
  id: booking._id || booking.id,
  customer: booking.user?.name || booking.user?.email || "Guest",
  hotel: booking.hotelName,
  room: booking.room,
  date: formatDate(booking.checkIn),
  amount: booking.total,
  status: booking.status === "Pending Payment" ? "Pending" : booking.status,
  paymentStatus: booking.paymentStatus || "Pending",
  paymentMethod: booking.paymentMethod || "",
  paymentId: booking.paymentId || booking.razorpayOrderId || "",
  createdAt: booking.createdAt || null,
  updatedAt: booking.updatedAt || booking.createdAt || null,
  paidAt: booking.paidAt || null,
  digitalCheckIn: booking.digitalCheckIn || null,
});
const normalizeHotel = (hotel) => ({
  id: hotel._id || hotel.id,
  name: hotel.hotelName || hotel.name,
  city: hotel.city || "",
  state: hotel.state || "",
  address: hotel.address || "",
  roomCount: hotel.roomCount || 0,
  status: hotel.status || "Active",
  image: hotel.image || "",
  propertyType: hotel.propertyType || "Hotel",
  category: hotel.category || "Unrated",
  country: hotel.country || "India",
  postalCode: hotel.postalCode || "",
  phone: hotel.contactNumber || hotel.phone || "",
  email: hotel.contactEmail || hotel.email || "",
  checkIn: hotel.checkIn || "14:00",
  checkOut: hotel.checkOut || "11:00",
  description: hotel.description || "",
  amenities: Array.isArray(hotel.amenities) ? hotel.amenities.join(", ") : "",
});
const normalizeRoom = (room) => ({
  id: room._id || room.id,
  hotelId: room.hotelId?._id || room.hotelId,
  hotel: room.hotelId?.hotelName || room.hotel || "Hotel",
  name: room.name,
  type: room.type,
  beds: `${room.bedCount || 1} ${room.bedType || "bed"}`,
  capacity: Number(room.adults || 0) + Number(room.children || 0) || room.capacity || 1,
  rate: room.rate,
  status: room.status,
  image: room.image || "",
  bedType: room.bedType || "Single bed",
  bedCount: room.bedCount || 1,
  adults: room.adults || 2,
  children: room.children || 0,
  size: room.size || "",
  amenities: Array.isArray(room.amenities) ? room.amenities.join(", ") : "",
  description: room.description || "",
});
const normalizeStaff = (member) => ({
  id: member._id || member.id,
  name: member.name || "",
  email: member.email || "",
  phone: member.phone || "",
  role: member.role || "Other",
  hotelId: member.hotelId?._id || member.hotelId || "",
  hotel: member.hotel || member.hotelId?.hotelName || "",
  status: member.status || "Active",
});
const normalizeRemoteData = (dashboard, roomResponse, hotelResponse) => {
  const rooms = (roomResponse.rooms || []).map(normalizeRoom);
  const hotelRecords = hotelResponse?.hotels || dashboard.hotels || [];
  return {
  summary: dashboard.summary || {},
  operations: dashboard.operations || {},
  hotels: hotelRecords.map((hotel) => ({
    ...normalizeHotel(hotel),
    roomCount: rooms.filter((room) => String(room.hotelId) === String(hotel._id || hotel.id)).length,
  })),
  rooms,
  bookings: (dashboard.recentBookings || []).map(normalizeBooking),
  revenueByMonth: dashboard.revenueByMonth || [],
  };
};

function MDashboard() {
  const navigateRoute = useNavigate();
  const [active, setActive] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("This month");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [managerBookings, setManagerBookings] = useState([]);
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingPagination, setBookingPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState("");
  const [savingBookingId, setSavingBookingId] = useState("");
  const [managerCustomers, setManagerCustomers] = useState([]);
  const [customerPage, setCustomerPage] = useState(1);
  const [customerPagination, setCustomerPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState("");
  const [bookings, setBookings] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [staff, setStaff] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffSaving, setStaffSaving] = useState(false);
  const [staffError, setStaffError] = useState("");
  const [bookingGuestsLoading, setBookingGuestsLoading] = useState(false);
  const [bookingGuestsError, setBookingGuestsError] = useState("");
  const [editingStaffId, setEditingStaffId] = useState("");
  const [editingHotelId, setEditingHotelId] = useState("");
  const [editingRoomId, setEditingRoomId] = useState("");
  const [savingRoomId, setSavingRoomId] = useState("");
  const [savingHotelId, setSavingHotelId] = useState("");
  const [hotelCount, setHotelCount] = useState(0);
  const [roomCount, setRoomCount] = useState(0);
  const [availableRoomCount, setAvailableRoomCount] = useState(0);
  const [dashboardSummary, setDashboardSummary] = useState({});
  const [dashboardOperations, setDashboardOperations] = useState({});
  const [revenueByMonth, setRevenueByMonth] = useState([]);
  const [apiStatus, setApiStatus] = useState("loading");
  const [apiError, setApiError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profile, setProfile] = useState({ name: "", email: "", phone: "", role: "manager" });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [modal, setModal] = useState("");
  const [toast, setToast] = useState("");

  const filteredBookings = useMemo(() => bookings.filter((booking) => {
    const matchesSearch = `${booking.id} ${booking.customer} ${booking.hotel}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (statusFilter === "All statuses" || booking.status === statusFilter);
  }), [bookings, search, statusFilter]);






  const managerActivities = useMemo(() => bookings.flatMap((booking) => {
    const bookingTime = booking.status === "Pending" ? booking.createdAt : booking.updatedAt || booking.createdAt;
    const bookingTitle = booking.status === "Cancelled"
      ? "Booking cancelled"
      : booking.status === "Completed"
        ? "Booking completed"
        : booking.status === "Confirmed"
          ? "Booking confirmed"
          : "New booking received";
    const events = [{ key: `${booking.id}-booking`, title: bookingTitle, detail: `#${booking.id} · ${booking.hotel} · ${booking.customer}`, date: bookingTime }];
    if (booking.paymentStatus && booking.paymentStatus !== "Pending") {
      events.push({
        key: `${booking.id}-payment`,
        title: `Payment ${booking.paymentStatus.toLowerCase()}`,
        detail: `${money(booking.amount)} · #${booking.id}${booking.paymentMethod ? ` · ${booking.paymentMethod}` : ""}`,
        date: booking.paidAt || booking.updatedAt || booking.createdAt,
      });
    }
    return events;
  }).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, 8)
    .map((event) => [event.title, event.detail, formatRelativeTime(event.date), event.key]), [bookings]);

  useEffect(() => {
    let mounted = true;
    managerRequest("/api/manager/notifications")
      .then((result) => { if (mounted) setUnreadCount(result.unreadCount || 0); })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    setApiStatus("loading");
    setApiError("");
    const apiPeriod = period === "This year" ? "year" : period === "This week" ? "week" : "month";
    Promise.all([getManagerDashboard(apiPeriod), getManagerRooms(), getManagerHotels()])
      .then(([dashboard, roomResponse, hotelResponse]) => {
        if (!mounted) return;
        const data = normalizeRemoteData(dashboard, roomResponse, hotelResponse);
        setDashboardSummary(data.summary);
        setDashboardOperations(data.operations);
        setRevenueByMonth(data.revenueByMonth);
        setHotels(data.hotels);
        setRooms(data.rooms);
        setBookings(data.bookings);
        setHotelCount(data.summary.totalHotels ?? data.hotels.length);
        setRoomCount(data.summary.totalRooms ?? data.rooms.length);
        setAvailableRoomCount(data.summary.availableRooms ?? 0);
        setApiStatus("connected");
      })
      .catch((error) => {
        if (!mounted) return;
        setApiStatus("error");
        setApiError(error.message || "Could not load manager data.");
      });
    return () => { mounted = false; };
  }, [loadAttempt]);

  useEffect(() => {
    if (active !== "Bookings") return undefined;
    let mounted = true;
    const timer = window.setTimeout(async () => {
      setBookingsLoading(true);
      setBookingsError("");
      try {
        const result = await getManagerBookings({ page: bookingPage, limit: 20, status: active === "Bookings" ? statusFilter : "All statuses", search });
        if (!mounted) return;
        setManagerBookings((result.bookings || []).map(normalizeBooking));
        setBookingPagination(result.pagination || { page: 1, total: 0, totalPages: 1 });
      } catch (error) {
        if (mounted) setBookingsError(error.message || "Unable to load bookings.");
      } finally {
        if (mounted) setBookingsLoading(false);
      }
    }, 250);
    return () => { mounted = false; window.clearTimeout(timer); };
  }, [active, bookingPage, search, statusFilter]);

  useEffect(() => {
    if (active !== "Customers") return undefined;
    let mounted = true;
    const timer = window.setTimeout(async () => {
      setCustomersLoading(true);
      setCustomersError("");
      try {
        const result = await getManagerCustomers({ page: customerPage, limit: 20, search });
        if (!mounted) return;
        setManagerCustomers(result.customers || []);
        setCustomerPagination(result.pagination || { page: 1, total: 0, totalPages: 1 });
      } catch (error) {
        if (mounted) setCustomersError(error.message || "Unable to load customers.");
      } finally {
        if (mounted) setCustomersLoading(false);
      }
    }, 250);
    return () => { mounted = false; window.clearTimeout(timer); };
  }, [active, customerPage, search]);

  useEffect(() => {
    if (active !== "Staff") return undefined;
    let mounted = true;
    setStaffLoading(true);
    setStaffError("");
    getManagerStaff()
      .then((result) => { if (mounted) setStaff((result.staff || []).map(normalizeStaff)); })
      .catch((error) => { if (mounted) setStaffError(error.message || "Unable to load team members."); })
      .finally(() => { if (mounted) setStaffLoading(false); });
    return () => { mounted = false; };
  }, [active]);

  useEffect(() => {
    if (active !== "Settings" && active !== "Profile & Account") return undefined;
    let mounted = true;
    setProfileLoading(true);
    setProfileError("");
    getManagerProfile()
      .then((result) => { if (mounted) setProfile(result.user || {}); })
      .catch((error) => { if (mounted) setProfileError(error.message || "Unable to load manager profile."); })
      .finally(() => { if (mounted) setProfileLoading(false); });
    return () => { mounted = false; };
  }, [active]);

  const navigate = (page) => {
    setActive(page);
    setSidebarOpen(false);
    setSearch("");
    setBookingPage(1);
    setCustomerPage(1);
    if (page === "Bookings" || page === "Payments") setStatusFilter("All statuses");
  };
  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(""), 2600); };
  const logoutManager = () => {
    ["token", "authToken", "smartstayToken", "user"].forEach((key) => localStorage.removeItem(key));
    navigateRoute("/login", { replace: true });
  };
  const saveManagerProfile = async (event) => {
    event.preventDefault();
    setProfileSaving(true);
    const formData = new FormData(event.currentTarget);
    try {
      const result = await updateManagerProfile({ name: formData.get("name"), phone: formData.get("phone") });
      setProfile(result.user || profile);
      notify("Profile updated successfully.");
    } catch (error) {
      notify(error.message || "Unable to update profile.");
    } finally {
      setProfileSaving(false);
    }
  };
  const changeRoomStatus = async (roomId, status) => {
    setSavingRoomId(roomId);
    try {
      await updateManagerRoom(roomId, { status });
      const [dashboard, roomResponse, hotelResponse] = await Promise.all([
        getManagerDashboard("month"), getManagerRooms(), getManagerHotels(),
      ]);
      const data = normalizeRemoteData(dashboard, roomResponse, hotelResponse);
      setRooms(data.rooms);
      setHotels(data.hotels);
      setDashboardSummary(data.summary);
      setHotelCount(data.summary.totalHotels ?? data.hotels.length);
      setRoomCount(data.summary.totalRooms ?? data.rooms.length);
      setAvailableRoomCount(data.summary.availableRooms ?? 0);
      notify("Room status updated.");
    } catch (error) {
      notify(error.message || "Unable to update room status.");
    } finally {
      setSavingRoomId("");
    }
  };
  const changeHotelStatus = async (hotelId, status) => {
    setSavingHotelId(hotelId);
    try {
      await updateManagerHotelStatus(hotelId, status);
      const [dashboard, hotelResponse] = await Promise.all([
        getManagerDashboard("month"), getManagerHotels(),
      ]);
      const updatedHotels = (hotelResponse.hotels || []).map((hotel) => ({
        ...normalizeHotel(hotel),
        roomCount: rooms.filter((room) => String(room.hotelId) === String(hotel._id || hotel.id)).length,
      }));
      setHotels(updatedHotels);
      setDashboardSummary(dashboard.summary || {});
      setHotelCount(dashboard.summary?.totalHotels ?? updatedHotels.length);
      notify("Hotel status updated.");
    } catch (error) {
      notify(error.message || "Unable to update hotel status.");
    } finally {
      setSavingHotelId("");
    }
  };
  const changeBookingStatus = async (bookingId, status) => {
    setSavingBookingId(bookingId);
    try {
      await updateManagerBookingStatus(bookingId, status);
      const [result, dashboard] = await Promise.all([
        getManagerBookings({ page: bookingPage, limit: 20, status: active === "Bookings" ? statusFilter : "All statuses", search }),
        getManagerDashboard("month"),
      ]);
      setManagerBookings((result.bookings || []).map(normalizeBooking));
      setBookingPagination(result.pagination || { page: 1, total: 0, totalPages: 1 });
      setDashboardSummary(dashboard.summary || {});
      notify("Booking status updated.");
    } catch (error) {
      notify(error.message || "Unable to update booking status.");
    } finally {
      setSavingBookingId("");
    }
  };
  const changeStaffStatus = async (staffId, status) => {
    setStaffSaving(true);
    try {
      const result = await updateManagerStaff(staffId, { status });
      setStaff((current) => current.map((member) => member.id === staffId ? normalizeStaff(result.staff) : member));
      notify("Team member status updated.");
    } catch (error) {
      notify(error.message || "Unable to update team member status.");
    } finally {
      setStaffSaving(false);
    }
  };
  const removeStaffMember = async (staffId) => {
    const member = staff.find((entry) => entry.id === staffId);
    if (!member || !window.confirm(`Remove ${member.name} from your team?`)) return;
    try {
      await deleteManagerStaff(staffId);
      setStaff((current) => current.filter((entry) => entry.id !== staffId));
      notify("Team member removed.");
    } catch (error) {
      notify(error.message || "Unable to remove team member.");
    }
  };
  const editStaffMember = (staffId) => {
    setEditingStaffId(staffId);
    setModal("Edit team member");
  };
  const editHotel = (hotelId) => { setEditingHotelId(hotelId); setModal("Edit hotel"); };
  const editRoom = (roomId) => { setEditingRoomId(roomId); setModal("Edit room"); };
  const removeHotel = async (hotelId) => {
    const hotel = hotels.find((item) => item.id === hotelId);
    if (!hotel || !window.confirm(`Delete ${hotel.name}? Hotels with rooms or bookings cannot be deleted.`)) return;
    try {
      await deleteManagerHotel(hotelId);
      setHotels((items) => items.filter((item) => item.id !== hotelId));
      setHotelCount((count) => Math.max(0, count - 1));
      notify("Hotel deleted.");
    } catch (error) { notify(error.message || "Unable to delete hotel."); }
  };
  const removeRoom = async (roomId) => {
    const room = rooms.find((item) => item.id === roomId);
    if (!room || !window.confirm(`Delete ${room.name}?`)) return;
    try {
      await deleteManagerRoom(roomId);
      setRooms((items) => items.filter((item) => item.id !== roomId));
      setRoomCount((count) => Math.max(0, count - 1));
      notify("Room deleted.");
    } catch (error) { notify(error.message || "Unable to delete room."); }
  };
  const openCreateBooking = async () => {
    setModal("Create booking");
    setBookingGuestsLoading(true);
    setBookingGuestsError("");
    try {
      const result = await getManagerCustomers({ page: 1, limit: 100 });
      setManagerCustomers(result.customers || []);
    } catch (error) {
      setBookingGuestsError(error.message || "Unable to load existing guests.");
    } finally {
      setBookingGuestsLoading(false);
    }
  };
  const loadPeriod = async (nextPeriod) => {
    setPeriod(nextPeriod);
    const apiPeriod = nextPeriod === "This year" ? "year" : nextPeriod === "This week" ? "week" : "month";
    try {
      const dashboard = await getManagerDashboard(apiPeriod);
      setDashboardSummary(dashboard.summary || {});
      setDashboardOperations(dashboard.operations || {});
      setRevenueByMonth(dashboard.revenueByMonth || []);
      setBookings((dashboard.recentBookings || []).map(normalizeBooking));
      setApiError("");
      setApiStatus("connected");
    } catch (error) {
      setApiError(error.message || "Could not load manager data.");
      setApiStatus("error");
    }
  };
  const submitForm = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const data = Object.fromEntries([...formData.entries()].filter(([key]) => !["imageFile", "imageUrl", "currentImage"].includes(key)));
    if (modal === "Add a hotel" || modal === "Edit hotel" || modal === "Add a room" || modal === "Edit room") {
      const imageFile = formData.get("imageFile");
      data.image = String(formData.get("imageUrl") || formData.get("currentImage") || "").trim();
      if (imageFile instanceof File && imageFile.size) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(imageFile.type) || imageFile.size > 2.5 * 1024 * 1024) {
          notify("Choose a JPEG, PNG or WebP image up to 2.5 MB.");
          return;
        }
        try { data.image = await fileAsDataUrl(imageFile); }
        catch (error) { notify(error.message); return; }
      }
    }
    if (["Add a hotel", "Edit hotel"].includes(modal)) {
      try {
        if (modal === "Edit hotel") await updateManagerHotel(editingHotelId, data);
        else await createManagerHotel(data);
        const [dashboard, roomResponse, hotelResponse] = await Promise.all([
          getManagerDashboard("month"), getManagerRooms(), getManagerHotels(),
        ]);
        const remote = normalizeRemoteData(dashboard, roomResponse, hotelResponse);
        setDashboardSummary(remote.summary);
        setDashboardOperations(remote.operations);
        setHotels(remote.hotels);
        setRooms(remote.rooms);
        setBookings(remote.bookings);
        setHotelCount(remote.summary.totalHotels ?? remote.hotels.length);
        setRoomCount(remote.summary.totalRooms ?? remote.rooms.length);
        setAvailableRoomCount(remote.summary.availableRooms ?? 0);
        setActive("Hotels");
        setApiStatus("connected");
        setApiError("");
        notify(modal === "Edit hotel" ? "Hotel updated successfully." : "Hotel saved successfully.");
        setEditingHotelId("");
      } catch (error) {
        notify(error.message || "Unable to save hotel.");
        return;
      }
    } else if (["Add a room", "Edit room"].includes(modal)) {
      try {
        if (modal === "Edit room") await updateManagerRoom(editingRoomId, data);
        else await createManagerRoom(data);
        const [dashboard, roomResponse, hotelResponse] = await Promise.all([
          getManagerDashboard("month"), getManagerRooms(), getManagerHotels(),
        ]);
        const remote = normalizeRemoteData(dashboard, roomResponse, hotelResponse);
        setDashboardSummary(remote.summary);
        setDashboardOperations(remote.operations);
        setHotels(remote.hotels);
        setRooms(remote.rooms);
        setBookings(remote.bookings);
        setHotelCount(remote.summary.totalHotels ?? remote.hotels.length);
        setRoomCount(remote.summary.totalRooms ?? remote.rooms.length);
        setAvailableRoomCount(remote.summary.availableRooms ?? 0);
        setApiStatus("connected");
        setApiError("");
        setActive("Rooms");
        notify(modal === "Edit room" ? "Room updated successfully." : "Room saved successfully.");
        setEditingRoomId("");
      } catch (error) {
        notify(error.message || "Unable to save room.");
        return;
      }
    } else if (modal === "Add team member" || modal === "Edit team member") {
      setStaffSaving(true);
      try {
        if (modal === "Edit team member") {
          const result = await updateManagerStaff(editingStaffId, data);
          setStaff((current) => current.map((member) => member.id === editingStaffId ? normalizeStaff(result.staff) : member));
          notify("Team member updated successfully.");
        } else {
          const result = await createManagerStaff(data);
          setStaff((current) => [normalizeStaff(result.staff), ...current]);
          notify("Team member added successfully.");
        }
        setActive("Staff");
        setEditingStaffId("");
      } catch (error) {
        notify(error.message || "Unable to save team member.");
        return;
      } finally {
        setStaffSaving(false);
      }
    } else if (modal === "Create booking") {
      setStaffSaving(true);
      try {
        const result = await createManagerBooking(data);
        const createdBooking = normalizeBooking(result.booking);
        setManagerBookings((current) => [createdBooking, ...current.filter((booking) => booking.id !== createdBooking.id)]);
        setBookings((current) => [createdBooking, ...current.filter((booking) => booking.id !== createdBooking.id)]);
        setBookingPagination((current) => ({ ...current, total: (current.total || 0) + 1 }));
        setDashboardSummary((current) => ({ ...current, totalBookings: (current.totalBookings || 0) + 1, pendingBookings: (current.pendingBookings || 0) + 1 }));
        setActive("Bookings");
        notify(`${result.message || "Booking created; payment is pending."} Total: ${money(createdBooking.amount)}.`);
      } catch (error) {
        notify(error.message || "Unable to create booking.");
        return;
      } finally {
        setStaffSaving(false);
      }
    }
    setModal("");
  };

  return (
    <div className="manager-app">
      <aside className={`manager-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="manager-brand"><div className="brand-logo">S</div><div><b>SmartStay</b><span>MANAGER PANEL</span></div></div>
        <p className="menu-group account-menu-label">ACCOUNT</p>
        <button className={`manager-nav-link profile-nav-link ${active === "Profile & Account" ? "active" : ""}`} onClick={() => navigate("Profile & Account")}><span className="nav-icon">{icons["Profile & Account"]}</span><span>Profile &amp; Account</span></button>
        <nav className="manager-navigation" aria-label="Manager navigation">
          {menuGroups.map((group) => <div key={group.label}>
            <p className="menu-group">{group.label}</p>
            {group.items.map((item) => <button key={item} className={`manager-nav-link ${active === item ? "active" : ""}`} onClick={() => navigate(item)}>
              <span className="nav-icon">{icons[item]}</span><span>{item}</span>{item === "Notifications" && unreadCount > 0 && <span className="nav-count">{unreadCount}</span>}
            </button>)}
          </div>)}
        </nav>
        <div className="sidebar-bottom"><div className="help-card"><span>Need a hand?</span><small>Questions about your account or properties?</small><button onClick={() => navigateRoute("/manager-help")}>Open help center →</button></div><button className="sidebar-logout" onClick={logoutManager}>↪ <span>Log out</span></button></div>
      </aside>
      {sidebarOpen && <button className="manager-sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}

      <main className="manager-main">
        <header className="manager-topbar">
          <div className="topbar-left"><button className="mobile-menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu">☰</button><div><h1>{active}</h1><p>Welcome back, Manager</p></div></div>
          <div className="topbar-actions"><label className="manager-search"><span>⌕</span><input type="search" placeholder={`Search ${active === "Dashboard" ? "bookings" : active.toLowerCase()}...`} value={search} onChange={(e) => { setSearch(e.target.value); setBookingPage(1); setCustomerPage(1); }} /></label><button className="topbar-notification" onClick={() => navigate("Notifications")} aria-label="Open notifications">♢<i /></button><button className="topbar-profile" onClick={() => navigate("Profile & Account")} aria-label="Open Profile & Account"><span className="profile-avatar">{(profile.name || "M").charAt(0).toUpperCase()}</span><span><b>{profile.name || "Manager"}</b><small>{profile.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : "Manager"}</small></span><span className="profile-chevron">⌄</span></button></div>
        </header>

        <div className="manager-content">
          {apiStatus === "loading" ? <p role="status">Loading manager data…</p> :
            apiStatus === "error" ? <div className="api-warning" role="alert">
              <b>Manager data could not be loaded.</b><p>{apiError}</p>
              <button className="button-primary" onClick={() => setLoadAttempt((n) => n + 1)}>Retry</button>
            </div> : <>
          {active === "Dashboard" ? <DashboardContent bookings={filteredBookings} activities={managerActivities} hotelCount={hotelCount} roomCount={roomCount} availableRoomCount={availableRoomCount} summary={dashboardSummary} operations={dashboardOperations} revenueByMonth={revenueByMonth} period={period} onPeriodChange={loadPeriod} navigate={navigate} openModal={setModal} openCreateBooking={openCreateBooking} /> : active === "Support Messages" ? <SupportMessages /> : toolPages.includes(active) ? <ManagerTools page={active} onUnreadCount={setUnreadCount} /> : (
            <SectionContent page={active} search={search} summary={dashboardSummary} activities={managerActivities} bookings={active === "Bookings" || active === "Payments" ? managerBookings : filteredBookings} bookingsLoading={bookingsLoading} bookingsError={bookingsError} bookingPagination={bookingPagination} bookingPage={bookingPage} setBookingPage={setBookingPage} customers={managerCustomers} customersLoading={customersLoading} customersError={customersError} customerPagination={customerPagination} customerPage={customerPage} setCustomerPage={setCustomerPage} profile={profile} profileError={profileError} profileLoading={profileLoading} profileSaving={profileSaving} onSaveProfile={saveManagerProfile} onProfileChange={setProfile} hotels={hotels} rooms={rooms} staff={staff} staffLoading={staffLoading} staffError={staffError} staffSaving={staffSaving} onStaffStatusChange={changeStaffStatus} onRemoveStaff={removeStaffMember} onEditStaff={editStaffMember} onCreateBooking={openCreateBooking} savingRoomId={savingRoomId} onRoomStatusChange={changeRoomStatus} savingHotelId={savingHotelId} onHotelStatusChange={changeHotelStatus} onEditHotel={editHotel} onRemoveHotel={removeHotel} onEditRoom={editRoom} onRemoveRoom={removeRoom} savingBookingId={savingBookingId} onBookingStatusChange={changeBookingStatus} statusFilter={statusFilter} setStatusFilter={(value) => { setStatusFilter(value); setBookingPage(1); }} openModal={setModal} navigate={navigate} />
          )}
          </>}
          <footer className="manager-footer"><span>© 2026 SmartStay</span><span>Hotel operations, all in one place <b>✦</b></span></footer>
        </div>
      </main>

      {apiStatus === "connected" && modal && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) { setModal(""); setEditingStaffId(""); setEditingHotelId(""); setEditingRoomId(""); } }}>
          <section className="manager-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <button className="modal-close" onClick={() => { setModal(""); setEditingStaffId(""); setEditingHotelId(""); setEditingRoomId(""); }} aria-label="Close">×</button>
            <span className="eyebrow">SMARTSTAY MANAGER</span>
            <h2 id="modal-title">{modal}</h2>
            <p>
              {modal === "Add a hotel" || modal === "Edit hotel"
                ? "Add the property’s contact, address and image details."
                : modal === "Add a room" || modal === "Edit room"
                  ? "Set up room details, capacity, image and nightly pricing."
                  : modal === "Add team member" || modal === "Edit team member"
                    ? "Enter the team member’s contact details, role and assigned property."
                    : modal === "Create booking"
                      ? "Choose an existing guest and the stay details. The server checks room availability and calculates the total."
                  : "Enter the details below. This frontend preview keeps changes in this session only."}
            </p>
            <form onSubmit={submitForm}>
              {modal === "Add a hotel" || modal === "Edit hotel" ? (() => { const hotel = hotels.find((item) => item.id === editingHotelId) || {}; return (
                <div className="form-grid">
                  <label className="form-span-2">Hotel / property name *
                    <input name="name" required defaultValue={hotel.name || ""} placeholder="e.g. SmartStay City Centre" />
                  </label>
                  <label>Property type *
                    <select name="propertyType" required defaultValue={hotel.propertyType || "Hotel"}>
                      <option value="" disabled>Select type</option>
                      <option>Hotel</option><option>Resort</option><option>Guest house</option>
                      <option>Serviced apartment</option><option>Hostel</option>
                    </select>
                  </label>
                  <label>Star category
                    <select name="category" defaultValue={hotel.category || "Unrated"}>
                      <option>Unrated</option><option>3 star</option><option>4 star</option><option>5 star</option>
                    </select>
                  </label>
                  <label className="form-span-2">Address *
                    <input name="address" required defaultValue={hotel.address || ""} placeholder="Building, street and area" />
                  </label>
                  <label>City *<input name="city" required defaultValue={hotel.city || ""} placeholder="City" /></label>
                  <label>State / region *<input name="state" required defaultValue={hotel.state || ""} placeholder="State" /></label>
                  <label>PIN / postal code *<input name="postalCode" required inputMode="numeric" defaultValue={hotel.postalCode || ""} placeholder="Postal code" /></label>
                  <label>Country *<input name="country" required defaultValue={hotel.country || "India"} /></label>
                  <label>Contact phone *<input name="phone" required type="tel" defaultValue={hotel.phone || ""} placeholder="+91 98765 43210" /></label>
                  <label>Contact email *<input name="email" required type="email" defaultValue={hotel.email || ""} placeholder="hotel@example.com" /></label>
                  <label>Check-in time<input name="checkIn" type="time" defaultValue={hotel.checkIn || "14:00"} /></label>
                  <label>Check-out time<input name="checkOut" type="time" defaultValue={hotel.checkOut || "11:00"} /></label>
                  <label className="form-span-2">Property description
                    <textarea name="description" rows="3" defaultValue={hotel.description || ""} placeholder="Briefly describe the property and its services" />
                  </label>
                  <label className="form-span-2">Image URL (optional)<input name="imageUrl" type="url" defaultValue={hotel.image?.startsWith("https://") ? hotel.image : ""} placeholder="https://example.com/hotel.jpg" /></label>
                  <label className="form-span-2">Or upload hotel image<input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" /></label>
                  <input type="hidden" name="currentImage" value={hotel.image || ""} />
                </div>
              ); })() : modal === "Add a room" || modal === "Edit room" ? (() => { const room = rooms.find((item) => item.id === editingRoomId) || {}; return (
                <div className="form-grid">
                  <label className="form-span-2">Hotel / property *
                    <select name="hotelId" required defaultValue={room.hotelId || ""}>
                      <option value="" disabled>Select a property</option>
                      {hotels.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name} · {hotel.city}</option>)}
                    </select>
                  </label>
                  <label>Room name / number *<input name="name" required defaultValue={room.name || ""} placeholder="e.g. Deluxe 204" /></label>
                  <label>Room type *
                    <select name="type" required defaultValue={room.type || ""}>
                      <option value="" disabled>Select type</option>
                      <option>Standard</option><option>Deluxe</option><option>Premium</option>
                      <option>Suite</option><option>Family</option><option>Accessible</option>
                    </select>
                  </label>
                  <label>Bed type *
                    <select name="bedType" required defaultValue={room.bedType || ""}>
                      <option value="" disabled>Select bed type</option>
                      <option>Single bed</option><option>Twin beds</option><option>Double bed</option>
                      <option>Queen bed</option><option>King bed</option><option>Bunk beds</option>
                    </select>
                  </label>
                  <label>Number of beds *<input name="bedCount" type="number" min="1" max="10" required defaultValue={room.bedCount || 1} /></label>
                  <label>Adults *<input name="adults" type="number" min="1" max="20" required defaultValue={room.adults || 2} /></label>
                  <label>Children allowed<input name="children" type="number" min="0" max="20" defaultValue={room.children || 0} /></label>
                  <label>Room size (sq ft)<input name="size" type="number" min="0" defaultValue={room.size || ""} placeholder="e.g. 320" /></label>
                  <label>Price per night (₹) *<input name="rate" type="number" min="1" required defaultValue={room.rate || ""} placeholder="e.g. 5000" /></label>
                  <label>Availability *
                    <select name="status" required defaultValue={room.status || "Available"}>
                      <option>Available</option><option>Occupied</option><option>Maintenance</option><option>Out of service</option>
                    </select>
                  </label>
                  <label className="form-span-2">Amenities<input name="amenities" defaultValue={room.amenities || ""} placeholder="Wi-Fi, air conditioning, TV" /></label>
                  <label className="form-span-2">Room description
                    <textarea name="description" rows="3" defaultValue={room.description || ""} placeholder="Add useful details about this room" />
                  </label>
                  <label className="form-span-2">Image URL (optional)<input name="imageUrl" type="url" defaultValue={room.image?.startsWith("https://") ? room.image : ""} placeholder="https://example.com/room.jpg" /></label>
                  <label className="form-span-2">Or upload room image<input name="imageFile" type="file" accept="image/jpeg,image/png,image/webp" /></label>
                  <input type="hidden" name="currentImage" value={room.image || ""} />
                </div>
              ); })() : modal === "Add team member" || modal === "Edit team member" ? (
                <div className="form-grid">
                  <label className="form-span-2">Full name *<input name="name" required defaultValue={staff.find((member) => member.id === editingStaffId)?.name || ""} placeholder="e.g. Aditi Sharma" /></label>
                  <label>Email address *<input name="email" required type="email" defaultValue={staff.find((member) => member.id === editingStaffId)?.email || ""} placeholder="name@example.com" /></label>
                  <label>Phone number<input name="phone" type="tel" defaultValue={staff.find((member) => member.id === editingStaffId)?.phone || ""} placeholder="+91 98765 43210" /></label>
                  <label>Role *
                    <select name="role" required defaultValue={staff.find((member) => member.id === editingStaffId)?.role || ""}>
                      <option value="" disabled>Select a role</option><option>Property manager</option><option>Front desk</option><option>Housekeeping</option><option>Maintenance</option><option>Security</option><option>Other</option>
                    </select>
                  </label>
                  <label>Assigned property *
                    <select name="hotelId" required defaultValue={staff.find((member) => member.id === editingStaffId)?.hotelId || ""}>
                      <option value="" disabled>Select a property</option>
                      {hotels.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name} · {hotel.city}</option>)}
                    </select>
                  </label>
                </div>
              ) : modal === "Create booking" ? (
                <div className="form-grid">
                  {bookingGuestsError && <p className="profile-form-error form-span-2" role="alert">{bookingGuestsError}</p>}
                  <label className="form-span-2">Existing guest *
                    <select name="guestId" required defaultValue="" disabled={bookingGuestsLoading}>
                      <option value="" disabled>{bookingGuestsLoading ? "Loading guests…" : "Select a guest"}</option>
                      {managerCustomers.map((guest) => <option key={guest._id} value={guest._id}>{guest.name} · {guest.email || "No email"}</option>)}
                    </select>
                  </label>
                  {!bookingGuestsLoading && !managerCustomers.length && !bookingGuestsError && <p className="form-help form-span-2">No existing guest accounts with bookings were found.</p>}
                  <label className="form-span-2">Hotel *
                    <select name="hotelId" required defaultValue="">
                      <option value="" disabled>Select a property</option>
                      {hotels.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name} · {hotel.city}</option>)}
                    </select>
                  </label>
                  <label>Room type *
                    <select name="room" required defaultValue=""><option value="" disabled>Select room type</option><option>Standard</option><option>Deluxe</option><option>Suite</option></select>
                  </label>
                  <label>Guests *<input name="guests" type="number" min="1" max="20" defaultValue="1" required /></label>
                  <label>Rooms *<input name="rooms" type="number" min="1" max="20" defaultValue="1" required /></label>
                  <label>Check-in *<input name="checkIn" type="date" min={new Date().toISOString().slice(0, 10)} required /></label>
                  <label>Check-out *<input name="checkOut" type="date" min={new Date().toISOString().slice(0, 10)} required /></label>
                  <p className="form-help form-span-2">The booking starts as Pending Payment. The guest still needs to complete payment.</p>
                </div>
              ) : (
                <div className="form-grid">
                  <label className="form-span-2">Name<input name="name" required placeholder="Enter a name" /></label>
                  <label className="form-span-2">Notes<textarea name="notes" rows="3" placeholder="Optional details" /></label>
                </div>
              )}
              <div className="modal-actions">
                <button type="button" className="button-quiet" onClick={() => { setModal(""); setEditingStaffId(""); setEditingHotelId(""); setEditingRoomId(""); }}>Cancel</button>
                <button className="button-primary" type="submit" disabled={staffSaving && ["Add team member", "Edit team member", "Create booking"].includes(modal)}>
                  {staffSaving && ["Add team member", "Edit team member", "Create booking"].includes(modal) ? "Saving…" : ["Add a hotel", "Add a room", "Edit hotel", "Edit room"].includes(modal) ? modal.startsWith("Edit") ? "Save changes" : "Save" : modal === "Edit team member" ? "Save changes" : modal === "Create booking" ? "Create booking" : "Save details"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {toast && <div className="manager-toast" role="status">✓ {toast}</div>}
    </div>
  );
}

function DashboardContent({ bookings, activities, hotelCount, roomCount, availableRoomCount, summary, operations, revenueByMonth, period, onPeriodChange, navigate, openModal, openCreateBooking }) {
  const stats = [["Total hotels", String(hotelCount).padStart(2, "0"), "Your properties", "⌂", "mint"], ["Total rooms", String(roomCount), `${availableRoomCount} available`, "▤", "lilac"], ["Bookings this period", String(summary.totalBookings ?? 0), `${summary.pendingBookings ?? 0} pending`, "▣", "peach"], ["Paid revenue", money(summary.paidRevenue ?? 0), "Real payments only", "₹", "blue"]];
  const revenueValues = revenueByMonth.map((item) => Number(item.revenue) || 0);
  const maxRevenue = Math.max(...revenueValues, 1);
  const fallbackBars = [38, 54, 45, 70, 54, 82, 63, 91, 68, 78, 59, 96];
  const chartBars = revenueValues.length === 12 ? revenueValues.map((value) => value ? Math.max(5, Math.round((value / maxRevenue) * 100)) : 3) : fallbackBars;
  const occupancy = Math.max(0, Math.min(100, Number(summary.occupancyRate) || 0));
  return <>
    <div className="welcome-row"><div><span className="eyebrow">LIVE PROPERTY OVERVIEW</span><h2>Your property overview</h2><p>Here’s what’s happening across your hotels today.</p></div><button className="button-primary" onClick={() => openModal("Add a hotel")}>＋ Add hotel</button></div>
    <section className="manager-stats-grid">{stats.map(([label, value, change, icon, tint]) => <article className="manager-stat-card" key={label}><div className="stat-card-top"><span>{label}</span><span className={`stat-card-icon ${tint}`}>{icon}</span></div><h3>{value}</h3><p><b>↗</b> {change}</p></article>)}</section>
    <section className="manager-section"><div className="manager-section-heading"><div><h2>Quick actions</h2><p>Common tasks, ready when you are</p></div></div><div className="quick-actions-grid">{[["Add hotel", "Register a new property", "⌂"], ["Add room", "Create a room listing", "▤"], ["New booking", "Create a guest reservation", "▣"], ["View reports", "Explore business trends", "▥"]].map(([title, detail, icon]) => <button className="manager-quick-card" key={title} onClick={() => title === "View reports" ? navigate("Reports") : title === "New booking" ? openCreateBooking() : openModal(title === "Add room" ? "Add a room" : "Add a hotel")}><span className="quick-icon">{icon}</span><span><b>{title}</b><small>{detail}</small></span><i>↗</i></button>)}</div></section>
    <section className="manager-middle-grid"><article className="manager-panel revenue-panel"><div className="manager-section-heading"><div><h2>Revenue overview</h2><p>Paid revenue by month</p></div><select value={period} onChange={(e) => onPeriodChange(e.target.value)} aria-label="Revenue period"><option>This year</option><option>This month</option><option>This week</option></select></div><div className="revenue-summary"><div><h3>{money(summary.paidRevenue ?? 0)}</h3><span className="positive">Paid</span><small>{period.toLowerCase()}</small></div><span className="chart-caption">Revenue · INR</span></div><div className="revenue-chart" aria-label="Revenue trend chart">{chartBars.map((height, i) => <div className="chart-column" key={i}><div className={i === new Date().getMonth() ? "highlight-bar" : ""} style={{ height: `${height}%` }} /><span>{monthNames[i]}</span></div>)}</div></article>
      <article className="manager-panel room-status-panel"><div className="manager-section-heading"><div><h2>Room status</h2><p>Across your properties</p></div><button className="text-button" onClick={() => navigate("Rooms")}>Details ↗</button></div><div className="occupancy-number"><strong>{occupancy}<span>%</span></strong><div><b>Occupancy rate</b><small>{summary.occupiedRooms ?? 0} occupied of {roomCount} rooms</small></div></div><div className="occupancy-track"><span style={{ width: `${occupancy}%` }} /></div><div className="room-status-list"><div><i className="available" /><span>Available</span><b>{availableRoomCount}</b></div><div><i className="occupied" /><span>Occupied</span><b>{summary.occupiedRooms ?? 0}</b></div><div><i className="maintenance" /><span>Maintenance</span><b>{summary.maintenanceRooms ?? 0}</b></div></div></article></section>
    <section className="manager-panel manager-bookings-panel"><div className="manager-section-heading"><div><h2>Recent bookings</h2><p>Keep an eye on your latest reservations</p></div><button className="text-button" onClick={() => navigate("Bookings")}>View all bookings →</button></div><BookingTable bookings={bookings} /></section>
    <section className="manager-bottom-grid">
      <article className="manager-panel">
        <div className="manager-section-heading">
          <div><h2>Recent activity</h2><p>Latest updates from your properties</p></div>
          <button className="more-button" onClick={() => navigate("Notifications")} aria-label="View all notifications">···</button>
        </div>
        <div className="manager-activity-list">
          {activities.map(([title, detail, time, key]) => (
            <div className="manager-activity" key={key}>
              <span className="activity-indicator" />
              <div><b>{title}</b><p>{detail}</p><small>{time}</small></div>
            </div>
          ))}
          {!activities.length && <p className="empty-bookings">No recent booking or payment activity.</p>}
        </div>
      </article>
      <article className="manager-panel">
        <div className="manager-section-heading">
          <div><h2>Today's operations</h2><p>Your team's daily snapshot</p></div>
          <span className="today-label">TODAY</span>
        </div>
        <div className="operations-list">
          {[
            ["Check-ins", operations.checkInsToday ?? 0],
            ["Check-outs", operations.checkOutsToday ?? 0],
            ["Pending confirmations", summary.pendingBookings ?? 0],
            ["Maintenance tasks", summary.maintenanceRooms ?? 0],
            ["Pending payments", money(summary.pendingPayments ?? 0)],
          ].map(([label, value]) => (
            <div key={label}><span>{label}</span><b>{value}</b></div>
          ))}
        </div>
      </article>
    </section>
  </>;
}

function BookingTable({ bookings }) {
  return <div className="manager-table-scroll"><table className="manager-bookings-table"><thead><tr><th>Booking ID</th><th>Guest</th><th>Hotel</th><th>Room</th><th>Check-in</th><th>Amount</th><th>Status</th></tr></thead><tbody>{bookings.map((b) => <tr key={b.id}><td className="booking-id">#{b.id}</td><td>{b.customer}</td><td>{b.hotel}</td><td>{b.room}</td><td>{b.date}</td><td>{money(b.amount)}</td><td><span className={`booking-badge ${b.status.toLowerCase()}`}>{b.status}</span></td></tr>)}{!bookings.length && <tr><td colSpan="7" className="empty-bookings">No matching bookings found.</td></tr>}</tbody></table></div>;
}

function SectionContent({ page, search, summary, activities, bookings, bookingsLoading, bookingsError, bookingPagination, bookingPage, setBookingPage, customers, customersLoading, customersError, customerPagination, customerPage, setCustomerPage, profile, profileError, profileLoading, profileSaving, onSaveProfile, onProfileChange, hotels, rooms, staff, staffLoading, staffError, staffSaving, onStaffStatusChange, onRemoveStaff, onEditStaff, onCreateBooking, savingRoomId, onRoomStatusChange, savingHotelId, onHotelStatusChange, onEditHotel, onRemoveHotel, onEditRoom, onRemoveRoom, savingBookingId, onBookingStatusChange, statusFilter, setStatusFilter, openModal, navigate }) {
  const isProfilePage = page === "Settings" || page === "Profile & Account";
  const descriptions = { Hotels: "Manage your properties and their details.", Rooms: "Review room inventory, availability and upkeep.", Bookings: "Search reservations and check their current status.", Payments: "Keep track of guest payments and outstanding balances.", Customers: "Guest directory and recent booking activity.", Staff: "Manage your hotel teams and roles.", Notifications: "Updates that need your attention.", Reports: "A snapshot of performance across your properties.", Settings: "Manage your account and dashboard preferences.", "Profile & Account": "View and update your manager account details." };
  const recordsLoading = page === "Customers" ? customersLoading : page === "Staff" ? staffLoading : bookingsLoading;
  const recordsError = page === "Customers" ? customersError : page === "Staff" ? staffError : bookingsError;
  const listPagination = page === "Customers" ? customerPagination : bookingPagination;
  const listPage = page === "Customers" ? customerPage : bookingPage;
  const setListPage = page === "Customers" ? setCustomerPage : setBookingPage;
  let rows = [];
  const visibleHotels = page === "Hotels" ? hotels.filter((hotel) => `${hotel.name} ${hotel.city} ${hotel.state} ${hotel.address}`.toLowerCase().includes(search.toLowerCase())) : [];
  if (page === "Hotels") rows = visibleHotels.map((hotel) => [hotel.image, hotel.name, `${hotel.address}, ${hotel.city}, ${hotel.state}`, `${hotel.roomCount} rooms`, hotel.status]);
  const visibleRooms = page === "Rooms" ? rooms.filter((room) => `${room.name} ${room.type} ${room.hotel} ${room.status}`.toLowerCase().includes(search.toLowerCase())) : [];
  if (page === "Rooms") rows = visibleRooms.map((room) => [room.image, `${room.type} · ${room.name}`, room.hotel, `${room.capacity} guests · ${room.beds}`, money(room.rate), room.status]);
  if (page === "Bookings") rows = bookings.map((b) => [`#${b.id} · ${b.customer}`, b.hotel, `${b.room} · ${b.date}`, b.status]);
  if (page === "Payments") rows = bookings.map((b) => [b.paymentId || `#${b.id}`, b.customer, b.date, money(b.amount), b.paymentMethod ? `${b.paymentStatus} · ${b.paymentMethod}` : b.paymentStatus]);
  if (page === "Customers") rows = customers.map((customer) => [customer.name, customer.email || "—", `${customer.bookingCount} stays`, customer.customerType]);
  const visibleStaff = page === "Staff" ? staff.filter((member) => `${member.name} ${member.email} ${member.role} ${member.hotel} ${member.status}`.toLowerCase().includes(search.toLowerCase())) : [];
  if (page === "Staff") rows = visibleStaff.map((member) => [member.name, `${member.role} · ${member.email}`, member.hotel, member.status]);
  if (page === "Notifications") rows = activities.filter(([title, detail, time]) => `${title} ${detail} ${time}`.toLowerCase().includes(search.toLowerCase())).map(([title, detail, time]) => [title, detail, time, "Recent"]);
  const headers = { Hotels: ["Image", "Property", "Address", "Rooms", "Status", "Actions"], Rooms: ["Image", "Room", "Property", "Capacity · beds", "Rate / night", "Status", "Actions"], Bookings: ["Booking & guest", "Property", "Room · check-in", "Status", "Actions"], Payments: ["Payment", "Guest", "Date", "Amount", "Status"], Customers: ["Guest", "Email", "Visits", "Type"], Staff: ["Team member", "Role", "Property", "Status", "Actions"], Notifications: ["Update", "Details", "Received", "Status"] };
  const actionLabel = { Hotels: "Add hotel", Rooms: "Add room", Bookings: "New booking", Staff: "Add team member" }[page];
  return <><div className="welcome-row section-welcome"><div><span className="eyebrow">PROPERTY MANAGEMENT</span><h2>{page}</h2><p>{descriptions[page]}</p></div>{actionLabel && <button className="button-primary" onClick={() => page === "Bookings" ? onCreateBooking() : openModal(actionLabel)}>＋ {actionLabel}</button>}</div>
    {page === "Reports" ? <div className="manager-stats-grid report-stats">{[["Paid revenue", money(summary.paidRevenue ?? 0), "Paid bookings only"], ["Occupancy rate", `${summary.occupancyRate ?? 0}%`, `${summary.occupiedRooms ?? 0} rooms occupied`], ["Total bookings", String(summary.totalBookings ?? 0), "This dashboard period"], ["Confirmed bookings", String(summary.confirmedBookings ?? 0), `${summary.pendingBookings ?? 0} pending`], ["Active hotels", String(summary.activeHotels ?? 0), `${summary.totalHotels ?? 0} total properties`], ["Available rooms", String(summary.availableRooms ?? 0), "Across your hotels"]].map(([label, value, detail]) => <article className="manager-stat-card" key={label}><div className="stat-card-top"><span>{label}</span><span className="stat-card-icon mint">↗</span></div><h3>{value}</h3><p>{detail}</p></article>)}</div> : null}
    {isProfilePage ? <section className="manager-panel settings-panel"><div className="manager-section-heading"><div><h2>Manager profile</h2><p>Update the name and contact number on your account.</p></div></div>{profileError && <p className="profile-form-error" role="alert">{profileError}</p>}<form className="settings-profile-form" onSubmit={onSaveProfile}><label>Full name<input name="name" required value={profile.name || ""} onChange={(event) => onProfileChange((current) => ({ ...current, name: event.target.value }))} disabled={profileLoading} /></label><label>Email address<input value={profile.email || ""} readOnly /></label><label>Contact number<input name="phone" value={profile.phone || ""} onChange={(event) => onProfileChange((current) => ({ ...current, phone: event.target.value }))} disabled={profileLoading} /></label><div className="modal-actions"><button className="button-primary" type="submit" disabled={profileLoading || profileSaving}>{profileLoading ? "Loading profile…" : profileSaving ? "Saving…" : "Save profile"}</button></div></form></section> : null}
    {page !== "Reports" && !isProfilePage && (
      <section className="manager-panel manager-bookings-panel section-table-panel">
        <div className="manager-section-heading">
          <div>
            <h2>{page === "Bookings" ? "All bookings" : page === "Hotels" ? "Your properties" : page === "Rooms" ? "Room inventory" : page === "Payments" ? "Recent payments" : page === "Customers" ? "Guest directory" : page === "Staff" ? "Your team" : "Recent updates"}</h2>
            <p>{page === "Bookings" ? `${bookingPagination.total || 0} bookings` : page === "Payments" ? `${bookingPagination.total || 0} payment records` : page === "Customers" ? `${customerPagination.total || 0} guests` : page === "Staff" ? `${staff.length} team members` : `${rows.length} records`}</p>
          </div>
          {page === "Bookings" && (
            <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by booking status">
              <option>All statuses</option>
              <option>Confirmed</option>
              <option>Pending</option>
              <option>Cancelled</option>
              <option>Completed</option>
            </select>
          )}
        </div>
        <div className="manager-table-scroll">
          <table className="manager-bookings-table">
            <thead>
              <tr>{(headers[page] || []).map((header) => <th key={header}>{header}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>
                      {((page === "Hotels" || page === "Rooms") && cellIndex === 0)
                        ? cell ? <img className="manager-record-image" src={cell} alt="" /> : <span className="manager-image-placeholder">No image</span>
                      : page === "Hotels" && cellIndex === 4
                        ? <select className="filter-select" value={cell} disabled={savingHotelId === visibleHotels[rowIndex]?.id} onChange={(event) => onHotelStatusChange(visibleHotels[rowIndex].id, event.target.value)} aria-label={`Update status for ${visibleHotels[rowIndex]?.name || "hotel"}`}>
                            <option>Active</option><option>Inactive</option>
                          </select>
                        : page === "Rooms" && cellIndex === 5
                        ? <select className="filter-select" value={cell} disabled={savingRoomId === visibleRooms[rowIndex]?.id} onChange={(event) => onRoomStatusChange(visibleRooms[rowIndex].id, event.target.value)} aria-label={`Update status for ${visibleRooms[rowIndex]?.name || "room"}`}>
                            <option>Available</option><option>Occupied</option><option>Maintenance</option><option>Out of service</option>
                          </select>
                        : page === "Staff" && cellIndex === 3
                          ? <select className="filter-select" value={cell} disabled={staffSaving} onChange={(event) => onStaffStatusChange(visibleStaff[rowIndex].id, event.target.value)} aria-label={`Update status for ${visibleStaff[rowIndex]?.name || "team member"}`}><option>Active</option><option>On leave</option><option>Inactive</option></select>
                        : cellIndex === row.length - 1 && ["Active", "Available", "Occupied", "Maintenance", "Confirmed", "Pending", "Cancelled", "Paid", "New"].includes(cell)
                          ? <span className={`booking-badge ${cell.toLowerCase().replace(" ", "-")}`}>{cell}</span>
                        : cell}
                    </td>
                  ))}
                  {page === "Bookings" && (
                    <td>
                      {bookings[rowIndex]?.digitalCheckIn?.submittedAt && <details className="stay-arrival-details">
                        <summary>Arrival details</summary>
                        <p>Expected: {bookings[rowIndex].digitalCheckIn.arrivalTime}</p>
                        {bookings[rowIndex].digitalCheckIn.requests && <p>{bookings[rowIndex].digitalCheckIn.requests}</p>}
                      </details>}
                      <select className="filter-select" defaultValue="" disabled={savingBookingId === bookings[rowIndex]?.id || ["Cancelled", "Completed"].includes(bookings[rowIndex]?.status)} aria-label={`Change status for booking ${bookings[rowIndex]?.id || ""}`} onChange={(event) => {
                        const nextStatus = event.target.value;
                        event.target.value = "";
                        if (nextStatus) onBookingStatusChange(bookings[rowIndex].id, nextStatus);
                      }}>
                        <option value="" disabled>Change status</option>
                        {bookings[rowIndex]?.status === "Pending" && ["Paid", "Demo payment successful"].includes(bookings[rowIndex]?.paymentStatus) && <option value="Confirmed">Confirm</option>}
                        {["Pending", "Confirmed"].includes(bookings[rowIndex]?.status) && <option value="Cancelled">Cancel</option>}
                        {bookings[rowIndex]?.status === "Confirmed" && <option value="Completed">Complete</option>}
                      </select>
                    </td>
                  )}
                  {page === "Staff" && <td><div className="staff-row-actions"><button type="button" className="button-quiet" disabled={staffSaving} onClick={() => onEditStaff(visibleStaff[rowIndex].id)}>Edit</button><button type="button" className="button-quiet staff-remove-button" disabled={staffSaving} onClick={() => onRemoveStaff(visibleStaff[rowIndex].id)}>Remove</button></div></td>}
                  {page === "Hotels" && <td><div className="staff-row-actions"><button type="button" className="button-quiet" onClick={() => onEditHotel(visibleHotels[rowIndex].id)}>Edit</button><button type="button" className="button-quiet staff-remove-button" onClick={() => onRemoveHotel(visibleHotels[rowIndex].id)}>Delete</button></div></td>}
                  {page === "Rooms" && <td><div className="staff-row-actions"><button type="button" className="button-quiet" onClick={() => onEditRoom(visibleRooms[rowIndex].id)}>Edit</button><button type="button" className="button-quiet staff-remove-button" onClick={() => onRemoveRoom(visibleRooms[rowIndex].id)}>Delete</button></div></td>}
                </tr>
              ))}
              {!recordsLoading && !recordsError && !rows.length && (
                <tr><td colSpan={(headers[page] || []).length} className="empty-bookings">No matching records found.</td></tr>
              )}
              {(page === "Bookings" || page === "Payments" || page === "Customers" || page === "Staff") && recordsLoading && <tr><td colSpan={(headers[page] || []).length} className="empty-bookings">Loading records…</td></tr>}
              {(page === "Bookings" || page === "Payments" || page === "Customers" || page === "Staff") && recordsError && <tr><td colSpan={(headers[page] || []).length} className="empty-bookings">{recordsError}</td></tr>}
            </tbody>
          </table>
        </div>
        {(page === "Bookings" || page === "Payments" || page === "Customers") && listPagination.totalPages > 1 && (
          <div className="booking-pagination" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 12, padding: "14px 0" }}>
            <button className="button-quiet" disabled={listPage <= 1 || recordsLoading} onClick={() => setListPage((page) => page - 1)}>Previous</button>
            <span>Page {listPage} of {listPagination.totalPages}</span>
            <button className="button-quiet" disabled={listPage >= listPagination.totalPages || recordsLoading} onClick={() => setListPage((page) => page + 1)}>Next</button>
          </div>
        )}
      </section>
    )}
    {page === "Staff" && !staffError && <div className="preview-note"><span>i</span><p>Team records are saved to your SmartStay account.</p></div>}
  </>;
}


export default MDashboard;
