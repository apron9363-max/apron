"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { upgradeUserPlanAction } from "@/server/actions/userActions";

interface RequestPlanButtonProps {
  planId: string;
  planName: string;
}

export function RequestPlanButton({ planId, planName }: RequestPlanButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);

  async function onRequest() {
    setLoading(true);
    try {
      const res = await upgradeUserPlanAction(planId);
      if ("error" in res) {
        toast({
          variant: "error",
          title: "Could not request plan",
          description: res.error,
        });
        return;
      }
      toast({
        variant: "success",
        title: "Plan requested",
        description: `Your ${planName} request is awaiting activation.`,
      });
      router.refresh();
    } catch (err) {
      toast({
        variant: "error",
        title: "Something went wrong",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="lg" className="w-full" loading={loading} onClick={onRequest}>
      <Sparkles size={16} />
      Request {planName}
      <ArrowRight size={14} />
    </Button>
  );
}
