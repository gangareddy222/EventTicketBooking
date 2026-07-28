import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import ProtectedRoute from './Components/ProtectedRoute';
import SeatMap from './pages/SeatMap';
import Bookings from './pages/Bookings';
import Checkout from './pages/Checkout';
import Admin from './pages/Admin';
import AdminRoute from './Components/AdminRoute';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/events"
          element={
            <ProtectedRoute>
              <Events />
            </ProtectedRoute>
          }
        />
        <Route
        path="/showtimes/:showtimeId/seats"
        element={
        <ProtectedRoute>
          <SeatMap />
        </ProtectedRoute>
        }
        />
        <Route
          path="/events/:id"
          element={
            <ProtectedRoute>
              <EventDetail />
            </ProtectedRoute>
          }
        />
         <Route
         path="/bookings"
         element={
         <ProtectedRoute>
          <Bookings />
          </ProtectedRoute>
  }
/>
     <Route
  path="/checkout/:bookingId"
  element={
    <ProtectedRoute>
      <Checkout />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin"
  element={
    <AdminRoute>
      <Admin />
    </AdminRoute>
  }
/>

        
        <Route path="/" element={<Navigate to="/events" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;