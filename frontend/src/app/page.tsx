import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import TradeMarquee from "@/components/TradeMarquee";
import CapabilitiesBento from "@/components/CapabilitiesBento";
import CategoryShowcase from "@/components/CategoryShowcase";
import Footer from "@/components/Footer";

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-obsidian">
      <Navbar />
      <main className="flex-1 w-full">
        <HeroSection />
        <TradeMarquee />
        <CapabilitiesBento />
        <CategoryShowcase />
      </main>
      <Footer />
    </div>
  );
}
