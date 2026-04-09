"use client";

import { useState } from "react";
import { 
  ClipboardList, 
  Search, 
  User, 
  Plus, 
  Trash2, 
  AlertTriangle, 
  CheckCircle, 
  Sparkles,
  ArrowRight,
  Pill
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { issuePrescription, checkDrugInteraction } from "@/app/dashboard/doctor/_actions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Patient {
  id: string;
  name: string;
  email: string;
}

interface PrescriptionWriterProps {
  patients: Patient[];
}

export default function PrescriptionWriter({ patients }: PrescriptionWriterProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [medicationName, setMedicationName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("");
  const [duration, setDuration] = useState("");
  const [instructions, setInstructions] = useState("");
  const [refillsAllowed, setRefillsAllowed] = useState(0);
  
  const [isChecking, setIsChecking] = useState(false);
  const [interactionResult, setInteractionResult] = useState<{
    hasInteraction: boolean;
    severity: string | null;
    description: string | null;
  } | null>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCheckInteraction = async () => {
    if (!selectedPatientId || !medicationName) {
      toast.error("Please select a patient and enter a medication name first.");
      return;
    }
    
    setIsChecking(true);
    try {
      const result = await checkDrugInteraction(selectedPatientId, medicationName);
      setInteractionResult(result);
      if (result.hasInteraction) {
        toast.warning("Drug interaction detected!");
      } else {
        toast.success("No significant drug interactions found.");
      }
    } catch (error) {
      toast.error("Failed to check drug interactions.");
      console.error(error);
    } finally {
      setIsChecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !medicationName || !dosage || !frequency) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await issuePrescription({
        patientId: selectedPatientId,
        medicationName,
        dosage,
        frequency,
        duration,
        instructions,
        refillsAllowed,
      });

      if (result.success) {
        toast.success("Prescription issued successfully!");
        // Reset form
        setMedicationName("");
        setDosage("");
        setFrequency("");
        setDuration("");
        setInstructions("");
        setRefillsAllowed(0);
        setInteractionResult(null);
      }
    } catch (error) {
      toast.error("Failed to issue prescription.");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border-gray-100 shadow-xl rounded-3xl overflow-hidden bg-white">
      <CardContent className="p-0">
        <div className="grid lg:grid-cols-5 min-h-[600px]">
          {/* Left Column: Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-3 p-8 space-y-6 border-r border-gray-50">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2 text-blue-600">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                  <Pill className="w-4 h-4" />
                </div>
                <h3 className="font-bold">Prescription Details</h3>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-gray-400 uppercase">Patient</Label>
                  <Select value={selectedPatientId} onValueChange={setSelectedPatientId}>
                    <SelectTrigger className="bg-gray-50/50 border-gray-100 focus:ring-blue-500 h-11 rounded-xl">
                      <SelectValue placeholder="Select patient" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-gray-100">
                      {patients.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold text-gray-400 uppercase">Medication Name</Label>
                  <div className="relative">
                    <Input 
                      placeholder="e.g. Amoxicillin" 
                      className="bg-gray-50/50 border-gray-100 focus:ring-blue-500 h-11 rounded-xl"
                      value={medicationName}
                      onChange={(e) => setMedicationName(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-1 top-1 h-9 rounded-lg text-blue-600 hover:bg-blue-50 gap-1.5 px-3"
                      onClick={handleCheckInteraction}
                      disabled={isChecking}
                    >
                      {isChecking ? (
                        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      Check AI
                    </Button>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-gray-400 uppercase">Dosage</Label>
                  <Input 
                    placeholder="e.g. 500mg" 
                    className="bg-gray-50/50 border-gray-100 focus:ring-blue-500 h-11 rounded-xl"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-gray-400 uppercase">Frequency</Label>
                  <Input 
                    placeholder="e.g. Twice daily" 
                    className="bg-gray-50/50 border-gray-100 focus:ring-blue-500 h-11 rounded-xl"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-gray-400 uppercase">Duration</Label>
                  <Input 
                    placeholder="e.g. 7 days" 
                    className="bg-gray-50/50 border-gray-100 focus:ring-blue-500 h-11 rounded-xl"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-gray-400 uppercase">Refills Allowed</Label>
                  <Input 
                    type="number"
                    min="0"
                    className="bg-gray-50/50 border-gray-100 focus:ring-blue-500 h-11 rounded-xl"
                    value={refillsAllowed}
                    onChange={(e) => setRefillsAllowed(parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold text-gray-400 uppercase">Instructions</Label>
                <Textarea 
                  placeholder="Additional instructions for the patient..." 
                  className="bg-gray-50/50 border-gray-100 focus:ring-blue-500 min-h-[100px] rounded-2xl resize-none"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12 rounded-2xl font-bold shadow-lg shadow-blue-100 transition-all border-0"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Issuing Prescription..." : "Issue Digital Prescription"}
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </form>

          {/* Right Column: AI Analysis & Preview */}
          <div className="lg:col-span-2 bg-gray-50/30 p-8 space-y-6">
            <div className="space-y-4">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                AI Interaction Check
              </h3>

              {!interactionResult && !isChecking ? (
                <div className="bg-white rounded-2xl p-6 border border-gray-100 text-center space-y-3 shadow-sm">
                  <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto">
                    <Sparkles className="w-6 h-6 text-blue-600" />
                  </div>
                  <p className="text-sm text-gray-500">Enter a medication and click &quot;Check AI&quot; to scan for interactions with patient&apos;s current meds.</p>
                </div>
              ) : isChecking ? (
                <div className="bg-white rounded-2xl p-6 border border-gray-100 text-center space-y-4 shadow-sm">
                  <div className="flex justify-center">
                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  </div>
                  <p className="text-sm text-blue-600 font-medium animate-pulse">Consulting Claude AI Medical Knowledge...</p>
                </div>
              ) : (
                <div className={cn(
                  "rounded-2xl p-6 border shadow-sm space-y-4 animate-in fade-in slide-in-from-right-4 duration-300",
                  interactionResult?.hasInteraction 
                    ? "bg-red-50 border-red-100 text-red-900" 
                    : "bg-emerald-50 border-emerald-100 text-emerald-900"
                )}>
                  <div className="flex items-center gap-3">
                    {interactionResult?.hasInteraction ? (
                      <AlertTriangle className="w-6 h-6 text-red-600" />
                    ) : (
                      <CheckCircle className="w-6 h-6 text-emerald-600" />
                    )}
                    <h4 className="font-bold">
                      {interactionResult?.hasInteraction ? "Interaction Warning" : "Safe to Proceed"}
                    </h4>
                  </div>
                  <p className="text-sm leading-relaxed opacity-80 italic">
                    &quot;{interactionResult?.description}&quot;
                  </p>
                  <p className="text-[10px] uppercase font-bold tracking-widest opacity-50">
                    AI Clinical Assistant · Powered by Claude 3.5
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4 pt-6 border-t border-gray-100">
              <h3 className="font-bold text-gray-900">Recent Prescriptions</h3>
              {/* This would be a scrollable list of last few issued Rx */}
              <div className="space-y-3">
                <p className="text-xs text-gray-400 italic">Issuing a new prescription will appear here and in the history log.</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
