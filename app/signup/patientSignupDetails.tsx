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

/* COLORS */
const COLORS = {
  primary: "#31A6D1",
  border: "#CFEAF6",
  white: "#FFFFFF",
  error: "#EF4444",
};

export default function PatientSignupDetails() {
  const router = useRouter();
  const { email, username, password, role } = useLocalSearchParams();

  const [gender, setGender] = useState<"male" | "female">("male");
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const [form, setForm] = useState({
    fname: "",
    lname: "",
    contact: "",
    nic: "",
    age: "",
    height: "",
    weight: "",
  });

  const [errors, setErrors] = useState<any>({});

  const placeholders: Record<string, string> = {
    fname: "First Name",
    lname: "Last Name",
    contact: "Contact Number",
    nic: "NIC Number",
    age: "Age",
    height: "Height (cm)",
    weight: "Weight (kg)",
  };

  /* VALIDATION */

  const validate = () => {
    const e: any = {};

    if (!form.fname.trim()) e.fname = "First name is required";
    if (!form.lname.trim()) e.lname = "Last name is required";

    if (!/^[0-9]{10}$/.test(form.contact))
      e.contact = "Contact must be exactly 10 digits";

    if (!/^[a-zA-Z0-9]{12}$/.test(form.nic))
      e.nic = "NIC must be 12 letters/numbers";

    if (!/^[0-9]+$/.test(form.age))
      e.age = "Age must be numbers only";

    if (!/^[0-9]{1,4}$/.test(form.height))
      e.height = "Height must be up to 4 digits";

    if (!/^[0-9]{1,4}$/.test(form.weight))
      e.weight = "Weight must be up to 4 digits";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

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
        role,
        gender,
        nic: form.nic,
        age: Number(form.age),
        height: Number(form.height),
        weight: Number(form.weight),
      });

      Alert.alert(
        "Signup Successful",
        "Verification code has been sent to your email.\nDo you want to verify now?",
        [
          {
            text: "Cancel",
            style: "cancel",
            onPress: () => router.replace("/login"),
          },
          {
            text: "OK",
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

      if (detail === "EMAIL_ALREADY_EXISTS") {
        setServerError("This email already has an account.");
      } else if (detail === "USERNAME_ALREADY_EXISTS") {
        setServerError("Username already taken.");
      } else {
        setServerError(detail || "Signup failed. Please try again.");
      }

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
        <ScrollView contentContainerStyle={{ padding: 24 }}>
          <Text style={styles.title}>Patient Details</Text>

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
                    ["age", "height", "weight"].includes(key)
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

          {/* GENDER */}
          <View style={styles.genderRow}>
            {["male", "female"].map((g) => (
              <TouchableOpacity
                key={g}
                style={[
                  styles.genderBtn,
                  gender === g && styles.genderActive,
                ]}
                onPress={() =>
                  setGender(g as "male" | "female")
                }
              >
                <Text
                  style={{
                    color:
                      gender === g
                        ? "#fff"
                        : COLORS.primary,
                  }}
                >
                  {g.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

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

/* STYLES */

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
    borderColor: COLORS.primary,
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

  genderRow: {
    flexDirection: "row",
    marginVertical: 16,
  },

  genderBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginHorizontal: 6,
  },

  genderActive: {
    backgroundColor: COLORS.primary,
  },

  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },

  submitText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
