import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Send, MapPin } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { 
  Select, 
  SelectContent, 
  SelectGroup, 
  SelectItem, 
  SelectLabel, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const reportSchema = z.object({
  incident_type: z.string().min(1, "Please select an incident type"),
  description: z.string().min(20, "At least 20 characters required").max(2000),
  date_occurred: z.date().optional(),
});

type ReportFormData = z.infer<typeof reportSchema>;

// Incident types considered urgent — kept in sync with the Edge Function's
// SERIOUS_TYPES list (supabase/functions/send-greenapi-alert/index.ts)
const URGENT_TYPES = [
  "Physical Bullying",
  "Threats/Intimidation",
  "Sexual Harassment",
  "Weapon Threats",
];

export function ReportForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lon: number; accuracy: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<ReportFormData>({
    resolver: zodResolver(reportSchema),
  });

  const selectedType = watch("incident_type");
  const dateOccurred = watch("date_occurred");

  // Capture location ONLY for Safety & Physical incident types (the
  // URGENT_TYPES list) — these are the severe cases where a precise
  // location matters for admin/police response. Other categories don't
  // prompt for or attach GPS data at all.
  useEffect(() => {
    if (selectedType && URGENT_TYPES.includes(selectedType) && !coords && !isLocating) {
      requestLocation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedType]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location Unavailable",
        description: "Your browser doesn't support GPS location.",
        variant: "destructive",
      });
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setIsLocating(false);
        toast({
          title: "Location Captured",
          description: `Accurate to within ${Math.round(pos.coords.accuracy)}m.`,
        });
      },
      (err) => {
        setIsLocating(false);
        toast({
          title: "Location Access Required",
          description:
            err.code === err.PERMISSION_DENIED
              ? "Please allow location access in your browser to help us pinpoint the incident."
              : "Couldn't get an accurate location. Check your device's GPS/location settings and try again.",
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true, // forces GPS chip over cheaper Wi-Fi/IP estimation
        timeout: 15000,           // give the GPS chip enough time to get a real lock
        maximumAge: 0,            // never reuse a stale cached position
      }
    );
  };

  // Fire-and-forget WhatsApp alert via GREEN-API. Runs after the report is
  // already saved, so a failure here never blocks or breaks the user's
  // submission. Only called for serious/urgent incident types — the Edge
  // Function itself also gates on this, but skipping the call entirely for
  // non-serious types avoids an unnecessary network request.
  const sendWhatsAppAlert = async (params: {
    incidentType: string;
    description: string;
    latitude: number | null;
    longitude: number | null;
    trackingId: string;
  }) => {
    try {
      await supabase.functions.invoke("send-greenapi-alert", {
        body: {
          incidentType: params.incidentType,
          description: params.description,
          latitude: params.latitude,
          longitude: params.longitude,
          trackingId: params.trackingId,
        },
      });
    } catch (err) {
      // Deliberately swallow errors — a failed WhatsApp alert should never
      // stop a report from being considered successfully submitted.
      console.error("WhatsApp alert failed to send:", err);
    }
  };

  const onSubmit = async (data: ReportFormData) => {
    setIsSubmitting(true);
    try {
      const isUrgent = URGENT_TYPES.includes(data.incident_type);

      // Submission now goes through the submit_report() database function
      // instead of a direct table insert — validation (incident type
      // whitelist, description length) happens server-side, and the
      // function returns the new tracking ID directly as its result.
      const { data: trackingId, error } = await supabase.rpc("submit_report", {
        p_incident_type: data.incident_type,
        p_description: data.description.trim(),
        p_date_occurred: data.date_occurred ? format(data.date_occurred, "yyyy-MM-dd") : null,
        p_latitude: coords?.lat ?? null,
        p_longitude: coords?.lon ?? null,
      });

      if (error) throw error;

      if (isUrgent) {
        toast({ title: "Urgent Priority", description: "Alerting administrators..." });

        // Only serious/urgent incident types trigger a WhatsApp alert.
        // This runs in the background and does not block navigation.
        sendWhatsAppAlert({
          incidentType: data.incident_type,
          description: data.description.trim(),
          latitude: coords?.lat ?? null,
          longitude: coords?.lon ?? null,
          trackingId: trackingId as string,
        });
      }

      navigate(`/report/success?id=${trackingId}`);
    } catch (error) {
      toast({ title: "Error", description: "Submission failed.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-xl mx-auto pt-20 pb-10 px-4">
      <div className="space-y-2">
        <Label className="text-sm font-semibold">Type of Incident *</Label>
        <Select onValueChange={(val) => setValue("incident_type", val)}>
          <SelectTrigger className="h-12 w-full shadow-sm">
            <SelectValue placeholder="What are you reporting?" />
          </SelectTrigger>
          <SelectContent position="popper" sideOffset={5} className="max-h-[300px] w-[var(--radix-select-trigger-width)]">
            <SelectGroup>
              <SelectLabel className="text-primary text-[10px] font-bold uppercase tracking-widest px-2 py-2">Safety & Physical</SelectLabel>
              <SelectItem value="Physical Bullying">Physical Bullying</SelectItem>
              <SelectItem value="Threats/Intimidation">Threats & Intimidation</SelectItem>
              <SelectItem value="Sexual Harassment">Sexual Harassment</SelectItem>
              <SelectItem value="Weapon Threats">Weapon Threats</SelectItem>
            </SelectGroup>
            <SelectGroup>
              <SelectLabel className="text-primary text-[10px] font-bold uppercase tracking-widest px-2 py-2 border-t mt-1">Behavioral</SelectLabel>
              <SelectItem value="Verbal Bullying">Verbal Bullying</SelectItem>
              <SelectItem value="Cyberbullying">Cyberbullying</SelectItem>
              <SelectItem value="Social/Relational Bullying">Social & Relational Bullying</SelectItem>
              <SelectItem value="Discrimination">Discrimination</SelectItem>
            </SelectGroup>
            <SelectGroup>
              <SelectLabel className="text-primary text-[10px] font-bold uppercase tracking-widest px-2 py-2 border-t mt-1">Wellbeing</SelectLabel>
              <SelectItem value="Mental Health Concerns">Mental Health Concerns</SelectItem>
              <SelectItem value="Other">Other / General Concern</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {isLocating && (
        <div className="flex items-center gap-1.5 text-primary animate-pulse text-[11px] font-medium">
          <MapPin className="h-3 w-3" /> Securing GPS location...
        </div>
      )}
      {coords && (
        <div className="flex items-center gap-1.5 text-green-600 text-[11px] font-medium">
          <MapPin className="h-3 w-3" /> Location captured (±{Math.round(coords.accuracy)}m)
        </div>
      )}

      <div className="space-y-2">
        <Label className="text-sm font-semibold">Description *</Label>
        <Textarea className="min-h-[160px] text-sm shadow-sm" {...register("description")} />
        {errors.description && <p className="text-[10px] text-destructive">{errors.description.message}</p>}
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-semibold">Date of Incident (Optional)</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full h-12 justify-start text-sm shadow-sm">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateOccurred ? format(dateOccurred, "PPP") : "Select date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateOccurred} onSelect={(d) => setValue("date_occurred", d)} />
          </PopoverContent>
        </Popover>
      </div>

      <Button type="submit" variant="hero" size="xl" className="w-full mt-4" disabled={isSubmitting}>
        {isSubmitting ? "Submitting..." : <><Send className="mr-2 h-5 w-5" /> Submit Anonymous Report</>}
      </Button>
    </form>
  );
}