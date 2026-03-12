import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiPost } from "../../utils/api";

/*  COLORS  */
const COLORS = {
  primary: "#31a6d1",
  border: "#35A7D8",
  text: "#000000",
  subText: "#6B7280",
  placeholder: "#9CA3AF",
  white: "#FFFFFF",
  error: "#EF4444",
};

/*  INPUT  */
type InputProps = {
  icon: keyof typeof Ionicons.glyphMap;
  hasError?: boolean;
} & TextInputProps;

function Input({ icon, hasError, ...props }: InputProps) {
  return (
    <View
      style={[
        styles.inputWrapper,
        hasError && { borderColor: COLORS.error },
      ]}
    >
      <Ionicons
        name={icon}
        size={20}
        color={COLORS.placeholder}
        style={styles.inputIcon}
      />
      <TextInput
        style={styles.input}
        placeholderTextColor={COLORS.placeholder}
        {...props}
      />
    </View>
  );
}

/*  SCREEN  */
export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await apiPost("/auth/forgot-password", { email });

      // CORRECT ROUTE
      router.push({
        pathname: "/forgot/forgotverifyAccount",
        params: { email },
      });
    } catch (err: any) {
      setError(err?.message || "Email not found");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "android" ? undefined : "padding"}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.title}>Reset your password</Text>
            <Text style={styles.subtitle}>
              Enter your email to receive a verification code
            </Text>

            <Input
              placeholder="Email"
              icon="mail-outline"
              keyboardType="email-address"
              value={email}
              hasError={!!error}
              onChangeText={(text) => {
                setEmail(text);
                setError("");
              }}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <TouchableOpacity
              style={styles.button}
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? "Sending..." : "Send code"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

/*  STYLES  */
const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
  },
  subtitle: {
    color: COLORS.subText,
    marginBottom: 24,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: COLORS.white,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
  },
  errorText: {
    color: COLORS.error,
    marginTop: 6,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 20,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
});
