import { useAuth } from "@/contexts/AuthContext";
import { apiPost } from "@/utils/api";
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

const BIOMARKER_MAP: Record<string, number> = {
  urine_creatinine: 1,
  total_cholesterol: 2,
  egfr: 3,
  serum_creatinine: 4,
  urine_malb_ratio: 5,
  urine_microalbumin: 6,
};

function convertValue(key: string, value: number, unit: string) {
  switch (key) {
    case "serum_creatinine":
      return unit === "mg/dL" ? value * 88.4 : value;

    case "total_cholesterol":
      return unit === "mmol/L" ? value * 38.67 : value;

    case "urine_creatinine":
      return unit === "mmol/L" ? value * 113.12 : value;

    case "urine_malb_ratio":
      return unit === "mg/mmol" ? value * 8.84 : value;

    default:
      return value;
  }
}

type BiomarkerValue = {
  value: string;
  unit: string;
};

type ReportValues = Record<string, BiomarkerValue>;

const InfoReportReview = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const { values, licenseNo } = useLocalSearchParams<{
    values?: string;
    licenseNo?: string;
  }>();

  if (!user || !values || !licenseNo) {
    return <Text>Invalid data</Text>;
  }

  const parsedValues: ReportValues = JSON.parse(values);

  const onSend = async () => {
    try {
      setLoading(true);

      const biomarkers = Object.entries(parsedValues).map(([key, data]) => ({
        biomarker_type_id: BIOMARKER_MAP[key],
        value: convertValue(key, Number(data.value), data.unit),
      }));

      await apiPost("/patient/report/create", {
        nic: user.nic,
        license_no: licenseNo,
        biomarkers,
      });

      Alert.alert("Success", "Report sent successfully", [
        {
          text: "OK",
          onPress: () => router.replace("/patient/Dashboard"),
        },
      ]);
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Failed to send report");
    } finally {
      setLoading(false);
    }
  };

  const onEdit = () => {
    router.replace({
      pathname: "/patient/infoReport",
      params: {
        values: JSON.stringify(parsedValues),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require("../../assets/images/bg-image.png")}
        style={styles.bg}
        resizeMode="cover"
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Submit Details Review</Text>

          {Object.entries(parsedValues).map(([k, v]) => (
            <View key={k} style={styles.row}>
              <Text style={styles.label}>{k.replace(/_/g, " ")}</Text>
              <Text style={styles.value}>
                {v.value} {v.unit}
              </Text>
            </View>
          ))}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.editBtn} onPress={onEdit}>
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
};

export default InfoReportReview;

/* STYLES */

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
