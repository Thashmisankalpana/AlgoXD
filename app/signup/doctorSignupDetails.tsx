import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiPost } from "../../utils/api";

const COLORS = {
  primary: "#31A6D1",
  border: "#CFEAF6",
  white: "#FFFFFF",
  error: "#EF4444",
};

export default function DoctorSignupDetails() {
  const router = useRouter();
  const { email, username, password, role } = useLocalSearchParams();

  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const [form, setForm] = useState({
    fname: "",
    lname: "",
    contact: "",
    license_no: "",
    specialization: "",
    hospital: "",
    experience: "",
  });

  const [errors, setErrors] = useState<any>({});

  const placeholders: Record<string, string> = {
    fname: "First Name",
    lname: "Last Name",
    contact: "Contact Number",
    license_no: "Medical License Number",
    specialization: "Specialization",
    hospital: "Hospital / Clinic",
    experience: "Years of Experience",
  };

  /* ================= VALIDATION ================= */

  const validate = () => {
    const e: any = {};

    if (!form.fname.trim()) e.fname = "First name is required";
    if (!form.lname.trim()) e.lname = "Last name is required";

    if (!/^[0-9]{10}$/.test(form.contact))
      e.contact = "Contact must be exactly 10 digits";

    if (!form.license_no.trim())
      e.license_no = "License number is required";

    if (!form.specialization.trim())
      e.specialization = "Specialization is required";

    if (!form.hospital.trim())
      e.hospital = "Hospital is required";

    if (!/^[0-9]+$/.test(form.experience))
      e.experience = "Experience must be numeric";

    setErrors(e);

    return Object.keys(e).length === 0;
  };

  /* ================= SIGNUP ================= */

  const handleSignup = async () => {
    if (loading) return;

    setServerError("");

    if (!validate()) return;

    setLoading(true);

    try {
      await apiPost("/auth/signup", {
        fname: form.fname,
        lname: form.lname,
        username,
        email,
        contact: form.contact,
        password,
        role: role || "doctor",
        license_no: form.license_no,
        specialization: form.specialization,
        hospital: form.hospital,
        experience: Number(form.experience),
      });

      /* ===== VERIFY CONFIRMATION ===== */

      Alert.alert(
        "Signup Successful",
        "Verification code has been sent to your email.\nDo you want to verify now?",
        [
          {
            text: "Later",
            style: "cancel",
            onPress: () => router.replace("/login"),
          },
          {
            text: "Verify Now",
            onPress: () =>
              router.replace({
                pathname: "/signup/signupverify",
                params: { email },
              }),
          },
        ]
      );

    } catch (e: any) {

      console.log("Signup error:", e);

      const detail = e?.detail;

      if (detail === "USER_ALREADY_EXISTS") {
        setServerError("Email or username already exists.");
      }
      else if (detail === "EMAIL_ALREADY_EXISTS") {
        setServerError("This email already has an account.");
      }
      else if (detail === "USERNAME_ALREADY_EXISTS") {
        setServerError("Username already taken.");
      }
      else {
        setServerError(detail || "Signup failed. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  };

  /* ================= UI ================= */

  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24 }}>

          <Text style={styles.title}>Doctor Details</Text>

          {serverError ? (
            <Text style={styles.serverError}>{serverError}</Text>
          ) : null}

          {Object.keys(form).map((key) => (
            <View key={key}>

              <View
                style={[
                  styles.inputWrapper,
                  errors[key] && styles.inputError,
                ]}
              >
                <Ionicons
                  name="create-outline"
                  size={20}
                  color={COLORS.primary}
                />

                <TextInput
                  style={styles.input}
                  placeholder={placeholders[key]}
                  placeholderTextColor="#999"
                  keyboardType={
                    key === "experience"
                      ? "numeric"
                      : key === "contact"
                      ? "phone-pad"
                      : "default"
                  }
                  value={(form as any)[key]}
                  onChangeText={(t) => {
                    setForm({ ...form, [key]: t });
                    setErrors({ ...errors, [key]: undefined });
                    setServerError("");
                  }}
                />
              </View>

              {errors[key] && (
                <Text style={styles.errorText}>
                  {errors[key]}
                </Text>
              )}

            </View>
          ))}

          <TouchableOpacity
            style={[
              styles.submitBtn,
              loading && { opacity: 0.7 },
            ]}
            onPress={handleSignup}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>
                Create Account
              </Text>
            )}
          </TouchableOpacity>

        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({

  title: {
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 20,
  },

  serverError: {
    color: COLORS.error,
    marginBottom: 10,
    textAlign: "center",
    fontWeight: "600",
  },

  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 6,
    backgroundColor: COLORS.white,
  },

  inputError: {
    borderColor: COLORS.error,
  },

  input: {
    flex: 1,
    marginLeft: 10,
    paddingVertical: 14,
  },

  errorText: {
    color: COLORS.error,
    marginBottom: 10,
    fontSize: 13,
  },

  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
  },

  submitText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },

});