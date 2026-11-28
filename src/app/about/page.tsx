import { Landing } from "~/app/_components/landing";
import { auth } from "~/server/auth";

export const metadata = { title: "About Hackban" };

export default async function AboutPage() {
  return <Landing signedIn={!!(await auth())?.user} />;
}
