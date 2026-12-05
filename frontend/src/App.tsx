import { Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage";
import AccountPage from "./pages/AccountPage";
import NotFoundPage from "./pages/NotFoundPage";
import { SectionLandingPage, SearchResultsPage } from "./pages/CatalogPages";

export default function App() {
  return <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/account" element={<AccountPage />} />
    <Route path="/short-stay/" element={<SectionLandingPage section="short_stay" />} />
    <Route path="/rent/" element={<SectionLandingPage section="rent" />} />
    <Route path="/buy/" element={<SectionLandingPage section="sale" />} />
    <Route path="/short-stay/search/" element={<SearchResultsPage section="short_stay" />} />
    <Route path="/rent/search/" element={<SearchResultsPage section="rent" />} />
    <Route path="/buy/search/" element={<SearchResultsPage section="sale" />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>;
}
