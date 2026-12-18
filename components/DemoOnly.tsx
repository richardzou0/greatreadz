"use client";

import { useAuth } from "./AuthProvider";

/** True for guests looking at Rich's demo. Sample friends, reviews and clubs only appear there. */
export function useIsDemo() {
  return useAuth().status === "signed-out";
}

/** Shows sample social content to guests only; signed-in testers (and the moment before we know) see `otherwise`. */
export function DemoOnly({ children, otherwise = null }: { children: React.ReactNode; otherwise?: React.ReactNode }) {
  return <>{useIsDemo() ? children : otherwise}</>;
}
