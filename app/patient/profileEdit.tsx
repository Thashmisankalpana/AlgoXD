import { useAuth } from "@/contexts/AuthContext";
import { apiPut } from "@/utils/api";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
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

/* COLORS */
const COLORS = {
  primary: "#31A6D1",
  border: "#CFEAF6",
  white: "#FFFFFF",
  error: "#EF4444",
};

export default function EditPatientProfile() {
  const { user, patientProfile, setPatientProfile } = useAuth();

  if (!user || !patientProfile) return null;

  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const [form, setForm] = useState({
    contact: patientProfile.contact ?? "",
    age: String(patientProfile.age),
    height: String(patientProfile.height),
    weight: String(patientProfile.weight),
  });

  const [errors, setErrors] = useState<any>({});

  /* VALIDATION */
  const validate = () => {
    const e: any = {};

    if (!/^[0-9]{10}$/.test(form.contact))
      e.contact = "Contact must be exactly 10 digits";

    const age = Number(form.age);
    if (!/^[0-9]+$/.test(form.age))
      e.age = "Age must be numbers only";
    else if (age < 1 || age > 120)
      e.age = "Age must be between 1 - 120";

    const height = Number(form.height);
    if (!/^[0-9]+$/.test(form.height))
      e.height = "Height must be numbers only";
    else if (height < 50 || height > 250)
      e.height = "Height must be between 50 - 250 cm";

    const weight = Number(form.weight);
    if (!/^[0-9]+$/.test(form.weight))
      e.weight = "Weight must be numbers only";
    else if (weight < 10 || weight > 300)
      e.weight = "Weight must be between 10 - 300 kg";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /* SAVE */
  const onSave = async () => {
    if (loading) return;

    setServerError("");

    if (!validate()) return;

    try {
      setLoading(true);

      await apiPut(`/patients/profile/${user.user_id}`, {
        contact: form.contact,
        age: Number(form.age),
        height: Number(form.height),
        weight: Number(form.weight),
      });

      setPatientProfile({
        ...patientProfile,
        contact: form.contact,
        age: Number(form.age),
        height: Number(form.height),
        weight: Number(form.weight),
      });

      Alert.alert("Success", "Profile updated successfully", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      setServerError("Failed to update profile");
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
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>Edit Profile</Text>

          {serverError ? (
            <Text style={styles.serverError}>{serverError}</Text>
          ) : null}

          <Input
            icon="call-outline"
            placeholder="Contact"
            value={form.contact}
            error={errors.contact}
            keyboardType="phone-pad"
            onChange={(t) => {
              setForm({ ...form, contact: t });
              setErrors({ ...errors, contact: undefined });
            }}
          />

          <Input
            icon="calendar-outline"
            placeholder="Age"
            value={form.age}
            error={errors.age}
            keyboardType="numeric"
            onChange={(t) => {
              setForm({ ...form, age: t });
              setErrors({ ...errors, age: undefined });
            }}
          />

          <Input
            icon="resize-outline"
            placeholder="Height (cm)"
            value={form.height}
            error={errors.height}
            keyboardType="numeric"
            onChange={(t) => {
              setForm({ ...form, height: t });
              setErrors({ ...errors, height: undefined });
            }}
          />

          <Input
            icon="fitness-outline"
            placeholder="Weight (kg)"
            value={form.weight}
            error={errors.weight}
            keyboardType="numeric"
            onChange={(t) => {
              setForm({ ...form, weight: t });
              setErrors({ ...errors, weight: undefined });
            }}
          />

          <TouchableOpacity
            style={[styles.saveBtn, loading && { opacity: 0.7 }]}
            onPress={onSave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

/* INPUT COMPONENT */
const Input = ({
  icon,
  placeholder,
  value,
  onChange,
  error,
  keyboardType = "default",
}: {
  icon: any;
  placeholder: string;
  value: string;
  onChange: (t: string) => void;
  error?: string;
  keyboardType?: any;
}) => (
  <View>
    <View style={[styles.inputWrapper, error && styles.inputError]}>
      <Ionicons name={icon} size={20} color={COLORS.primary} />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        value={value}
        keyboardType={keyboardType}
        onChangeText={onChange}
      />
    </View>

    {error && <Text style={styles.errorText}>{error}</Text>}
  </View>
);

/* STYLES */
const styles = StyleSheet.create({
  container: { padding: 24 },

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

  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
  },

  saveText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
