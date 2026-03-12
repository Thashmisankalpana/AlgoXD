import { useAuth } from "@/contexts/AuthContext";
import { apiGet } from "@/utils/api";
import { Picker } from "@react-native-picker/picker";
import { useLocalSearchParams, useRouter } from "expo-router";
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
  "egfr",
  "serum_creatinine",
  "urine_malb_ratio",
  "urine_microalbumin",
];

const UNIT_OPTIONS: Record<string, string[]> = {
  urine_creatinine: ["mg/dL", "mmol/L"],
  total_cholesterol: ["mg/dL", "mmol/L"],
  egfr: ["mL/min/1.73m²"],
  serum_creatinine: ["mg/dL", "µmol/L"],
  urine_malb_ratio: ["mg/g", "mg/mmol"],
  urine_microalbumin: ["mg/L"],
};

export default function EarlyDetectReport() {
  const { user } = useAuth();
  const router = useRouter();
  const { values } = useLocalSearchParams<{ values?: string }>();

  const [loadingUser, setLoadingUser] = useState(true);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");
  const [fieldStatus, setFieldStatus] = useState<Record<string, Status>>({});

  const [formValues, setFormValues] = useState<ReportValues>(
    values
      ? JSON.parse(values)
      : Object.fromEntries(
        BIOMARKER_ORDER.map((key) => [
          key,
          { value: "", unit: UNIT_OPTIONS[key][0] },
        ])
      )
  );

  /* ---------------- AUTH GUARD ---------------- */

  useEffect(() => {
    if (user === undefined) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    setLoadingUser(false);
  }, [user]);

  /* ---------------- NORMAL RANGE TEXT ---------------- */

  const getNormalRangeText = (key: string) => {
    switch (key) {
      case "serum_creatinine":
        return "Normal range: 0.6 – 1.3 mg/dL";

      case "urine_creatinine":
        return "Normal range: 20 – 320 mg/dL";

      case "total_cholesterol":
        return "Desirable: < 200 mg/dL";

      case "egfr":
        return "Normal: 90+ | Early: 60–89 | Severe: < 60";

      case "urine_malb_ratio":
      case "urine_microalbumin":
        return "Normal: <30 | Early: 30–299 | Severe: 300+";

      default:
        return "";
    }
  };

  /* ---------------- VALIDATION ---------------- */

  const evaluateValue = (key: string, value: number, unit: string): Status => {
    switch (key) {
      case "serum_creatinine":
        if (unit === "µmol/L") {
          return value >= 45 && value <= 110 ? "OK" : "BAD";
        }

        if (unit === "mg/dL") {
          const converted = value * 88.4;
          return converted >= 45 && converted <= 110 ? "OK" : "BAD";
        }

        return "OK";

      case "urine_creatinine":
        if (unit === "mg/dL") {
          return value >= 20 && value <= 320 ? "OK" : "BAD";
        }

        if (unit === "mmol/L") {
          const converted = value * 11.3;
          return converted >= 20 && converted <= 320 ? "OK" : "BAD";
        }

        return "OK";

      case "total_cholesterol":
        if (unit === "mg/dL") {
          return value < 200 ? "OK" : "BAD";
        }

        if (unit === "mmol/L") {
          const converted = value * 38.67;
          return converted < 200 ? "OK" : "BAD";
        }

        return "OK";

      case "egfr":
        if (value >= 90) return "OK";
        if (value >= 60) return "EARLY";
        return "BAD";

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

  /* ---------------- VALUE CHANGE ---------------- */

  const onChangeValue = (key: string, value: string) => {
    const numeric = Number(value);
    const unit = formValues[key].unit;

    setFormValues((prev) => ({
      ...prev,
      [key]: { ...prev[key], value },
    }));

    if (!isNaN(numeric)) {
      const status = evaluateValue(key, numeric, unit);

      setFieldStatus((prev) => ({
        ...prev,
        [key]: status,
      }));
    }

    if (error) setError("");
  };

  const onChangeUnit = (key: string, unit: string) => {
    setFormValues((prev) => ({
      ...prev,
      [key]: { ...prev[key], unit },
    }));
  };

  /* ---------------- REVIEW ---------------- */

  const onReview = async () => {
    const hasEmpty = BIOMARKER_ORDER.some(
      (key) => !formValues[key].value.trim()
    );

    if (hasEmpty) {
      setError("Please fill all fields");
      return;
    }

    try {
      setReviewing(true);

      const res = await apiGet(`/early-detect/can-submit/${user?.nic}`);

      if (!res?.can_submit) {
        Alert.alert("Cannot Submit", res?.reason);
        return;
      }

      router.push({
        pathname: "/patient/earlyDetect/earlydetectinforreview",
        params: {
          values: JSON.stringify(formValues),
          licenseNo: res.license_no,
        },
      });
    } catch {
      Alert.alert("Error", "Unable to check doctor status");
    } finally {
      setReviewing(false);
    }
  };

  /* ---------------- LOADING ---------------- */

  if (loadingUser) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ImageBackground
      source={require("../../../assets/images/bg-image.png")}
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
                      Value outside safe range. {getNormalRangeText(key)}
                    </Text>
                  )}

                  {status === "EARLY" && (
                    <Text style={styles.earlyText}>
                      Early warning range. {getNormalRangeText(key)}
                    </Text>
                  )}
                </View>
              );
            })}

            <TouchableOpacity
              style={styles.reviewBtn}
              onPress={onReview}
              disabled={reviewing}
            >
              <Text style={styles.reviewText}>
                {reviewing ? "Checking..." : "Review Early Detection"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  safeArea: { flex: 1 },

  container: { flex: 1, paddingHorizontal: 20 },

  scrollContent: { paddingBottom: 140 },

  title: {
    fontSize: 22,
    fontWeight: "700",
    marginTop: 10,
    marginBottom: 6,
  },

  errorText: {
    color: "#e74c3c",
    textAlign: "center",
    marginBottom: 10,
    fontWeight: "600",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    elevation: 6,
  },

  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  instructionText: {
    color: "red",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 16,
  },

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

  badBorder: { borderColor: "#e74c3c" },
  earlyBorder: { borderColor: "#f39c12" },

  badText: { color: "#e74c3c", fontSize: 12, marginTop: 4 },
  earlyText: { color: "#f39c12", fontSize: 12, marginTop: 4 },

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