import { apiPost } from "@/utils/api";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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

/* -------------------- COLORS -------------------- */
const COLORS = {
  primary: "#31a6d1",
  border: "#35A7D8",
  text: "#000000",
  subText: "#6B7280",
  white: "#FFFFFF",
  disabled: "#9CA3AF",
};

export default function VerifyAccount() {
  const { email } = useLocalSearchParams<{ email: string }>();

  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(30);
  const [loading, setLoading] = useState(false);
  const inputs = useRef<TextInput[]>([]);

  /* -------------------- TIMER -------------------- */
  useEffect(() => {
    if (timer === 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  /* -------------------- OTP INPUT -------------------- */
  const handleChange = (text: string, index: number) => {
    if (!/^\d?$/.test(text)) return;

    const updated = [...code];
    updated[index] = text;
    setCode(updated);

    if (text && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleBackspace = (index: number) => {
    if (code[index] === "" && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  /* -------------------- VERIFY OTP -------------------- */
  const handleSubmit = async () => {
    if (code.join("").length !== 6) return;

    const otp = code.join("");

    try {
      setLoading(true);

      const res = await apiPost("/auth/verify-reset-code", {
        email: email,
        code: otp,
      });

      if (res?.message === "RESET_CODE_VERIFIED") {
        router.push({
          pathname: "/forgot/updatePassword",
          params: { email, code: otp },
        });
      } else {
        Alert.alert("Invalid Code", "The verification code is incorrect.");
      }
    } catch (error) {
      Alert.alert("Error", "Invalid or expired verification code.");
    } finally {
      setLoading(false);
    }
  };

  /* -------------------- RESEND OTP -------------------- */
  const handleResend = async () => {
    try {
      await apiPost("/auth/resend-login-code", { email });
      setTimer(30);
      Alert.alert("Success", "Verification code sent again.");
    } catch (error) {
      Alert.alert("Error", "Failed to resend code");
    }
  };

  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Text style={styles.title}>Verification Code</Text>

          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to {email}
          </Text>

          {/* OTP INPUTS */}
          <View style={styles.otpContainer}>
            {code.map((value, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  if (ref) inputs.current[index] = ref;
                }}
                style={styles.otpInput}
                keyboardType="number-pad"
                maxLength={1}
                value={value}
                onChangeText={(text) => handleChange(text, index)}
                onKeyPress={({ nativeEvent }) =>
                  nativeEvent.key === "Backspace" &&
                  handleBackspace(index)
                }
              />
            ))}
          </View>

          {/* VERIFY BUTTON */}
          <TouchableOpacity
            style={[
              styles.button,
              (code.join("").length < 6 || loading) && styles.buttonDisabled,
            ]}
            disabled={code.join("").length < 6 || loading}
            onPress={handleSubmit}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Verify & Continue</Text>
            )}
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
    marginBottom: 30,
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
