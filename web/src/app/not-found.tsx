import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";

/** Any address no page answers. The shell's route guard lets it through, since there is nothing to hide. */
export default function NotFound() {
  return (
    <>
      <PageHeader title="Nothing here" intro="This address is not part of the platform." />
      <Card>
        <Link className="text-sm font-semibold text-fjord hover:underline" href="/">
          Back to the start page
        </Link>
      </Card>
    </>
  );
}
