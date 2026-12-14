import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

export function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>Page Not Found | ShyamalSign</title>
        <meta property="og:image" content="/brand/logo.png" />
      </Helmet>

      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-[#EA580C]">404</p>
        <h1 className="mt-2 font-['Poppins'] text-3xl font-bold text-[#0F172A]">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/"
            className="inline-flex h-10 items-center rounded-[8px] bg-[#EA580C] px-5 text-sm font-semibold text-white hover:bg-[#C2410C]"
          >
            Back to Home
          </Link>
          <Link
            to="/products"
            className="inline-flex h-10 items-center rounded-[8px] border border-slate-300 bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Browse Products
          </Link>
        </div>
      </div>
    </>
  );
}
