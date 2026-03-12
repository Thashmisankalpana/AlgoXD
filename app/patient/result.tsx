import { useAuth } from "@/contexts/AuthContext";
import Header from "@/layouts/header";
import { apiGet } from "@/utils/api";
import { router } from "expo-router";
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

/* COLORS PER BIOMARKER TYPE */
const BIOMARKER_COLORS: Record<string, string> = {
  "1": "#ff7f0e",
  "2": "#9467bd",
  "3": "#1f77b4",
  "4": "#d62728",
  "5": "#2ca02c",
  "6": "#8c564b",
};

export default function Results() {
  const { user } = useAuth();

  const [latest, setLatest] = useState<any>(null);
  const [biomarkers, setBiomarkers] = useState<any>({});
  const [history, setHistory] = useState<any[]>([]);
  const [riskTrend, setRiskTrend] = useState<number[]>([]);
  const [selectedPoint, setSelectedPoint] = useState<any>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.replace("/login");
      return;
    }

    const userId = (user as any).user_id ?? (user as any).id;
    load(userId);
  }, [user]);

  const load = async (userId: number) => {
    try {
      setLoading(true);

      const l = await apiGet(`/results/latest/user/${userId}`);
      const b = await apiGet(`/results/biomarker-trends/user/${userId}`);
      const h = await apiGet(`/results/biomarker-history/user/${userId}`);
      const r = await apiGet(`/results/risk-trend/user/${userId}`);

      setLatest(l);
      setBiomarkers(b || {});
      setHistory(h || []);
      setRiskTrend(r || []);
      setError(null);
    } catch (e: any) {
      setError(e?.detail || "No results available");
    } finally {
      setLoading(false);
    }
  };

  const biomarkerKeys = Object.keys(biomarkers);

  const biomarkerDatasets = biomarkerKeys.map((key: string) => ({
    data: biomarkers[key].values,
    color: () => BIOMARKER_COLORS[key],
    strokeWidth: 2,
  }));

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require("../../assets/images/bg-image.png")}
        style={styles.background}
        resizeMode="cover"
      >
        <View style={styles.container}>
          <Header leftText="Results" SubText="Your kidney health overview" />

          {loading && (
            <View style={styles.centerBox}>
              <Text style={styles.centerText}>Loading results...</Text>
            </View>
          )}

          {!loading && error && (
            <View style={styles.centerBox}>
              <Text style={styles.centerText}>{error}</Text>
            </View>
          )}

          {!loading && !error && (
            <ScrollView contentContainerStyle={{ paddingBottom: 80 }}>
              {/* LATEST RESULT */}
              {latest && (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Latest Result</Text>

                  <Text style={styles.score}>{latest.score}/100</Text>
                  <Text>Risk Level: {latest.risk_level}</Text>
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
                      <Text style={styles.noteTitle}>Doctor Note</Text>
                      <Text>{n}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* BIOMARKER TRENDS */}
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
                    onDataPointClick={(data) =>
                      setSelectedPoint({
                        value: data.value,
                        index: data.index + 1,
                      })
                    }
                  />

                  {selectedPoint && (
                    <View style={styles.pointBox}>
                      <Text style={styles.pointText}>
                        Data Point {selectedPoint.index}: {selectedPoint.value}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* RISK TREND */}
              {riskTrend.length > 0 && (
                <View style={styles.chartCard}>
                  <Text style={styles.section}>
                    Composite Risk Score Trend
                  </Text>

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

              {/* OLD RESULTS */}
              {history.map((item: any, idx: number) => (
                <View key={idx} style={styles.card}>
                  <Text style={styles.cardTitle}>Published Old Result</Text>

                  <Text style={styles.score}>{item.risk_score}/100</Text>
                  <Text>Date: {item.date}</Text>

                  <View style={{ marginTop: 10 }}>
                    {Object.keys(item.biomarkers).map((key: string) => {
                      const values = item.biomarkers[key].values;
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
                            {item.biomarkers[key].name}: {latestValue}{" "}
                            {item.biomarkers[key].unit}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  {item.notes?.map((n: string, i: number) => (
                    <View key={i} style={styles.noteBox}>
                      <Text style={styles.noteTitle}>Doctor Note</Text>
                      <Text>{n}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}

/* STYLES */

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  background: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },

  centerBox: { flex: 1, justifyContent: "center", alignItems: "center" },
  centerText: { fontSize: 16, fontWeight: "600", color: "#555" },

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
    marginVertical: 8,
  },

  chartCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
    elevation: 6,
  },

  section: { fontSize: 16, fontWeight: "700", marginBottom: 10 },

  row: { flexDirection: "row", marginBottom: 4 },

  dot: {
    width: 10,
    height: 10,
    marginRight: 8,
    marginTop: 6,
    borderRadius: 3,
  },

  noteBox: {
    backgroundColor: "#f1f6ff",
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
    borderLeftWidth: 4,
    borderLeftColor: "#31a6d0",
  },

  noteTitle: {
    fontWeight: "700",
    marginBottom: 4,
    color: "#31a6d0",
  },

  pointBox: {
    marginTop: 10,
    backgroundColor: "#eef6ff",
    padding: 8,
    borderRadius: 8,
  },

  pointText: { fontWeight: "600" },
});

const chartConfig = {
  backgroundGradientFrom: "#fff",
  backgroundGradientTo: "#fff",
  decimalPlaces: 0,
  color: () => "#31a6d0",
  labelColor: () => "#333",
};
