"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { MembershipPlanKey } from "@/lib/facts";
import { thankYouPath } from "@/lib/membership";
import { publicPath } from "@/lib/public-urls";
import type { LeadReceipt } from "../_forms/lead";
import { saveThankYou } from "./session";

/** After a membership form is sent: remember who applied, open the plan's thank-you page. */
export function useThankYouRedirect() {
  const router = useRouter();
  return useCallback(
    (
      plan: MembershipPlanKey,
      who: { firstName: string; holder: string; email: string; bankTransfer?: boolean },
      receipt: LeadReceipt,
    ) => {
      saveThankYou({ bankTransfer: false, ...who, plan, ref: receipt.ref, emailed: receipt.emailed });
      router.push(publicPath(thankYouPath(plan)));
    },
    [router],
  );
}
