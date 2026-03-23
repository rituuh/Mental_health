import { Routes, Route } from "react-router-dom";  // Remove BrowserRouter from here

import Home from "./Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import LoginUser from "./pages/LoginUser";
import UserDashboard from "./pages/UserDashboard";
import Chat from "./pages/Chat";
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';

function App() {
  return (
    // Remove <BrowserRouter> wrapper - it's already in index.js
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login-user" element={<LoginUser />} />
      <Route path="/user-dashboard" element={<UserDashboard />} />
      <Route path="/chat" element={<Chat />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
    </Routes>
    // Remove </BrowserRouter>
  );
}

export default App;