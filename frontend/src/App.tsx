import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import HomePage from "./pages/HomePage";
import PropertyPage from "./pages/PropertyPage";
import AccountPage from "./pages/AccountPage";
import NotFoundPage from "./pages/NotFoundPage";
import { SectionLandingPage, SearchResultsPage } from "./pages/CatalogPages";
import AdminShell from "./admin/AdminShell";
import Dashboard from "./admin/pages/Dashboard";
import Properties from "./admin/pages/Properties";
import PropertyEdit from "./admin/pages/PropertyEdit";
import Locations from "./admin/pages/Locations";
import Catalog from "./admin/pages/Catalog";
import HomeContent from "./admin/pages/HomeContent";
import { AuditLog, Bookings, ViewingRequests } from "./admin/pages/Requests";

export default function App() {
  // The router keeps the scroll position between pages; start every new page at the top.
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/property/:slug" element={<PropertyPage />} />
    <Route path="/account" element={<AccountPage />} />
    <Route path="/short-stay/" element={<SectionLandingPage section="short_stay" />} />
    <Route path="/rent/" element={<SectionLandingPage section="rent" />} />
    <Route path="/buy/" element={<SectionLandingPage section="sale" />} />
    <Route path="/short-stay/search/" element={<SearchResultsPage section="short_stay" />} />
    <Route path="/rent/search/" element={<SearchResultsPage section="rent" />} />
    <Route path="/buy/search/" element={<SearchResultsPage section="sale" />} />
    <Route path="/admin" element={<AdminShell />}>
      <Route index element={<Dashboard />} />
      <Route path="properties" element={<Properties />} />
      <Route path="properties/:id" element={<PropertyEdit />} />
      <Route path="viewing-requests" element={<ViewingRequests />} />
      <Route path="bookings" element={<Bookings />} />
      <Route path="locations" element={<Locations />} />
      <Route path="catalog" element={<Catalog />} />
      <Route path="home" element={<HomeContent />} />
      <Route path="audit" element={<AuditLog />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Routes>;
}
