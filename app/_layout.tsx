import { AuthProvider } from "@/contexts/AuthContext";
import { ResultsProvider } from "@/contexts/ResultsContext";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <AuthProvider>
      <ResultsProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </ResultsProvider>
    </AuthProvider>
  );
}
