import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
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
import { apiPost } from "../../utils/api";

/* ---------------- COLORS ---------------- */

const COLORS = {
  primary: "#33A6D8",
  border: "#35A7D8",
  text: "#000000",
  subText: "#6B7280",
  white: "#FFFFFF",
  disabled: "#9CA3AF",
  error: "#EF4444",
};

export default function CreateNewPassword() {
  const { email, code } = useLocalSearchParams<{
    email: string;
    code: string;
  }>();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isDisabled =
    !password || !confirmPassword || password !== confirmPassword;

  /* ---------------- SUBMIT ---------------- */

  const handleSubmit = async () => {
    if (!email || !code) {
      setError("Invalid reset session. Please try again.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await apiPost("/auth/reset-password", {
        email,
        code,
        new_password: password,
      });

      Alert.alert("Success", "Password changed successfully", [
        {
          text: "OK",
          onPress: () => router.replace("/login"),
        },
      ]);
    } catch (err: any) {
      const backendMessage =
        err?.response?.data?.detail ||
        err?.message ||
        "Password reset failed";

      setError(backendMessage);
    } finally {
      setLoading(false);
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
          <Text style={styles.title}>Create new password</Text>

          <Text style={styles.subtitle}>
            Choose a new password to update your account.
          </Text>

          {/* NEW PASSWORD */}

          <View style={styles.inputContainer}>
            <Feather name="lock" size={18} color={COLORS.subText} />

            <TextInput
              style={styles.input}
              placeholder="New Password"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setError("");
              }}
              placeholderTextColor={COLORS.subText}
            />

            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Feather
                name={showPassword ? "eye" : "eye-off"}
                size={20}
                color={COLORS.subText}
              />
            </TouchableOpacity>
          </View>

          {/* CONFIRM PASSWORD */}

          <View style={styles.inputContainer}>
            <Feather name="lock" size={18} color={COLORS.subText} />

            <TextInput
              style={styles.input}
              placeholder="Confirm New Password"
              secureTextEntry={!showConfirmPassword}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                setError("");
              }}
              placeholderTextColor={COLORS.subText}
            />

            <TouchableOpacity
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              <Feather
                name={showConfirmPassword ? "eye" : "eye-off"}
                size={20}
                color={COLORS.subText}
              />
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* BUTTON */}

          <TouchableOpacity
            style={[styles.button, isDisabled && styles.buttonDisabled]}
            disabled={isDisabled || loading}
            onPress={handleSubmit}
          >
            <Text style={styles.buttonText}>
              {loading ? "Updating..." : "Update password"}
            </Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

/* ---------------- STYLES ---------------- */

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
    marginBottom: 28,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 16,
    backgroundColor: COLORS.white,
  },

  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: COLORS.text,
  },

  errorText: {
    color: COLORS.error,
    marginBottom: 6,
  },

  button: {
    width: "100%",
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 12,
  },

  buttonDisabled: {
    backgroundColor: COLORS.disabled,
  },

  buttonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "600",
  },
});