import Shell from "@/components/Shell";
import { requireUser } from "@/lib/auth";
export default async function Planner({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  return (
    <main>
      <Shell zone={user.timezone} />
      {children}
    </main>
  );
}
