import { Link, useLocation } from "react-router-dom";
import { Shield, Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="p-2 rounded-lg gradient-hero shadow-soft group-hover:shadow-glow transition-all duration-300">
              <Shield className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-semibold text-foreground">SafeVoice</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            <Link 
              to="/" 
              className={`text-sm font-medium transition-colors hover:text-primary ${isActive('/') ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Home
            </Link>
            <Link 
              to="/report" 
              className={`text-sm font-medium transition-colors hover:text-primary ${isActive('/report') ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Report
            </Link>
            <Link 
              to="/track" 
              className={`text-sm font-medium transition-colors hover:text-primary ${isActive('/track') ? 'text-primary' : 'text-muted-foreground'}`}
            >
              Track Report
            </Link>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/login">Admin</Link>
            </Button>
          </nav>

          {/* Mobile Menu Button */}
          <button 
            className="md:hidden p-2" 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <nav className="md:hidden py-4 border-t border-border animate-slide-up">
            <div className="flex flex-col gap-3">
              <Link 
                to="/" 
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isActive('/') ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary'}`}
                onClick={() => setIsMenuOpen(false)}
              >
                Home
              </Link>
              <Link 
                to="/report" 
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isActive('/report') ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary'}`}
                onClick={() => setIsMenuOpen(false)}
              >
                Report
              </Link>
              <Link 
                to="/track" 
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isActive('/track') ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary'}`}
                onClick={() => setIsMenuOpen(false)}
              >
                Track Report
              </Link>
              <Link 
                to="/admin/login" 
                className="px-4 py-2 rounded-lg text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Admin Login
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
