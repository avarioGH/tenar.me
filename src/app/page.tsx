import { connection } from "next/server";
import { getSession, isUsingDefaultPassword } from "@/lib/auth";
import { listLinks } from "@/lib/links";
import { LoginScreen } from "@/components/LoginScreen";
import { DashboardShell } from "@/components/DashboardShell";

export const instant = false;

export default async function HomePage() {
  await connection();
  const session = await getSession();

  if (!session) {
    return (
      <LoginScreen
        showDefaultHint={
          process.env.NODE_ENV !== "production" && isUsingDefaultPassword()
        }
      />
    );
  }

  const initialLinks = listLinks();
  return <DashboardShell username={session.sub} initialLinks={initialLinks} />;
}
