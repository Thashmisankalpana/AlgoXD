import { useAuth } from "@/contexts/AuthContext";
import { apiGet } from "@/utils/api";
import { Picker } from "@react-native-picker/picker";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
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

type Status = "OK" | "EARLY" | "BAD";

type FieldData = {
  value: string;
  unit: string;
};

type ReportValues = Record<string, FieldData>;

const BIOMARKER_ORDER = [
  "urine_creatinine",
  "total_cholesterol",
  "serum_creatinine",
  "urine_malb_ratio",
  "urine_microalbumin",
];

const UNIT_OPTIONS: Record<string, string[]> = {
  urine_creatinine: ["mg/dL", "mmol/L"],
  total_cholesterol: ["mg/dL", "mmol/L"],
  serum_creatinine: ["mg/dL", "µmol/L"],
  urine_malb_ratio: ["mg/g", "mg/mmol"],
  urine_microalbumin: ["mg/L"],
};

export default function InfoReport() {
  const { user } = useAuth();
  const router = useRouter();

  const [loadingUser, setLoadingUser] = useState(true);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");

  const [fieldStatus, setFieldStatus] = useState<Record<string, Status>>({});

  const [formValues, setFormValues] = useState<ReportValues>(
    Object.fromEntries(
      BIOMARKER_ORDER.map((key) => [
        key,
        { value: "", unit: UNIT_OPTIONS[key][0] },
      ])
    )
  );

  useEffect(() => {
    if (user === undefined) return;
    setLoadingUser(false);
    if (!user) router.replace("/login");
  }, [user]);

  /* ---------- VALIDATION ---------- */

  const evaluateValue = (key: string, value: number, unit: string): Status => {
    switch (key) {
      case "serum_creatinine":
        if (unit === "mg/dL") return value >= 0.5 && value <= 1.2 ? "OK" : "BAD";
        if (unit === "µmol/L") return value >= 45 && value <= 110 ? "OK" : "BAD";
        return "OK";

      case "urine_creatinine":
        if (unit === "mg/dL") return value >= 20 && value <= 275 ? "OK" : "BAD";
        if (unit === "mmol/L") return value >= 1.8 && value <= 24 ? "OK" : "BAD";
        return "OK";

      case "total_cholesterol":
        if (unit === "mg/dL") return value < 200 ? "OK" : "BAD";
        if (unit === "mmol/L") return value < 5.2 ? "OK" : "BAD";
        return "OK";

      case "urine_malb_ratio":
        if (value < 30) return "OK";
        if (value <= 300) return "EARLY";
        return "BAD";

      case "urine_microalbumin":
        if (value < 30) return "OK";
        if (value <= 300) return "EARLY";
        return "BAD";

      default:
        return "OK";
    }
  };

  /* ---------- VALUE CHANGE ---------- */

  const onChangeValue = (key: string, value: string) => {
    const numeric = Number(value);
    const unit = formValues[key].unit;

    setFormValues((prev) => ({
      ...prev,
      [key]: { ...prev[key], value },
    }));

    if (!isNaN(numeric)) {
      const status = evaluateValue(key, numeric, unit);
      setFieldStatus((prev) => ({ ...prev, [key]: status }));
    }

    if (error) setError("");
  };

  const onChangeUnit = (key: string, unit: string) => {
    setFormValues((prev) => ({
      ...prev,
      [key]: { ...prev[key], unit },
    }));

    const numeric = Number(formValues[key].value);
    if (!isNaN(numeric)) {
      const status = evaluateValue(key, numeric, unit);
      setFieldStatus((prev) => ({ ...prev, [key]: status }));
    }
  };

  /* ---------- SUBMIT ---------- */

  const onSubmit = async () => {
    const hasEmpty = BIOMARKER_ORDER.some(
      (key) => !formValues[key].value.trim()
    );

    if (hasEmpty) {
      setError("Please fill all fields.");
      return;
    }

    try {
      setReviewing(true);

      const res = await apiGet(`/patient/report/can-submit/${user?.nic}`);

      if (!res?.accepted) {
        Alert.alert("Pending", "Doctor not accepted yet");
        return;
      }

      router.push({
        pathname: "/patient/infoReportReview",
        params: {
          values: JSON.stringify(formValues),
          licenseNo: res.license_no,
        },
      });
    } catch {
      Alert.alert("Error", "Submission failed");
    } finally {
      setReviewing(false);
    }
  };

  if (loadingUser) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!user) return null;

  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.container}>
            <Text style={styles.title}>Enter Report Details</Text>

            <Text style={styles.instructionText}>
              Bring the lab report and enter the values here.
            </Text>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {BIOMARKER_ORDER.map((key) => {
              const data = formValues[key];
              const status = fieldStatus[key];
              const units = UNIT_OPTIONS[key];

              return (
                <View key={key} style={styles.card}>
                  <Text style={styles.label}>
                    {key.replace(/_/g, " ").toUpperCase()}
                  </Text>

                  <View style={styles.inputRow}>
                    <TextInput
                      style={[
                        styles.input,
                        status === "BAD" && styles.badBorder,
                        status === "EARLY" && styles.earlyBorder,
                      ]}
                      keyboardType="numeric"
                      value={data.value}
                      onChangeText={(t) => onChangeValue(key, t)}
                    />

                    <View style={styles.unitPicker}>
                      <Picker
                        selectedValue={data.unit}
                        onValueChange={(u: string) => onChangeUnit(key, u)}
                      >
                        {units.map((u) => (
                          <Picker.Item key={u} label={u} value={u} />
                        ))}
                      </Picker>
                    </View>
                  </View>

                  {status === "BAD" && (
                    <Text style={styles.badText}>
                      Value outside safe range
                    </Text>
                  )}

                  {status === "EARLY" && (
                    <Text style={styles.earlyText}>Early warning range</Text>
                  )}
                </View>
              );
            })}

            <TouchableOpacity
              style={styles.reviewBtn}
              onPress={onSubmit}
              disabled={reviewing}
            >
              <Text style={styles.reviewText}>
                {reviewing ? "Submitting..." : "Review Report"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

/* ---------- STYLES ---------- */

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20 },
  scrollContent: { paddingBottom: 120 },

  title: { fontSize: 22, fontWeight: "700", marginTop: 10 },

  errorText: {
    color: "#e74c3c",
    textAlign: "center",
    marginVertical: 10,
    fontWeight: "600",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    elevation: 6,
  },

  label: { fontSize: 13, fontWeight: "600", marginBottom: 6 },

  inputRow: { flexDirection: "row", alignItems: "center" },

  input: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderColor: "#31a6d0",
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: "#f9fdff",
  },

  unitPicker: {
    width: 130,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: "#31a6d0",
    borderRadius: 12,
  },

  instructionText: {
    color: "#ff3b30",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 18,
  },

  badBorder: { borderColor: "#e74c3c" },
  earlyBorder: { borderColor: "#f39c12" },

  badText: {
    color: "#e74c3c",
    fontSize: 12,
    marginTop: 6,
    fontWeight: "600",
  },

  earlyText: {
    color: "#f39c12",
    fontSize: 12,
    marginTop: 6,
    fontWeight: "600",
  },

  reviewBtn: {
    backgroundColor: "#31a6d0",
    padding: 16,
    borderRadius: 30,
    alignItems: "center",
    marginVertical: 30,
  },

  reviewText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
