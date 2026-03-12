import { useAuth } from "@/contexts/AuthContext";
import Header from "@/layouts/header";
import { apiGet } from "@/utils/api";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Dimensions,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LineChart } from "react-native-chart-kit";
import { SafeAreaView } from "react-native-safe-area-context";

const screenWidth = Dimensions.get("window").width;

const BIOMARKER_COLORS: Record<string, string> = {
  "1": "#ff7f0e",
  "2": "#9467bd",
  "3": "#1f77b4",
  "4": "#d62728",
  "5": "#2ca02c",
  "6": "#8c564b",
};

export default function PatientReportDetails() {
  const { patientId } = useLocalSearchParams();
  const { user } = useAuth();

  const [patient, setPatient] = useState<any>(null);
  const [latest, setLatest] = useState<any>(null);
  const [biomarkers, setBiomarkers] = useState<any>({});
  const [history, setHistory] = useState<any[]>([]);
  const [riskTrend, setRiskTrend] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) return;
    load(Number(patientId));
  }, [patientId]);

  const load = async (id: number) => {
    try {
      setLoading(true);

      const data = await apiGet(
        `/doctor/patient/report/${user?.user_id}/${id}`
      );

      setPatient(data.patient);
      setLatest(data.latest_result);
      setBiomarkers(data.biomarkers || {});
      setHistory(data.history || []);
      setRiskTrend(data.risk_trend || []);
    } finally {
      setLoading(false);
    }
  };

  const biomarkerKeys = Object.keys(biomarkers);

  const biomarkerDatasets = biomarkerKeys.map((key: string) => ({
    data: biomarkers[key].values,
    color: () => BIOMARKER_COLORS[key] || "#000",
    strokeWidth: 2,
  }));

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <Text>Loading patient report...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require("../../assets/images/bg-image.png")}
        style={styles.background}
        resizeMode="cover"
      >
        <ScrollView contentContainerStyle={styles.container}>
          <Header leftText="Patient Report" SubText="Clinical overview" />

          {/* PATIENT INFO */}
          {patient && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Patient Information</Text>
              <Text>Name: {patient.Fname} {patient.Lname}</Text>
              <Text>Age: {patient.Age}</Text>
              <Text>Gender: {patient.Gender}</Text>
              <Text>Height: {patient.Height} cm</Text>
              <Text>Weight: {patient.Weight} kg</Text>
              <Text>Contact: {patient.Contact}</Text>
            </View>
          )}

          {/* LATEST RESULT */}
          {latest && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Latest Result</Text>
              <Text style={styles.score}>{latest.score}/100</Text>
              <Text>Risk Level: {latest.risk}</Text>
              <Text>Stage: {latest.stage}</Text>
              <Text>Date: {latest.date}</Text>

              <View style={{ marginTop: 10 }}>
                {biomarkerKeys.map((key: string) => {
                  const values = biomarkers[key].values;
                  const latestValue = values[values.length - 1];

                  return (
                    <View key={key} style={styles.row}>
                      <View
                        style={[
                          styles.dot,
                          { backgroundColor: BIOMARKER_COLORS[key] },
                        ]}
                      />
                      <Text>
                        {biomarkers[key].name}: {latestValue}{" "}
                        {biomarkers[key].unit}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {latest.notes?.map((n: string, i: number) => (
                <View key={i} style={styles.noteBox}>
                  <Text style={styles.noteText}>Doctor Note</Text>
                  <Text>{n}</Text>
                </View>
              ))}
            </View>
          )}

          {/* BIOMARKER TREND */}
          {biomarkerDatasets.length > 0 && (
            <View style={styles.chartCard}>
              <Text style={styles.section}>Biomarker Trends</Text>

              <LineChart
                data={{
                  labels: biomarkerDatasets[0].data.map(
                    (_: number, i: number) => `${i + 1}`
                  ),
                  datasets: biomarkerDatasets,
                }}
                width={screenWidth - 40}
                height={220}
                chartConfig={chartConfig}
                bezier
              />
            </View>
          )}

          {/* RISK TREND */}
          {riskTrend.length > 0 && (
            <View style={styles.chartCard}>
              <Text style={styles.section}>Composite Risk Score Trend</Text>

              <LineChart
                data={{
                  labels: riskTrend.map(
                    (_: number, i: number) => `${i + 1}`
                  ),
                  datasets: [
                    {
                      data: riskTrend,
                      strokeWidth: 3,
                      color: () => "#e63946",
                    },
                  ],
                }}
                width={screenWidth - 40}
                height={220}
                chartConfig={chartConfig}
                bezier
              />
            </View>
          )}

          {/* HISTORY */}
          {history.map((item: any, idx: number) => (
            <View key={idx} style={styles.card}>
              <Text style={styles.cardTitle}>Old Result</Text>

              <Text style={styles.score}>{item.score}/100</Text>

              <Text>Risk Level: {item.risk}</Text>
              <Text>Stage: {item.stage}</Text>
              <Text>Date: {item.date}</Text>

              <View style={{ marginTop: 10 }}>
                {item.biomarkers?.map((b: any, i: number) => {
                  const color =
                    BIOMARKER_COLORS[String(b.Biomarker_TypeID)] || "#444";

                  return (
                    <View key={i} style={styles.row}>
                      <View
                        style={[
                          styles.dot,
                          { backgroundColor: color },
                        ]}
                      />
                      <Text>
                        {b.Name}: {b.Value} {b.Unit}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {item.notes?.map((n: string, i: number) => (
                <View key={i} style={styles.noteBox}>
                  <Text style={styles.noteText}>Doctor Note</Text>
                  <Text>{n}</Text>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  background: { flex: 1 },

  container: { padding: 20 },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    elevation: 6,
  },

  cardTitle: { fontSize: 18, fontWeight: "700", marginBottom: 6 },

  score: {
    fontSize: 30,
    fontWeight: "800",
    color: "#e63946",
  },

  row: { flexDirection: "row", marginBottom: 4 },

  dot: {
    width: 10,
    height: 10,
    marginRight: 8,
    marginTop: 6,
    borderRadius: 3,
  },

  chartCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
    elevation: 6,
  },

  section: { fontSize: 16, fontWeight: "700", marginBottom: 10 },

  noteBox: {
    backgroundColor: "#f1f6ff",
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
    borderLeftWidth: 4,
    borderLeftColor: "#31a6d0",
  },

  noteText: {
    fontWeight: "700",
    marginBottom: 4,
    color: "#31a6d0",
  },
});

const chartConfig = {
  backgroundGradientFrom: "#fff",
  backgroundGradientTo: "#fff",
  decimalPlaces: 0,
  color: () => "#31a6d0",
  labelColor: () => "#333",
};
