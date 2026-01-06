import { Shield, Heart } from "lucide-react";
import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="bg-card border-t border-border py-12">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg gradient-hero">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-semibold text-foreground">SafeVoice</span>
          </div>

          <nav className="flex items-center gap-6">
            <Link to="/" className="text-sm text-muted-foreground hover:text-primary transition-colors">
              Home
            </Link>
            <Link to="/report" className="text-sm text-muted-foreground hover:text-primary transition-colors">
              Report
            </Link>
            <Link to="/track" className="text-sm text-muted-foreground hover:text-primary transition-colors">
              Track
            </Link>
          </nav>

          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <span>Made with</span>
            <Heart className="h-4 w-4 text-accent fill-accent" />
            <span>for student safety</span>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border text-center">
          <p className="text-xs text-muted-foreground">
            Your privacy matters. All reports are encrypted and your identity is protected.
          </p>
        </div>
      </div>
    </footer>
  );
}
