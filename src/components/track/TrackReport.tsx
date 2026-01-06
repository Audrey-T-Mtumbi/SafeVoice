import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, MessageCircle, Send, Clock, User, Shield } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type Report = {
  id: string;
  anonymous_id: string;
  incident_type: string;
  description: string;
  location: string | null;
  date_occurred: string | null;
  status: string;
  created_at: string;
};

type Message = {
  id: string;
  content: string;
  is_admin: boolean;
  created_at: string;
};

const getStatusVariant = (status: string) => {
  switch (status) {
    case "pending":
      return "pending";
    case "in_review":
      return "inReview";
    case "resolved":
      return "success";
    case "dismissed":
      return "destructive";
    default:
      return "secondary";
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case "pending":
      return "Pending Review";
    case "in_review":
      return "Under Investigation";
    case "resolved":
      return "Resolved";
    case "dismissed":
      return "Dismissed";
    default:
      return status;
  }
};

export function TrackReport() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get("id") || "";
  
  const [trackingId, setTrackingId] = useState(initialId);
  const [report, setReport] = useState<Report | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (initialId) {
      handleSearch();
    }
  }, []);

  const handleSearch = async () => {
    if (!trackingId.trim()) {
      toast({
        title: "Error",
        description: "Please enter your tracking ID",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data: reportData, error: reportError } = await supabase
        .from("reports")
        .select("*")
        .eq("anonymous_id", trackingId.trim())
        .maybeSingle();

      if (reportError) throw reportError;

      if (!reportData) {
        toast({
          title: "Not Found",
          description: "No report found with this tracking ID",
          variant: "destructive",
        });
        setReport(null);
        return;
      }

      setReport(reportData as Report);

      const { data: messagesData, error: messagesError } = await supabase
        .from("messages")
        .select("*")
        .eq("report_id", reportData.id)
        .order("created_at", { ascending: true });

      if (messagesError) throw messagesError;
      setMessages(messagesData as Message[]);
    } catch (error) {
      console.error("Error fetching report:", error);
      toast({
        title: "Error",
        description: "Failed to fetch report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !report) return;

    setIsSending(true);
    try {
      const { error } = await supabase.from("messages").insert({
        report_id: report.id,
        content: newMessage.trim(),
        is_admin: false,
      });

      if (error) throw error;

      setNewMessage("");
      
      // Refresh messages
      const { data: messagesData } = await supabase
        .from("messages")
        .select("*")
        .eq("report_id", report.id)
        .order("created_at", { ascending: true });

      if (messagesData) {
        setMessages(messagesData as Message[]);
      }

      toast({
        title: "Message Sent",
        description: "Your message has been sent anonymously.",
      });
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  // Subscribe to realtime messages
  useEffect(() => {
    if (!report) return;

    const channel = supabase
      .channel("messages-channel")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `report_id=eq.${report.id}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [report]);

  return (
    <div className="min-h-screen pt-24 pb-12 gradient-surface">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="text-center mb-8 animate-fade-in">
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-3">
            Track Your Report
          </h1>
          <p className="text-muted-foreground">
            Enter your anonymous tracking ID to check status and communicate securely
          </p>
        </div>

        <div className="bg-card rounded-2xl shadow-card p-6 mb-6 animate-slide-up">
          <div className="flex gap-3">
            <Input
              placeholder="Enter your tracking ID..."
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="flex-1"
            />
            <Button onClick={handleSearch} disabled={isLoading} variant="hero">
              <Search className="h-4 w-4" />
              {isLoading ? "Searching..." : "Search"}
            </Button>
          </div>
        </div>

        {report && (
          <div className="space-y-6 animate-slide-up animation-delay-100">
            <div className="bg-card rounded-2xl shadow-card p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground">
                    {report.incident_type}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Reported on {format(new Date(report.created_at), "PPP")}
                  </p>
                </div>
                <Badge variant={getStatusVariant(report.status)}>
                  {getStatusLabel(report.status)}
                </Badge>
              </div>

              <div className="bg-secondary/50 rounded-xl p-4 mb-4">
                <p className="text-sm text-foreground">{report.description}</p>
              </div>

              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                {report.location && (
                  <span>📍 {report.location}</span>
                )}
                {report.date_occurred && (
                  <span>📅 {format(new Date(report.date_occurred), "PPP")}</span>
                )}
              </div>
            </div>

            <div className="bg-card rounded-2xl shadow-card overflow-hidden">
              <div className="p-4 border-b border-border flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Anonymous Communication</h3>
              </div>

              <div className="h-80 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.is_admin ? "justify-start" : "justify-end"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                          message.is_admin
                            ? "bg-secondary text-secondary-foreground"
                            : "gradient-hero text-primary-foreground"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          {message.is_admin ? (
                            <Shield className="h-3 w-3" />
                          ) : (
                            <User className="h-3 w-3" />
                          )}
                          <span className="text-xs opacity-80">
                            {message.is_admin ? "Administrator" : "You"}
                          </span>
                        </div>
                        <p className="text-sm">{message.content}</p>
                        <div className="flex items-center gap-1 mt-2 opacity-60">
                          <Clock className="h-3 w-3" />
                          <span className="text-xs">
                            {format(new Date(message.created_at), "p")}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 border-t border-border bg-secondary/30">
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Type your message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="min-h-[60px] resize-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={isSending || !newMessage.trim()}
                    variant="hero"
                    className="self-end"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
