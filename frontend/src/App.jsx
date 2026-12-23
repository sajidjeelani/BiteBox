import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { useLocation } from './hooks/useLocation';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import HomePage from './pages/HomePage';
import RestaurantPage from './pages/RestaurantPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';

function AppShell() {
  const location = useLocation();
  const [globalSearch, setGlobalSearch] = useState('');

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar
        location={location}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
      />
      <CartDrawer />
      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                location={location}
                globalSearch={globalSearch}
                onGlobalSearchChange={setGlobalSearch}
              />
            }
          />
          <Route path="/restaurants/:slug" element={<RestaurantPage />} />
          <Route path="/checkout" element={<CheckoutPage location={location} />} />
          <Route path="/login" element={<LoginPage location={location} />} />
          <Route path="/profile" element={<ProfilePage location={location} />} />
        </Routes>
      </main>
      <Footer location={location} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
