import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ReportForm } from "@/components/report/ReportForm";

const Report = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pt-24 pb-12 gradient-surface">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="text-center mb-8 animate-fade-in">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-3">
              Report an Incident
            </h1>
            <p className="text-muted-foreground">
              Your report is completely anonymous. Take your time to provide details.
            </p>
          </div>
          <div className="bg-card rounded-2xl shadow-card p-6 md:p-8 animate-slide-up">
            <ReportForm />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Report;
