import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import {
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type HelpItem = {
  title: string;
  test: string;
  unit: string;
  range: string;
  example: string;
};

const REPORT_HELP: Record<string, HelpItem> = {
  serum_creatinine: {
    title: "In Serum Creatinine Test Report",
    test: "Serum Creatinine",
    unit: "mg/dL",
    range: "0.70 – 1.30",
    example: "0.97",
  },

  urine_creatinine: {
    title: "In Urine Test Report",
    test: "Urine Creatinine",
    unit: "mg/dL",
    range: "20 – 320",
    example: "110",
  },

  total_cholesterol: {
    title: "In Lipid Profile Report",
    test: "Total Cholesterol",
    unit: "mg/dL",
    range: "< 200",
    example: "180",
  },

  egfr: {
    title: "In Kidney Function Report",
    test: "eGFR",
    unit: "mL/min/1.73m²",
    range: "> 90",
    example: "95",
  },

  urine_malb_ratio: {
    title: "In Urine Albumin Report",
    test: "Urine Albumin-Creatinine Ratio",
    unit: "mg/g",
    range: "< 30",
    example: "18",
  },

  urine_microalbumin: {
    title: "In Urine Microalbumin Test",
    test: "Urine Microalbumin",
    unit: "mg/L",
    range: "< 30",
    example: "12",
  },
};

const reportHelp = () => {
  const router = useRouter();
  const { test } = useLocalSearchParams<{ test?: string }>();

  const data =
    (test && REPORT_HELP[test]) ||
    REPORT_HELP["serum_creatinine"]; // fallback

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require("../../assets/images/bg-image.png")}
        style={styles.bg}
        resizeMode="cover"
      >
        <View style={styles.container}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>
              ‹- Where to find this on your report
            </Text>
          </TouchableOpacity>

          <View style={styles.card}>
            <Text style={styles.header}>{data.title}</Text>

            <View style={styles.tableHeader}>
              <Text style={styles.col}>Test</Text>
              <Text style={styles.col}>Result</Text>
              <Text style={styles.col}>Unit</Text>
              <Text style={styles.col}>Ref.Range</Text>
            </View>

            <View style={styles.tableRow}>
              <Text style={styles.col}>{data.test}</Text>

              <View style={styles.resultBadge}>
                <Text style={styles.resultText}>{data.example}</Text>
              </View>

              <Text style={styles.col}>{data.unit}</Text>
              <Text style={styles.col}>{data.range}</Text>
            </View>
          </View>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
};

export default reportHelp;

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fff",
  },

  bg: {
    flex: 1,
  },

  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },

  back: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 20,
  },

  card: {
    backgroundColor: "rgba(234, 246, 251, 0.95)",
    borderRadius: 18,
    padding: 16,
  },

  header: {
    color: "#3ba8d4",
    fontWeight: "700",
    marginBottom: 16,
  },

  tableHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  col: {
    width: "22%",
    fontSize: 12,
  },

  resultBadge: {
    backgroundColor: "#f46a6a",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },

  resultText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },
});
