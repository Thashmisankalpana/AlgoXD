import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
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
import { useAuth } from "../contexts/AuthContext";
import { apiPost } from "../utils/api";

/* COLORS */
const COLORS = {
  primary: "#31a6d1",
  border: "#CFEAF6",
  subText: "#6B7280",
  placeholder: "#9CA3AF",
  white: "#FFFFFF",
  error: "#EF4444",
};

export default function Login() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (loading) return;

    if (!username.trim() || !password.trim()) {
      setError("Username and password required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await apiPost("/auth/login", {
        identifier: username.trim(),
        password,
      });

      console.log("LOGIN RESPONSE:", res);

      // SAVE USER TO CONTEXT
      login({
        user_id: res.user_id,
        username: res.username,
        fname: res.fname,
        lname: res.lname ?? "",
        role: res.role,
        nic: res.nic,
      });

      // ROUTE BASED ON ROLE
      if (res.role === "Patient") {
        router.replace("/patient/Dashboard");
      } else {
        router.replace("/doctor/Dashboard");
      }

    } catch (err: any) {
      const message =
        err?.detail ||
        err?.response?.data?.detail ||
        err?.message;

      console.log("LOGIN ERROR:", message);

      if (message === "USER_NOT_FOUND") {
        setError("You don’t have an account. Please sign up first.");
      }

      else if (message === "ACCOUNT_NOT_VERIFIED") {
        Alert.alert(
          "Verify your account",
          "Your account is not verified yet. Verify now?",
          [
            {
              text: "Cancel",
              style: "cancel",
              onPress: () =>
                setError("Please verify your account to continue"),
            },
            {
              text: "Verify",
              onPress: () =>
                router.replace({
                  pathname: "/loginVerifyEmail",
                  params: { email: username },
                }),
            },
          ]
        );
      }

      else if (message === "INVALID_CREDENTIALS") {
        setError("Invalid username or password");
      }

      else {
        setError("Login failed. Please try again.");
      }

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
        <ScrollView
          contentContainerStyle={{
            padding: 24,
            minHeight: height,
            justifyContent: "center",
          }}
        >

          {/* IMAGE */}
          <Image
            source={require("../assets/images/login.png")}
            resizeMode="contain"
            style={{
              width: width * 0.8,
              height: height * 0.35,
              alignSelf: "center",
              marginBottom: 20,
            }}
          />

          <Text style={styles.title}>Login</Text>
          <Text style={styles.subtitle}>
            Login to manage your health with ease.
          </Text>

          {/* USERNAME */}
          <View style={styles.inputWrapper}>
            <Ionicons name="person-outline" size={20} color={COLORS.primary} />

            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor={COLORS.placeholder}
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />
          </View>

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
              onChangeText={setPassword}
            />

            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={22}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>

          {/* FORGOT PASSWORD */}
          <TouchableOpacity
            onPress={() => router.push("/forgot/resetPassword")}
            disabled={loading}
            style={styles.forgotWrapper}
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </TouchableOpacity>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {/* LOGIN BUTTON */}
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.loginText}>
              {loading ? "Logging in..." : "Login"}
            </Text>
          </TouchableOpacity>

          <Text style={styles.linkText}>
            Don’t have an account?{" "}
            <Text
              style={styles.link}
              onPress={() => router.push("/signup")}
            >
              Sign up
            </Text>
          </Text>

        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

/* STYLES */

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
    paddingVertical: 6,
    backgroundColor: COLORS.white,
    marginBottom: 12,
  },

  input: {
    flex: 1,
    marginLeft: 10,
  },

  forgotWrapper: {
    alignSelf: "center",
    marginBottom: 10,
  },

  forgotText: {
    color: COLORS.primary,
    fontWeight: "600",
    fontSize: 13,
  },

  error: {
    color: COLORS.error,
    textAlign: "center",
    marginBottom: 10,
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
    marginBottom: 16,
    color: COLORS.subText,
  },

  link: {
    color: COLORS.primary,
    fontWeight: "600",
  },
});
