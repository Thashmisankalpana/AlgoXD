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
import { SafeAreaView } from "react-native-safe-area-context";
import { apiPost } from "../utils/api";

/* -------------------- COLORS -------------------- */
const COLORS = {
  primary: "#31a6d1",
  border: "#35A7D8",
  text: "#000000",
  subText: "#6B7280",
  white: "#FFFFFF",
  disabled: "#9CA3AF",
  error: "#EF4444",
};

export default function LoginVerify() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();

  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const inputs = useRef<(TextInput | null)[]>([]);

  const [timer, setTimer] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* -------------------- TIMER -------------------- */
  useEffect(() => {
    if (timer === 0) return;

    const interval = setInterval(() => {
      setTimer((t) => t - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  /* -------------------- OTP HANDLING -------------------- */
  const handleChange = (text: string, index: number) => {
    if (!/^\d?$/.test(text)) return;

    const updated = [...otp];
    updated[index] = text;
    setOtp(updated);
    setError("");

    if (text && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleBackspace = (index: number) => {
    if (otp[index] === "" && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  /* -------------------- VERIFY -------------------- */
  const handleVerify = async () => {
    if (otp.join("").length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }

    setLoading(true);
    try {
      await apiPost("/auth/login-verify", {
        email,
        code: otp.join(""),
      });

      Alert.alert("Verified", "Login verification successful", [
        {
          text: "OK",
          onPress: () => router.replace("/login"),
        },
      ]);
    } catch (err: any) {
      setError(err?.detail || "Invalid or expired code");
    } finally {
      setLoading(false);
    }
  };

  /* -------------------- RESEND -------------------- */
  const handleResend = async () => {
    setTimer(30);
    setOtp(["", "", "", "", "", ""]);
    inputs.current[0]?.focus();

    await apiPost("/auth/resend-login-code", { email });
  };

  return (
    <ImageBackground
      source={require("../assets/images/bg-image.png")}
      style={styles.background}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Text style={styles.title}>Verification code</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to {email}
          </Text>

          {/* OTP INPUTS */}
          <View style={styles.otpContainer}>
            {otp.map((value, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputs.current[index] = ref;
                }}
                style={styles.otpInput}
                keyboardType="number-pad"
                maxLength={1}
                value={value}
                onChangeText={(t) => handleChange(t, index)}
                onKeyPress={({ nativeEvent }) => {
                  if (nativeEvent.key === "Backspace") {
                    handleBackspace(index);
                  }
                }}
              />
            ))}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={[
              styles.button,
              otp.join("").length < 6 && styles.buttonDisabled,
            ]}
            disabled={otp.join("").length < 6 || loading}
            onPress={handleVerify}
          >
            <Text style={styles.buttonText}>
              {loading ? "Verifying..." : "Verify & Continue"}
            </Text>
          </TouchableOpacity>

          {/* RESEND */}
          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>Not received code?</Text>

            {timer === 0 ? (
              <TouchableOpacity onPress={handleResend}>
                <Text style={styles.resendLink}>Resend</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.timerText}>
                Resend 00:{timer < 10 ? `0${timer}` : timer}
              </Text>
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

/* -------------------- STYLES -------------------- */
const styles = StyleSheet.create({
  background: { flex: 1 },
  safeArea: { flex: 1 },

  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },

  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 14,
    color: COLORS.subText,
    marginBottom: 24,
  },

  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  otpInput: {
    width: 48,
    height: 55,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "600",
    backgroundColor: COLORS.white,
    color: COLORS.text,
  },

  errorText: {
    color: COLORS.error,
    marginBottom: 10,
  },

  button: {
    width: "100%",
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },

  buttonDisabled: {
    backgroundColor: COLORS.disabled,
  },

  buttonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "600",
  },

  resendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    gap: 6,
  },

  resendText: {
    fontSize: 14,
    color: COLORS.subText,
  },

  resendLink: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: "600",
  },

  timerText: {
    fontSize: 14,
    color: COLORS.subText,
  },
});
