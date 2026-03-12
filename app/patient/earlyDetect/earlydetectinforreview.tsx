import { useAuth } from "@/contexts/AuthContext";
import { apiGet, apiPost } from "@/utils/api";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/* ---------------- BIOMARKER MAP ---------------- */
const BIOMARKER_MAP: Record<string, number> = {
  urine_creatinine: 1,
  total_cholesterol: 2,
  egfr: 3,
  serum_creatinine: 4,
  urine_malb_ratio: 5,
  urine_microalbumin: 6,
};

type ReportValues = Record<string, any>;

export default function EarlyDetectInfoReview() {
  const { user } = useAuth();
  const router = useRouter();

  const { values, licenseNo } = useLocalSearchParams<{
    values?: string;
    licenseNo?: string;
  }>();

  const [loading, setLoading] = useState(false);

  if (!user || !values || !licenseNo) {
    return <Text>Invalid data</Text>;
  }

  const parsedValues: ReportValues = JSON.parse(values);

  /* ---------------- SEND REPORT ---------------- */
  const onSend = async () => {
    try {
      if (loading) return;

      setLoading(true);

      // Check if patient can submit
      const check = await apiGet(`/early-detect/can-submit/${user.nic}`);

      if (!check?.can_submit) {
        Alert.alert(
          "Cannot Submit",
          check?.reason || "Doctor has not accepted request yet",
          [
            {
              text: "OK",
              onPress: () => router.replace("/patient/Dashboard"),
            },
          ]
        );
        return;
      }

      // Convert biomarkers
      const biomarkers = Object.entries(parsedValues)
        .map(([key, data]: any) => ({
          biomarker_type_id: BIOMARKER_MAP[key],
          value: typeof data === "object" ? Number(data.value) : Number(data),
        }))
        .filter(
          (item) =>
            item.biomarker_type_id !== undefined && !isNaN(item.value)
        );

      if (biomarkers.length === 0) {
        Alert.alert("Error", "Invalid biomarker values.");
        return;
      }

      // Send to backend
      await apiPost("/early-detect/create", {
        nic: user.nic,
        license_no: licenseNo,
        biomarkers: biomarkers,
      });

      Alert.alert(
        "Success",
        "Early detection report submitted successfully",
        [
          {
            text: "OK",
            onPress: () => router.replace("/patient/Dashboard"),
          },
        ]
      );
    } catch (error: any) {
      console.log("Submission Error:", error?.response?.data);

      const backendMessage =
        error?.response?.data?.detail ||
        "Failed to submit early detection report";

      Alert.alert("Error", backendMessage);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- EDIT ---------------- */
  const onEdit = () => {
    router.replace({
      pathname: "/patient/earlyDetect/earlyDetect",
      params: {
        values: JSON.stringify(parsedValues),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require("../../../assets/images/bg-image.png")}
        style={styles.bg}
        resizeMode="cover"
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.title}>Early Detection – Review</Text>

          {Object.entries(parsedValues).map(([k, v]: any) => (
            <View key={k} style={styles.row}>
              <Text style={styles.label}>
                {k
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l: string) => l.toUpperCase())}
              </Text>

              <Text style={styles.value}>
                {typeof v === "object" ? `${v.value} ${v.unit}` : v}
              </Text>
            </View>
          ))}

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={onEdit}
              disabled={loading}
            >
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.sendBtn, loading && { opacity: 0.6 }]}
              onPress={onSend}
              disabled={loading}
            >
              <Text style={styles.sendText}>
                {loading ? "Sending..." : "Send"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fff",
  },

  bg: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 140,
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    marginTop: 10,
    marginBottom: 20,
  },

  row: {
    backgroundColor: "rgba(247, 251, 253, 0.95)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },

  label: {
    fontWeight: "700",
    marginBottom: 4,
  },

  value: {
    color: "#555",
  },

  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 30,
  },

  editBtn: {
    borderWidth: 1,
    borderColor: "#3ba8d4",
    padding: 14,
    borderRadius: 22,
    width: "45%",
    alignItems: "center",
  },

  editText: {
    color: "#3ba8d4",
    fontWeight: "700",
  },

  sendBtn: {
    backgroundColor: "#3ba8d4",
    padding: 14,
    borderRadius: 22,
    width: "45%",
    alignItems: "center",
  },

  sendText: {
    color: "#fff",
    fontWeight: "700",
  },
});
