import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { TrackReport } from "@/components/track/TrackReport";

const Track = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <TrackReport />
      </main>
      <Footer />
    </div>
  );
};

export default Track;
