import { Link } from "react-router-dom";
import { Shield, Heart, MessageCircle, Lock, ArrowRight, Users, Eye, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 overflow-hidden">
        <div className="absolute inset-0 gradient-surface" />
        <div className="absolute top-20 right-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-10 left-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-float animation-delay-300" />
        
        <div className="container mx-auto relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-6 animate-fade-in">
              <Lock className="h-4 w-4" />
              100% Anonymous & Secure
            </div>
            
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6 animate-slide-up">
              Your Voice Matters.{" "}
              <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                Speak Up Safely.
              </span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto animate-slide-up animation-delay-100">
              Report bullying incidents anonymously and confidentially. We're here to help create a safer environment for everyone.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up animation-delay-200">
              <Button asChild variant="hero" size="xl">
                <Link to="/report">
                  Report an Incident
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="xl">
                <Link to="/track">
                  Track Your Report
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-card">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              How It Works
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Our system is designed with your safety and privacy as the top priority
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="bg-background rounded-2xl p-8 shadow-card hover:shadow-elevated transition-all duration-300 group">
              <div className="w-14 h-14 rounded-xl gradient-hero flex items-center justify-center mb-6 group-hover:shadow-glow transition-all duration-300">
                <MessageCircle className="h-7 w-7 text-primary-foreground" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground mb-3">
                Submit Report
              </h3>
              <p className="text-muted-foreground">
                Describe the incident in detail. No personal information required - your identity stays protected.
              </p>
            </div>

            <div className="bg-background rounded-2xl p-8 shadow-card hover:shadow-elevated transition-all duration-300 group">
              <div className="w-14 h-14 rounded-xl gradient-accent flex items-center justify-center mb-6 transition-all duration-300">
                <Eye className="h-7 w-7 text-accent-foreground" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground mb-3">
                Track Progress
              </h3>
              <p className="text-muted-foreground">
                Receive a unique tracking ID to monitor your report's status and get updates from administrators.
              </p>
            </div>

            <div className="bg-background rounded-2xl p-8 shadow-card hover:shadow-elevated transition-all duration-300 group">
              <div className="w-14 h-14 rounded-xl bg-success flex items-center justify-center mb-6 transition-all duration-300">
                <CheckCircle className="h-7 w-7 text-success-foreground" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground mb-3">
                Get Resolution
              </h3>
              <p className="text-muted-foreground">
                Our team investigates and takes action. Communicate anonymously throughout the process.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="max-w-4xl mx-auto bg-card rounded-3xl shadow-elevated overflow-hidden">
            <div className="grid md:grid-cols-2">
              <div className="p-10 md:p-12 flex flex-col justify-center">
                <h2 className="font-display text-3xl font-bold text-foreground mb-4">
                  Your Safety is Our Priority
                </h2>
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center mt-0.5 flex-shrink-0">
                      <Shield className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">End-to-End Encryption</p>
                      <p className="text-sm text-muted-foreground">All reports and messages are encrypted</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center mt-0.5 flex-shrink-0">
                      <Lock className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Anonymous Identity</p>
                      <p className="text-sm text-muted-foreground">We use hashed identifiers - no names, no traces</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center mt-0.5 flex-shrink-0">
                      <Users className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Trained Staff</p>
                      <p className="text-sm text-muted-foreground">Reports are handled by trained professionals</p>
                    </div>
                  </li>
                </ul>
              </div>
              <div className="gradient-hero p-10 md:p-12 flex flex-col justify-center items-center text-center">
                <Heart className="h-16 w-16 text-primary-foreground/80 mb-4" />
                <p className="text-xl font-display font-semibold text-primary-foreground mb-2">
                  You're Not Alone
                </p>
                <p className="text-primary-foreground/80 text-sm max-w-xs">
                  Every report helps create a safer community. Your courage makes a difference.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
