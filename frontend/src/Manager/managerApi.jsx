
  const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

function getAuthToken() {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    localStorage.getItem("smartstayToken")
  );
}

export async function managerRequest(path, options = {}) {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

export const getManagerDashboard = (period = "month") =>
  managerRequest(`/api/manager/dashboard?period=${encodeURIComponent(period)}`);

export const getManagerBookings = ({ page = 1, limit = 20, status = "All statuses", search = "" } = {}) => {
  const params = new URLSearchParams({ page, limit });
  if (status && status !== "All statuses") {
    params.set("status", status === "Pending" ? "Pending Payment" : status);
  }
  if (search.trim()) params.set("search", search.trim());
  return managerRequest(`/api/manager/bookings?${params.toString()}`);
};

export const updateManagerBookingStatus = (bookingId, status) =>
  managerRequest(`/api/manager/bookings/${encodeURIComponent(bookingId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const createManagerBooking = (booking) =>
  managerRequest("/api/manager/bookings", {
    method: "POST",
    body: JSON.stringify(booking),
  });

export const getManagerCustomers = ({ page = 1, limit = 20, search = "" } = {}) => {
  const params = new URLSearchParams({ page, limit });
  if (search.trim()) params.set("search", search.trim());
  return managerRequest(`/api/manager/customers?${params.toString()}`);
};

export const getManagerHotels = () => managerRequest("/api/manager/hotels");

export const createManagerHotel = (hotel) =>
  managerRequest("/api/manager/hotels", {
    method: "POST",
    body: JSON.stringify(hotel),
  });

export const updateManagerHotel = (hotelId, updates) =>
  managerRequest(`/api/manager/hotels/${encodeURIComponent(hotelId)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });

export const deleteManagerHotel = (hotelId) =>
  managerRequest(`/api/manager/hotels/${encodeURIComponent(hotelId)}`, { method: "DELETE" });

export const updateManagerHotelStatus = (hotelId, status) =>
  managerRequest(`/api/manager/hotels/${encodeURIComponent(hotelId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const getManagerRooms = () => managerRequest("/api/manager/rooms");

export const createManagerRoom = (room) =>
  managerRequest("/api/manager/rooms", {
    method: "POST",
    body: JSON.stringify(room),
  });

export const updateManagerRoom = (roomId, updates) =>
  managerRequest(`/api/manager/rooms/${encodeURIComponent(roomId)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });

export const deleteManagerRoom = (roomId) =>
  managerRequest(`/api/manager/rooms/${encodeURIComponent(roomId)}`, { method: "DELETE" });

export const getManagerStaff = () => managerRequest("/api/manager/staff");

export const createManagerStaff = (member) =>
  managerRequest("/api/manager/staff", {
    method: "POST",
    body: JSON.stringify(member),
  });

export const updateManagerStaff = (staffId, updates) =>
  managerRequest(`/api/manager/staff/${encodeURIComponent(staffId)}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });

export const deleteManagerStaff = (staffId) =>
  managerRequest(`/api/manager/staff/${encodeURIComponent(staffId)}`, {
    method: "DELETE",
  });

export const getManagerSupportMessages = () => managerRequest("/api/manager/support-messages");

export const replyToCustomerSupportMessage = (customerId, text) =>
  managerRequest(`/api/manager/support-messages/${encodeURIComponent(customerId)}`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });

export const getManagerProfile = () => managerRequest("/api/auth/profile");

export const updateManagerProfile = (profile) =>
  managerRequest("/api/auth/profile", {
    method: "PATCH",
    body: JSON.stringify(profile),
  });
