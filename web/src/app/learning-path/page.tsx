import { redirect } from "next/navigation";

/** The learning path lives on the skill map tab; the old address still leads there. */
export default function Page() {
  redirect("/skill-map#learning-path");
}
