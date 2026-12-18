import BulkAndTempoSections from "../components/site/BulkAndTempoSections";
import Footer from "../components/site/Footer";
import Header from "../components/site/Header";
import HeroAndRates from "../components/site/HeroAndRates";
import OrderSection from "../components/site/OrderSection";
import SiteModals from "../components/site/SiteModals";

export default function HomeExperience() {
  return (
    <div className="legacy-site">
      <Header />
      <main>
        <HeroAndRates />
        <OrderSection />
        <BulkAndTempoSections />
      </main>
      <Footer />
      <SiteModals />
    </div>
  );
}
