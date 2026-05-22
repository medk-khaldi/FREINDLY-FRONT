import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import CartDrawer from "./components/CartDrawer";
import CartNotification from "./components/CartNotification";
import SupportChatWidget from "./components/SupportChatWidget";
import ScrollToTop from "./components/ScrollToTop";


// Pages
import HomePage from "./pages/HomePage";
import CategoryPage from "./pages/CategoryPage";
import CheckoutPage from "./pages/CheckoutPage";
import FavoritesPage from "./pages/FavoritesPage";
import MarketplaceAuth from "./pages/MarketplaceAuth";
import ClientProfilePage from "./pages/ClientProfilePage";
import ProductDetailPage from "./pages/ProductDetailPage";
import OrderSuccessPage from "./pages/OrderSuccessPage";
import StockSuggestionModal from "./components/StockSuggestionModal";

import { LoadingProvider } from "./contexts/LoadingContext";
import GlobalLoadingOverlay from "./components/GlobalLoadingOverlay";
import { ToastProvider } from "./contexts/ToastContext";
import ToastContainer from "./components/ToastContainer";
import { ChatProvider } from "./contexts/ChatContext";

function App() {
  return (
    <LoadingProvider>
      <AuthProvider>
        <CartProvider>
          <ChatProvider>
            <ToastProvider>
              <Router>
                <ScrollToTop />
                <GlobalLoadingOverlay />

                <CartDrawer />
                <StockSuggestionModal />
                <CartNotification />
                <SupportChatWidget />
                <ToastContainer />
                <Routes>
                  {/* Routes Marketplace */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/search" element={<CategoryPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/favorites" element={<FavoritesPage />} />
                  <Route path="/login" element={<MarketplaceAuth />} />
                  <Route path="/profile" element={<ClientProfilePage />} />
                  <Route path="/product/:id" element={<ProductDetailPage />} />
                  <Route path="/order-success/:id" element={<OrderSuccessPage />} />
                </Routes>
              </Router>
            </ToastProvider>
          </ChatProvider>
        </CartProvider>
      </AuthProvider>
    </LoadingProvider>
  );
}


export default App;
