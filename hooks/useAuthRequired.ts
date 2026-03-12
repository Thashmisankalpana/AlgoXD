import { useAuth } from "@/contexts/AuthContext";

export function useAuthRequired() {
  const { user } = useAuth();

  if (!user) {
    throw new Error("User must be logged in");
  }

  return user; // NOT nullable
}
