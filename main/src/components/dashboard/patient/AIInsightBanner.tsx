"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, ArrowRight, Bell, AlertTriangle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useTransition } from "react";
import { dismissInsight } from "@/app/dashboard/patient/_actions";

interface Insight {
  id: string;
  type: string;
  title: string;
  content: string;
  actionUrl: string | null;
  priority: string;
}

interface AIInsightBannerProps {
  insights: Insight[];
}

function PriorityIcon({ type, priority }: { type: string; priority: string }) {
  if (priority === "high" || type === "alert") {
    return <AlertTriangle className="w-4 h-4 text-amber-500" />;
  }
  if (type === "reminder") {
    return <Bell className="w-4 h-4 text-blue-500" />;
  }
  return <Info className="w-4 h-4 text-teal-500" />;
}

const priorityBorder: Record<string, string> = {
  high: "border-l-amber-500",
  medium: "border-l-blue-500",
  low: "border-l-gray-300",
};

export default function AIInsightBanner({ insights }: AIInsightBannerProps) {
  const [isPending, startTransition] = useTransition();

  if (insights.length === 0) return null;

  function handleDismiss(id: string) {
    startTransition(async () => {
      await dismissInsight(id);
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-teal-600" />
        <h3 className="font-bold text-gray-900 text-sm">AI Health Insights</h3>
      </div>
      <AnimatePresence>
        {insights.map((insight) => (
          <motion.div
            key={insight.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className={`bg-white rounded-xl border border-gray-100 border-l-4 ${priorityBorder[insight.priority] ?? priorityBorder.low} shadow-sm p-4`}
          >
            <div className="flex items-start gap-3">
              <PriorityIcon type={insight.type} priority={insight.priority} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900">{insight.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{insight.content}</p>
                {insight.actionUrl && (
                  <Link href={insight.actionUrl}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-teal-600 text-xs gap-1 mt-2 h-7 px-2"
                    >
                      Take action <ArrowRight className="w-3 h-3" />
                    </Button>
                  </Link>
                )}
              </div>
              <button
                onClick={() => handleDismiss(insight.id)}
                disabled={isPending}
                className="p-1 rounded-lg text-gray-300 hover:text-gray-500 hover:bg-gray-50 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
