import AdminHotelReview from "pages/AdminHotelReview";
import HotelInventory from "pages/HotelInventory";
import Favorites from "pages/Favorites";
import Account from "pages/Account";
import PasswordRecovery from "pages/PasswordRecovery";
import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import Layout from "layouts/Layout";
import AdminGuard from "components/AdminGuard";
import RequireSession from "components/RequireSession";
import Admin from "pages/Admin";
import EditHotel from "pages/EditHotel";
import HostBookings from "pages/HostBookings";
import Home from "pages/Home";
import HotelBooking from "pages/HotelBooking";
import HotelDetails from "pages/HotelDetails";
import BookingDetails from "pages/BookingDetails";
import MyBookings from "pages/MyBookings";
import MyHotels from "pages/MyHotels";
import Register from "pages/Register";
import Search from "pages/Search";
import SignIn from "pages/SignIn";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout home><Home /></Layout>} />
        <Route path="/search" element={<Layout><Search /></Layout>} />
        <Route path="/details/:hotelId" element={<Layout><HotelDetails /></Layout>} />
        <Route path="/details/:hotelId/booking" element={<Layout><RequireSession><HotelBooking /></RequireSession></Layout>} />
        <Route path="/my-bookings/:hotelId/:bookingId" element={<Layout><RequireSession><BookingDetails /></RequireSession></Layout>} />
        <Route path="/my-bookings" element={<Layout><RequireSession><MyBookings /></RequireSession></Layout>} />
        <Route path="/host-bookings" element={<Layout><RequireSession><HostBookings /></RequireSession></Layout>} />
        <Route path="/my-hotels" element={<Layout><RequireSession><MyHotels /></RequireSession></Layout>} />
        <Route path="/my-hotels/:hotelId/inventory" element={<Layout><RequireSession><HotelInventory /></RequireSession></Layout>} />
        <Route path="/my-hotels/new" element={<Layout><RequireSession><EditHotel /></RequireSession></Layout>} />
        <Route path="/my-hotels/:hotelId/edit" element={<Layout><RequireSession><EditHotel /></RequireSession></Layout>} />
        <Route path="/favorites" element={<Layout><RequireSession><Favorites /></RequireSession></Layout>} />
        <Route path="/account" element={<Layout><RequireSession><Account /></RequireSession></Layout>} />
        <Route path="/forgot-password" element={<PasswordRecovery key="forgot" mode="forgot" />} />
        <Route path="/reset-password" element={<PasswordRecovery key="reset" mode="reset" />} />
        <Route path="/register" element={<Register />} />
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/admin" element={<Layout><AdminGuard><Admin /></AdminGuard></Layout>} />
        <Route path="/admin/hotels/:hotelId" element={<Layout><AdminGuard><AdminHotelReview /></AdminGuard></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
