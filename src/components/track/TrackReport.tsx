import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, MessageCircle, Send, Clock, User, Shield, Paperclip, Loader2, X } from "lucide-react";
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
  image_url?: string;
};

const getStatusVariant = (status: string) => {
  switch (status) {
    case "pending": return "pending";
    case "in_review": return "inReview";
    case "resolved": return "success";
    case "dismissed": return "destructive";
    default: return "secondary";
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case "pending": return "Pending Review";
    case "in_review": return "Under Investigation";
    case "resolved": return "Resolved";
    case "dismissed": return "Dismissed";
    default: return status;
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
  
  // States for Preview Logic
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = async () => {
    if (!trackingId.trim()) {
      toast({ title: "Error", description: "Please enter your tracking ID", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      // Lookup now goes through get_report_by_tracking_id() rather than a
      // direct table query — the reports table itself is no longer openly
      // readable, so anonymous tracking relies on this narrow RPC instead.
      const { data: reportRows, error: reportError } = await supabase.rpc(
        "get_report_by_tracking_id",
        { p_anonymous_id: trackingId.trim() }
      );

      if (reportError) throw reportError;

      const reportData = reportRows && reportRows.length > 0 ? reportRows[0] : null;

      if (!reportData) {
        setReport(null);
        setMessages([]);
        toast({ title: "Not Found", description: "No report found", variant: "destructive" });
        return;
      }

      setReport(reportData as Report);

      const { data: messagesData, error: messagesError } = await supabase.rpc(
        "get_messages_by_tracking_id",
        { p_anonymous_id: trackingId.trim() }
      );

      if (messagesError) throw messagesError;
      setMessages((messagesData || []) as Message[]);
    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "Something went wrong looking up that report.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  // 🟢 Preview Handler
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // 🟢 Combined Send Function (Text + Image)
  const handleSendMessage = async () => {
    if ((!newMessage.trim() && !selectedFile) || !report) return;

    setIsSending(true);
    try {
      let uploadedUrl = null;

      // 1. If there's a file, upload it first (storage policy is unchanged
      //    for uploads — still open, scoped by file type)
      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('message-attachments')
          .upload(fileName, selectedFile);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from('message-attachments').getPublicUrl(fileName);
        uploadedUrl = urlData.publicUrl;
      }

      // 2. Send the message via add_reporter_message() rather than a direct
      //    insert — anonymous reporters no longer have direct INSERT access
      //    to the messages table, only through this narrow RPC.
      const { error: rpcError } = await supabase.rpc("add_reporter_message", {
        p_anonymous_id: report.anonymous_id,
        p_content: newMessage.trim() || null,
        p_image_url: uploadedUrl,
      });

      if (rpcError) throw rpcError;

      // 3. Reset UI and refresh the thread
      setNewMessage("");
      clearSelection();

      const { data: messagesData } = await supabase.rpc(
        "get_messages_by_tracking_id",
        { p_anonymous_id: report.anonymous_id }
      );

      if (messagesData) setMessages(messagesData as Message[]);

    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsSending(false);
    }
  };

  // Realtime updates still work for the ADMIN side (their SELECT policy
  // covers them), but anonymous reporters' own view refreshes via the
  // explicit re-fetch above after sending. This subscription is kept for
  // admin-sent replies arriving while the reporter has the page open; if a
  // reporter you're testing doesn't see a message appear live, refreshing
  // (re-running handleSearch) always picks it up as a fallback.
  useEffect(() => {
    if (!report) return;
    const channel = supabase.channel("messages-channel")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `report_id=eq.${report.id}` }, 
      (payload) => {
        setMessages((prev) => [...prev, payload.new as Message]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [report]);

  return (
    <div className="min-h-screen pt-24 pb-12 gradient-surface">
      <div className="container mx-auto px-4 max-w-3xl">
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-3">Track Your Report</h1>
          <p className="text-muted-foreground">Communicate securely with administrators</p>
        </div>

        {/* Search Bar */}
        <div className="bg-card rounded-2xl shadow-card p-6 mb-6">
          <div className="flex gap-3">
            <Input
              placeholder="Enter tracking ID..."
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              className="flex-1"
            />
            <Button onClick={handleSearch} disabled={isLoading} variant="hero">
              <Search className="h-4 w-4" />
              {isLoading ? "Searching..." : "Search"}
            </Button>
          </div>
        </div>

        {report && (
          <div className="space-y-6">
            {/* Report Details Card */}
            <div className="bg-card rounded-2xl shadow-card p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-semibold">{report.incident_type}</h2>
                <Badge variant={getStatusVariant(report.status)}>{getStatusLabel(report.status)}</Badge>
              </div>
              <div className="bg-secondary/50 rounded-xl p-4">
                <p className="text-sm whitespace-pre-wrap break-words">{report.description}</p>
              </div>
            </div>

            {/* Chat Box Section */}
            <div className="bg-card rounded-2xl shadow-card overflow-hidden flex flex-col border border-border">
              <div className="p-4 border-b bg-muted/30 flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Anonymous Communication</h3>
              </div>

              {/* Messages Area */}
              <div className="h-96 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                {messages.map((message) => (
                  <div key={message.id} className={`flex ${message.is_admin ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                      message.is_admin ? "bg-white border" : "bg-teal-600 text-white"
                    }`}>
                      <div className="flex items-center gap-2 mb-1 opacity-70">
                        {message.is_admin ? <Shield className="h-3 w-3" /> : <User className="h-3 w-3" />}
                        <span className="text-[10px] uppercase font-bold tracking-wider">
                          {message.is_admin ? "Admin" : "You"}
                        </span>
                      </div>
                      
                      {message.image_url && (
                        <a href={message.image_url} target="_blank" rel="noreferrer">
                           <img src={message.image_url} alt="Attachment" className="rounded-lg mb-2 max-h-60 w-auto cursor-zoom-in border border-black/10" />
                        </a>
                      )}
                      
                      <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                      <span className="text-[9px] mt-1 block opacity-50">{format(new Date(message.created_at), "p")}</span>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area with WhatsApp-style Preview */}
              <div className="p-4 border-t bg-white">
                
                {/* 🟢 IMAGE PREVIEW BOX */}
                {previewUrl && (
                  <div className="relative inline-block mb-4 animate-in fade-in slide-in-from-bottom-2">
                    <img src={previewUrl} alt="Preview" className="h-24 w-24 object-cover rounded-xl border-2 border-teal-500 shadow-lg" />
                    <button 
                      onClick={clearSelection}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors shadow-md"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
                  
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    className={`rounded-full ${previewUrl ? 'text-teal-600' : 'text-slate-400'}`}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Paperclip className="h-5 w-5" />
                  </Button>

                  <Textarea
                    placeholder="Type your message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="min-h-[50px] max-h-32 resize-none bg-slate-50 border-none focus-visible:ring-1 focus-visible:ring-teal-500"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                  />

                  <Button
                    onClick={handleSendMessage}
                    disabled={isSending || (!newMessage.trim() && !selectedFile)}
                    className="rounded-xl bg-teal-600 hover:bg-teal-700 h-12 w-12 shrink-0"
                  >
                    {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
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