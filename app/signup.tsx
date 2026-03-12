import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const COLORS = {
  primary: "#31a6d1",
  border: "#CFEAF6",
  subText: "#6B7280",
  placeholder: "#9CA3AF",
  white: "#FFFFFF",
  error: "#EF4444",
};

type Role = "patient" | "doctor";

export default function Signup() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("patient");
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<{
    email?: string;
    username?: string;
    password?: string;
  }>({});

  /* VALIDATION */

  const validateEmail = (value: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  };

  const validateUsername = (value: string) => {
    const usernameRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]+$/;
    return usernameRegex.test(value);
  };

  const handleNext = () => {
    const e: any = {};

    if (!email.trim()) {
      e.email = "Email is required";
    } else if (!validateEmail(email.trim())) {
      e.email = "Invalid email format";
    }

    if (!username.trim()) {
      e.username = "Username is required";
    } else if (!validateUsername(username.trim())) {
      e.username = "Username must contain letters and numbers";
    }

    if (!password.trim()) {
      e.password = "Password is required";
    } else if (password.trim().length < 6) {
      e.password = "Password must be at least 6 characters";
    }

    setErrors(e);

    if (Object.keys(e).length > 0) return;

    router.push({
      pathname:
        role === "patient"
          ? "/signup/patientSignupDetails"
          : "/signup/doctorSignupDetails",
      params: {
        email,
        username,
        password,
        role,
      },
    });
  };

  return (
    <ImageBackground
      source={require("../assets/images/bg-image.png")}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{
            padding: 24,
            minHeight: height,
            justifyContent: "center",
          }}
        >
          <Image
            source={require("../assets/images/signup.png")}
            resizeMode="contain"
            style={{
              width: width * 0.8,
              height: height * 0.28,
              alignSelf: "center",
              marginBottom: 20,
            }}
          />

          <Text style={styles.title}>Signup</Text>
          <Text style={styles.subtitle}>Create your account</Text>

          {/* EMAIL */}
          <View style={styles.inputWrapper}>
            <Ionicons name="mail-outline" size={20} color={COLORS.primary} />
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={COLORS.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setErrors({ ...errors, email: undefined });
              }}
            />
          </View>
          {errors.email && <Text style={styles.error}>{errors.email}</Text>}

          {/* USERNAME */}
          <View style={styles.inputWrapper}>
            <Ionicons name="person-outline" size={20} color={COLORS.primary} />
            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor={COLORS.placeholder}
              autoCapitalize="none"
              value={username}
              onChangeText={(text) => {
                setUsername(text);
                setErrors({ ...errors, username: undefined });
              }}
            />
          </View>
          {errors.username && (
            <Text style={styles.error}>{errors.username}</Text>
          )}

          {/* PASSWORD */}
          <View style={styles.inputWrapper}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color={COLORS.primary}
            />

            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={COLORS.placeholder}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setErrors({ ...errors, password: undefined });
              }}
            />

            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={22}
                color={COLORS.subText}
              />
            </TouchableOpacity>
          </View>
          {errors.password && (
            <Text style={styles.error}>{errors.password}</Text>
          )}

          {/* ROLE */}
          <View style={styles.roleRow}>
            <RoleButton
              label="Patient"
              active={role === "patient"}
              onPress={() => setRole("patient")}
            />
            <RoleButton
              label="Doctor"
              active={role === "doctor"}
              onPress={() => setRole("doctor")}
            />
          </View>

          {/* NEXT BUTTON */}
          <TouchableOpacity style={styles.loginBtn} onPress={handleNext}>
            <Text style={styles.loginText}>Next</Text>
          </TouchableOpacity>

          <Text style={styles.linkText}>
            Already have an account?{" "}
            <Text
              style={styles.link}
              onPress={() => router.replace("/login")}
            >
              Login
            </Text>
          </Text>

        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

function RoleButton({ label, active, onPress }: any) {
  return (
    <TouchableOpacity
      style={[styles.roleBtn, active && { backgroundColor: COLORS.primary }]}
      onPress={onPress}
    >
      <Text
        style={{
          color: active ? "#fff" : COLORS.primary,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 4,
  },

  subtitle: {
    color: COLORS.subText,
    marginBottom: 20,
  },

  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: COLORS.white,
    marginBottom: 10,
  },

  input: {
    flex: 1,
    marginLeft: 10,
    paddingVertical: 14,
  },

  error: {
    color: COLORS.error,
    marginBottom: 6,
  },

  roleRow: {
    flexDirection: "row",
    marginBottom: 20,
  },

  roleBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginHorizontal: 6,
  },

  loginBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 16,
  },

  loginText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },

  linkText: {
    textAlign: "center",
    color: COLORS.subText,
  },

  link: {
    color: COLORS.primary,
    fontWeight: "600",
  },
});
