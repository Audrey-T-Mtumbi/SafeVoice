import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Lock, Send } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const reportSchema = z.object({
  incident_type: z.string().min(1, "Please select an incident type"),
  description: z.string().min(20, "Please provide at least 20 characters describing the incident").max(2000, "Description is too long"),
  location: z.string().max(200, "Location is too long").optional(),
  date_occurred: z.date().optional(),
});

type ReportFormData = z.infer<typeof reportSchema>;

const incidentTypes = [
  "Verbal Bullying",
  "Physical Bullying",
  "Cyberbullying",
  "Social/Relational Bullying",
  "Sexual Harassment",
  "Discrimination",
  "Threats/Intimidation",
  "Other",
];

export function ReportForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ReportFormData>({
    resolver: zodResolver(reportSchema),
  });

  const dateOccurred = watch("date_occurred");

  const onSubmit = async (data: ReportFormData) => {
    setIsSubmitting(true);
    try {
      const { data: report, error } = await supabase
        .from("reports")
        .insert({
          incident_type: data.incident_type,
          description: data.description.trim(),
          location: data.location?.trim() || null,
          date_occurred: data.date_occurred ? format(data.date_occurred, "yyyy-MM-dd") : null,
        })
        .select("anonymous_id")
        .single();

      if (error) throw error;

      toast({
        title: "Report Submitted Successfully",
        description: "Your report has been submitted anonymously.",
      });

      navigate(`/report/success?id=${report.anonymous_id}`);
    } catch (error) {
      console.error("Error submitting report:", error);
      toast({
        title: "Error",
        description: "Failed to submit report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-start gap-3">
        <Lock className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-sm font-medium text-foreground">Your identity is protected</p>
          <p className="text-xs text-muted-foreground mt-1">
            This report is completely anonymous. You'll receive a unique tracking ID to follow up.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="incident_type">Type of Incident *</Label>
        <Select onValueChange={(value) => setValue("incident_type", value)}>
          <SelectTrigger className="h-12">
            <SelectValue placeholder="Select incident type" />
          </SelectTrigger>
          <SelectContent>
            {incidentTypes.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.incident_type && (
          <p className="text-sm text-destructive">{errors.incident_type.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">What Happened? *</Label>
        <Textarea
          id="description"
          placeholder="Please describe the incident in detail. Include who was involved, what happened, and any witnesses if comfortable sharing..."
          className="min-h-[160px]"
          {...register("description")}
        />
        {errors.description && (
          <p className="text-sm text-destructive">{errors.description.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="location">Location (Optional)</Label>
          <Input
            id="location"
            placeholder="e.g., School cafeteria, Bus stop"
            {...register("location")}
          />
        </div>

        <div className="space-y-2">
          <Label>Date of Incident (Optional)</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full h-12 justify-start text-left font-normal",
                  !dateOccurred && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateOccurred ? format(dateOccurred, "PPP") : "Select date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateOccurred}
                onSelect={(date) => setValue("date_occurred", date)}
                disabled={(date) => date > new Date()}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <Button
        type="submit"
        variant="hero"
        size="xl"
        className="w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          "Submitting..."
        ) : (
          <>
            <Send className="h-5 w-5" />
            Submit Anonymous Report
          </>
        )}
      </Button>
    </form>
  );
}
