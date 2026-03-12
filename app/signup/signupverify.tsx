import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { apiPost } from "../../utils/api";

const COLORS = {
  primary: "#31A6D1",
  subText: "#6B7280",
  border: "#31A6D1",
  error: "#EF4444",
  white: "#FFFFFF",
};

export default function VerifyAccount() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();

  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(30);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");

  const inputs = useRef<(TextInput | null)[]>([]);

  /* TIMER */
  useEffect(() => {
    if (timer === 0) return;
    const interval = setInterval(() => {
      setTimer((t) => t - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  /* OTP INPUT */
  const handleChange = (value: string, index: number) => {
    if (!/^\d?$/.test(value)) return;

    const updated = [...otp];
    updated[index] = value;
    setOtp(updated);
    setError("");

    if (value && index < 5) inputs.current[index + 1]?.focus();
    if (!value && index > 0) inputs.current[index - 1]?.focus();
  };

  /* VERIFY */
  const handleSubmit = async () => {
    if (loading) return;

    if (otp.some((d) => d === "")) {
      setError("Please enter the 6-digit code");
      return;
    }

    setLoading(true);
    const code = otp.join("");

    try {
      await apiPost("/auth/verify", { email, code });

      Alert.alert("Verified", "Account verified successfully", [
        { text: "OK", onPress: () => router.replace("/login") },
      ]);
    } catch (err: any) {
      setError(err?.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  /* RESEND */
  const handleResend = async () => {
    if (timer > 0 || resending) return;

    try {
      setResending(true);
      setError("");

      await apiPost("/auth/resend-verification", { email });

      setOtp(["", "", "", "", "", ""]);
      setTimer(30);

      inputs.current[0]?.focus();

      Alert.alert("Sent", "New verification code sent to your email");
    } catch (err: any) {
      setError(err?.message || "Failed to resend code");
    } finally {
      setResending(false);
    }
  };

  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}
      style={{ flex: 1 }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.container}>
          <Text style={styles.title}>Verify your account</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to your email
          </Text>

          {/* OTP */}
          <View style={styles.otpRow}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputs.current[index] = ref;
                }}
                style={styles.otpInput}
                keyboardType="number-pad"
                maxLength={1}
                value={digit}
                onChangeText={(v) => handleChange(v, index)}
              />
            ))}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* VERIFY */}
          <TouchableOpacity
            style={[styles.button, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? "Verifying..." : "Verify"}
            </Text>
          </TouchableOpacity>

          {/* RESEND */}
          <TouchableOpacity
            onPress={handleResend}
            disabled={timer > 0 || resending}
          >
            <Text style={styles.resendText}>
              {timer > 0
                ? `Resend code in ${timer}s`
                : "Resend verification code"}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

/* STYLES */
const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 60 },
  title: { fontSize: 26, fontWeight: "700", marginBottom: 6 },
  subtitle: { color: COLORS.subText, marginBottom: 30 },

  otpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  otpInput: {
    width: 50,
    height: 55,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    textAlign: "center",
    fontSize: 20,
    backgroundColor: COLORS.white,
  },

  errorText: {
    color: COLORS.error,
    marginTop: 10,
    textAlign: "center",
  },

  button: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },

  resendText: {
    marginTop: 18,
    textAlign: "center",
    color: COLORS.primary,
    fontWeight: "500",
  },
});
