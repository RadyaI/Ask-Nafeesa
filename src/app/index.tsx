import { Redirect } from "expo-router";
import { useAuth } from "@/features/auth/auth-provider";

// Pintu masuk: arahkan sesuai status login & role
export default function Index() {
  const { session, role } = useAuth();

  if (!session) return <Redirect href="/login" />;
  if (role === "admin") return <Redirect href="/admin/events" />;
  return <Redirect href="/home" />;
}
