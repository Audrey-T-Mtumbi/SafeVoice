import { useSearchParams, Link } from "react-router-dom";
import { CheckCircle, Copy, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export function ReportSuccess() {
  const [searchParams] = useSearchParams();
  const anonymousId = searchParams.get("id");
  const { toast } = useToast();

  const copyToClipboard = () => {
    if (anonymousId) {
      navigator.clipboard.writeText(anonymousId);
      toast({
        title: "Copied!",
        description: "Your tracking ID has been copied to clipboard.",
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 gradient-surface">
      <div className="max-w-md w-full animate-scale-in">
        <div className="bg-card rounded-2xl shadow-elevated p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-8 w-8 text-success" />
          </div>

          <h1 className="font-display text-2xl font-bold text-foreground mb-2">
            Report Submitted
          </h1>
          <p className="text-muted-foreground mb-6">
            Thank you for speaking up. Your report has been received and will be reviewed by our team.
          </p>

          <div className="bg-secondary rounded-xl p-4 mb-6">
            <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">
              Your Anonymous Tracking ID
            </p>
            <div className="flex items-center justify-center gap-2">
              <code className="font-mono text-lg font-bold text-foreground">
                {anonymousId}
              </code>
              <button
                onClick={copyToClipboard}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
                aria-label="Copy tracking ID"
              >
                <Copy className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>
          </div>

          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-left mb-6">
            <p className="text-sm text-foreground font-medium mb-2">Important:</p>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Save this ID to track your report's status</li>
              <li>• Use this ID to communicate anonymously with administrators</li>
              <li>• Your identity remains completely protected</li>
            </ul>
          </div>

          <div className="flex flex-col gap-3">
            <Button asChild variant="hero">
              <Link to={`/track?id=${anonymousId}`}>
                Track Your Report
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link to="/">Return Home</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
