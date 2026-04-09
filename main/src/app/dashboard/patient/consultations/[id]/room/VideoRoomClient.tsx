"use client";

import { useEffect, useState, useCallback } from "react";
import {
  StreamVideo,
  StreamVideoClient,
  StreamCall,
  CallControls,
  SpeakerLayout,
  StreamTheme,
  useCallStateHooks,
  CallingState,
  type Call,
} from "@stream-io/video-react-sdk";
import "@stream-io/video-react-sdk/dist/css/styles.css";
import { Loader2, Video, VideoOff, Mic, MicOff, PhoneOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface VideoRoomClientProps {
  callId: string;
  userId: string;
  userName: string;
  userImage?: string;
  doctorName: string;
}

type RoomState = "precall" | "joining" | "incall" | "ended" | "error";

// Must render inside <StreamVideo> + <StreamCall> — hooks read from those contexts
function InCallUI({ onLeave }: { onLeave: () => void }) {
  const { useCallCallingState } = useCallStateHooks();
  const callingState = useCallCallingState();

  // Guard: don't render call UI until fully joined
  if (callingState !== CallingState.JOINED) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-950">
        <Loader2 className="w-8 h-8 animate-spin text-teal-400" />
      </div>
    );
  }

  return (
    <StreamTheme>
      <div className="flex flex-col h-full">
        <div className="flex-1 relative">
          <SpeakerLayout participantsBarPosition="bottom" />
        </div>
        <div className="bg-gray-900 py-4 flex justify-center">
          <CallControls onLeave={onLeave} />
        </div>
      </div>
    </StreamTheme>
  );
}

export default function VideoRoomClient({
  callId,
  userId,
  userName,
  userImage,
  doctorName,
}: VideoRoomClientProps) {
  const router = useRouter();
  const [client, setClient] = useState<StreamVideoClient | null>(null);
  const [call, setCall] = useState<Call | null>(null);
  const [roomState, setRoomState] = useState<RoomState>("precall");
  const [error, setError] = useState<string | null>(null);
  const [cameraOk, setCameraOk] = useState(false);
  const [micOk, setMicOk] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleLeave = useCallback(async () => {
    await call?.leave().catch(() => {});
    router.push("/dashboard/patient/appointments");
  }, [call, router]);

  async function checkDevices() {
    setChecking(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setCameraOk(true);
      setMicOk(true);
    } catch {
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioStream.getTracks().forEach((t) => t.stop());
        setMicOk(true);
      } catch {
        setMicOk(false);
      }
      setCameraOk(false);
    }
    setChecking(false);
  }

  async function joinCall() {
    setRoomState("joining");
    setError(null);
    try {
      const res = await fetch("/api/video/token");
      if (!res.ok) throw new Error("Failed to get video token");
      const { token, apiKey } = await res.json();

      // tokenProvider allows the SDK to auto-refresh before expiry
      const tokenProvider = async () => {
        const r = await fetch("/api/video/token");
        const d = await r.json();
        return d.token as string;
      };

      const videoClient = new StreamVideoClient({
        apiKey,
        user: { id: userId, name: userName, image: userImage },
        token,
        tokenProvider,
      });

      const videoCall = videoClient.call("default", callId);
      await videoCall.join({ create: true });

      setClient(videoClient);
      setCall(videoCall);
      setRoomState("incall");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to join call");
      setRoomState("error");
    }
  }

  useEffect(() => {
    return () => {
      call?.leave().catch(() => {});
      client?.disconnectUser().catch(() => {});
    };
  }, [call, client]);

  if (roomState === "error") {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-950">
        <div className="text-center text-white max-w-sm px-6">
          <VideoOff className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Unable to Connect</h2>
          <p className="text-gray-400 text-sm mb-6">{error}</p>
          <div className="flex gap-3 justify-center">
            <Button onClick={() => setRoomState("precall")} variant="outline" className="border-gray-600 text-white hover:bg-gray-800">
              Try Again
            </Button>
            <Link href="/dashboard/patient/appointments">
              <Button className="bg-teal-600 hover:bg-teal-700">Back to Appointments</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (roomState === "incall" && client && call) {
    return (
      <div className="h-screen bg-gray-950 flex flex-col">
        <div className="bg-gray-900 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-white text-sm font-medium">Live · {doctorName}</span>
          </div>
          <Button
            onClick={handleLeave}
            size="sm"
            className="bg-red-600 hover:bg-red-700 text-white gap-1.5"
          >
            <PhoneOff className="w-4 h-4" /> End Call
          </Button>
        </div>
        <div className="flex-1 min-h-0">
          <StreamVideo client={client}>
            <StreamCall call={call}>
              <InCallUI onLeave={handleLeave} />
            </StreamCall>
          </StreamVideo>
        </div>
      </div>
    );
  }

  if (roomState === "joining") {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-950">
        <div className="text-center text-white">
          <Loader2 className="w-10 h-10 animate-spin text-teal-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Connecting…</h2>
          <p className="text-gray-400 text-sm">Joining video call with {doctorName}</p>
        </div>
      </div>
    );
  }

  // Pre-call screen
  return (
    <div className="flex items-center justify-center h-screen bg-gray-950 p-4">
      <div className="bg-gray-900 rounded-2xl p-8 w-full max-w-md text-white space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-teal-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Video className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-bold">Ready to join?</h2>
          <p className="text-gray-400 text-sm mt-1">
            Video consultation with {doctorName}
          </p>
        </div>

        {/* Device check */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-300">Pre-call Checklist</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Camera", ok: cameraOk, icon: cameraOk ? Video : VideoOff },
              { label: "Microphone", ok: micOk, icon: micOk ? Mic : MicOff },
            ].map(({ label, ok, icon: Icon }) => (
              <div
                key={label}
                className={`flex items-center gap-2 p-3 rounded-xl ${
                  ok ? "bg-green-900/30 border border-green-700" : "bg-gray-800 border border-gray-700"
                }`}
              >
                <Icon className={`w-4 h-4 ${ok ? "text-green-400" : "text-gray-500"}`} />
                <div>
                  <p className="text-xs font-medium">{label}</p>
                  <p className={`text-xs ${ok ? "text-green-400" : "text-gray-500"}`}>
                    {ok ? "Ready" : "Not tested"}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <Button
            onClick={checkDevices}
            disabled={checking}
            variant="outline"
            size="sm"
            className="w-full border-gray-600 text-gray-300 hover:bg-gray-800"
          >
            {checking ? (
              <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Testing devices...</>
            ) : (
              "Test Camera & Microphone"
            )}
          </Button>
        </div>

        <div className="flex gap-3">
          <Link href="/dashboard/patient/appointments" className="flex-1">
            <Button variant="outline" className="w-full border-gray-600 text-gray-300 hover:bg-gray-800">
              Cancel
            </Button>
          </Link>
          <Button
            onClick={joinCall}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
          >
            <Video className="w-4 h-4 mr-1" /> Join Now
          </Button>
        </div>
      </div>
    </div>
  );
}
