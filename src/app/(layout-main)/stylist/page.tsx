import { redirect } from "next/navigation";

/** Legacy preference form — AI Stylist is now try-on at /stylist-try-on. */
export default function StylistPage() {
  redirect("/stylist-try-on");
}
