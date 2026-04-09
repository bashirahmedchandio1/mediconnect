"use client";

import { useState } from "react";
import { Clock, Plus, Trash2, Save, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { updateDoctorAvailability } from "@/app/dashboard/doctor/_actions";
import { toast } from "sonner";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

interface TimeSlot {
  start: string;
  end: string;
}

interface WeeklyAvailabilityGridProps {
  initialAvailability: Record<string, TimeSlot[]> | null;
}

export default function WeeklyAvailabilityGrid({ initialAvailability }: WeeklyAvailabilityGridProps) {
  const [availability, setAvailability] = useState<Record<string, TimeSlot[]>>(
    initialAvailability || 
    DAYS.reduce((acc, day) => ({ ...acc, [day]: [] }), {})
  );
  const [isSaving, setIsSaving] = useState(false);

  const addSlot = (day: string) => {
    setAvailability((prev) => ({
      ...prev,
      [day]: [...prev[day], { start: "09:00", end: "17:00" }],
    }));
  };

  const removeSlot = (day: string, index: number) => {
    setAvailability((prev) => ({
      ...prev,
      [day]: prev[day].filter((_, i) => i !== index),
    }));
  };

  const updateSlot = (day: string, index: number, field: keyof TimeSlot, value: string) => {
    setAvailability((prev) => ({
      ...prev,
      [day]: prev[day].map((slot, i) => (i === index ? { ...slot, [field]: value } : slot)),
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const result = await updateDoctorAvailability(availability);
      if (result.success) {
        toast.success("Availability updated successfully");
      }
    } catch (error) {
      toast.error("Failed to update availability");
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Weekly Working Hours</h3>
          <p className="text-sm text-gray-500">Set your recurring availability for consultations.</p>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={isSaving}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          {isSaving ? "Saving..." : "Save Changes"}
          <Save className="ml-2 w-4 h-4" />
        </Button>
      </div>

      <div className="grid gap-4">
        {DAYS.map((day) => (
          <Card key={day} className="border-gray-100 shadow-sm overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b border-gray-50 bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-white border border-gray-100 flex items-center justify-center shadow-sm">
                  <Clock className="w-4 h-4 text-blue-600" />
                </div>
                <Label className="capitalize font-bold text-gray-900">{day}</Label>
              </div>
              
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => addSlot(day)}
                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 mt-2 sm:mt-0"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Time Slot
              </Button>
            </div>
            
            <CardContent className="p-4">
              {availability[day].length === 0 ? (
                <div className="flex items-center justify-center py-4 bg-gray-50/30 rounded-xl border border-dashed border-gray-200">
                  <p className="text-sm text-gray-400 italic">No availability set</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {availability[day].map((slot, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="flex-1 grid grid-cols-2 gap-3 items-center">
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase font-bold text-gray-400 ml-1">Start</Label>
                          <Input
                            type="time"
                            value={slot.start}
                            onChange={(e) => updateSlot(day, index, "start", e.target.value)}
                            className="bg-white border-gray-200 focus:ring-blue-500 h-9"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] uppercase font-bold text-gray-400 ml-1">End</Label>
                          <Input
                            type="time"
                            value={slot.end}
                            onChange={(e) => updateSlot(day, index, "end", e.target.value)}
                            className="bg-white border-gray-200 focus:ring-blue-500 h-9"
                          />
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeSlot(day, index)}
                        className="text-gray-400 hover:text-red-600 hover:bg-red-50 mt-5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex gap-3 items-start">
        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <p className="font-bold mb-1">Important Info</p>
          <p>These hours will repeat every week. Patients will be able to book 30-minute slots within these windows.</p>
        </div>
      </div>
    </div>
  );
}
