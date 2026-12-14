import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/public/HomePage';

// Route-level code splitting for public secondary pages and Admin bundle
const ProductsPage = lazy(() =>
  import('./pages/public/ProductsPage').then((m) => ({ default: m.ProductsPage }))
);
const CategoryPage = lazy(() =>
  import('./pages/public/CategoryPage').then((m) => ({ default: m.CategoryPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/public/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const AboutPage = lazy(() =>
  import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/public/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const AdminRoutes = lazy(() =>
  import('./AdminRoutes').then((m) => ({ default: m.AdminRoutes }))
);

function PublicRouteFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-64 animate-pulse rounded-[12px] border border-[#E2E8F0] bg-white" />
    </div>
  );
}

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/products"
            element={
              <Suspense fallback={<PublicRouteFallback />}>
                <ProductsPage />
              </Suspense>
            }
          />
          <Route
            path="/category/:slug"
            element={
              <Suspense fallback={<PublicRouteFallback />}>
                <CategoryPage />
              </Suspense>
            }
          />
          <Route
            path="/product/:slug"
            element={
              <Suspense fallback={<PublicRouteFallback />}>
                <ProductDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/about"
            element={
              <Suspense fallback={<PublicRouteFallback />}>
                <AboutPage />
              </Suspense>
            }
          />
          <Route
            path="/contact"
            element={
              <Suspense fallback={<PublicRouteFallback />}>
                <ContactPage />
              </Suspense>
            }
          />
          <Route
            path="*"
            element={
              <Suspense fallback={<PublicRouteFallback />}>
                <NotFoundPage />
              </Suspense>
            }
          />
        </Route>

        {/* Lazy-loaded Admin Panel */}
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<AdminFallback />}>
              <AdminRoutes />
            </Suspense>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
