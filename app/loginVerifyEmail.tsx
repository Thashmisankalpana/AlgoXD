import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiPost } from "../utils/api";

const COLORS = {
  primary: "#31A6D1",
  subText: "#6B7280",
  border: "#31A6D1",
  error: "#EF4444",
  white: "#FFFFFF",
};

export default function LoginVerifyEmail() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const validateEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  };

  /* ================= ERROR HANDLER ================= */

  const extractError = (err: any): string => {
    console.log("FULL ERROR:", err);

    if (err?.detail) {
      if (err.detail === "EMAIL_NOT_FOUND") {
        return "Email address is not registered";
      }

      if (err.detail === "INVALID_OR_EXPIRED_CODE") {
        return "Invalid or expired verification code";
      }

      if (err.detail === "USER_NOT_FOUND") {
        return "User not found";
      }

      return err.detail;
    }

    if (err?.message) {
      return err.message;
    }

    return "Server connection error";
  };

  /* ================= SEND CODE ================= */

  const handleSend = async () => {
    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    if (!validateEmail(email.trim())) {
      setError("Invalid email format");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await apiPost("/auth/login-send-code", {
        email: email.trim(),
      });

      router.push({
        pathname: "/loginVerify",
        params: { email: email.trim() },
      });

    } catch (err: any) {
      const msg = extractError(err);
      setError(msg);
      Alert.alert("Error", msg);

    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require("../assets/images/bg-image.png")}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.title}>Login Verification</Text>

            <Text style={styles.subtitle}>
              Enter your email to receive a login verification code
            </Text>

            <View
              style={[
                styles.inputContainer,
                error ? { borderColor: COLORS.error } : null,
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={20}
                color={COLORS.subText}
                style={styles.icon}
              />

              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={COLORS.subText}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  setError("");
                }}
              />
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <TouchableOpacity
              style={[styles.button, loading && { opacity: 0.7 }]}
              onPress={handleSend}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? "Sending..." : "Send Code"}
              </Text>
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 60,
  },

  title: {
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 6,
  },

  subtitle: {
    color: COLORS.subText,
    marginBottom: 24,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: COLORS.white,
    marginBottom: 10,
  },

  icon: {
    marginRight: 8,
  },

  input: {
    flex: 1,
    paddingVertical: 14,
  },

  error: {
    color: COLORS.error,
    marginBottom: 10,
  },

  button: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
});