import { useAuth } from "@/contexts/AuthContext";
import Header from "@/layouts/header";
import { apiGet } from "@/utils/api";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function EarlyDetectionResult() {
  const { user } = useAuth();

  const [results, setResults] = useState<any[]>([]);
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

      const res = await apiGet(`/early-detect/result/user/${userId}`);

      setResults(res || []);
      setError(null);
    } catch (e: any) {
      setError(e?.detail || "No early detection results available");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const d = new Date(dateString);
    return d.toLocaleString();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ImageBackground
        source={require("../../../assets/images/bg-image.png")}
        style={styles.background}
        resizeMode="cover"
      >
        <View style={styles.container}>
          <Header
            leftText="Early Detection"
            SubText="Kidney condition screening"
          />

          {/* LOADING */}
          {loading && (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#1d3557" />
              <Text style={styles.centerText}>Loading results...</Text>
            </View>
          )}

          {/* ERROR */}
          {!loading && error && (
            <View style={styles.centerBox}>
              <Text style={styles.centerText}>{error}</Text>
            </View>
          )}

          {/* NO RESULTS */}
          {!loading && !error && results.length === 0 && (
            <View style={styles.centerBox}>
              <Text style={styles.centerText}>
                No published early detection results yet.
              </Text>
            </View>
          )}

          {/* RESULTS */}
          {!loading && !error && results.length > 0 && (
            <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
              {results.map((item, index) => {
                const resultValue = item.Result ?? item.result;
                const publishedValue = item.Published ?? item.published;
                const analysisDate =
                  item.Analysis_Date ?? item.analysis_date;

                const isCKD =
                  resultValue?.toString().toLowerCase() === "ckd";

                return (
                  <View key={index} style={styles.card}>
                    <Text style={styles.cardTitle}>
                      Early Detection Result
                    </Text>

                    <Text
                      style={[
                        styles.result,
                        { color: isCKD ? "#e63946" : "#2ca02c" },
                      ]}
                    >
                      {resultValue}
                    </Text>

                    <Text style={styles.text}>
                      Analysis Date: {formatDate(analysisDate)}
                    </Text>

                    <Text style={styles.text}>
                      Status: {publishedValue ? "Published" : "Pending"}
                    </Text>

                    {/* DOCTOR NOTES */}

                    {item.notes && item.notes.length > 0 && (
                      <View style={{ marginTop: 10 }}>
                        <Text style={{ fontWeight: "700", marginBottom: 4 }}>
                          Doctor Notes:
                        </Text>

                        {item.notes.map((note: string, i: number) => (
                          <Text key={i} style={styles.text}>
                            • {note}
                          </Text>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  safeArea: { flex: 1 },

  background: { flex: 1 },

  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },

  centerBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  centerText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#555",
    marginTop: 10,
    textAlign: "center",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    elevation: 6,
  },

  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
    color: "#1d3557",
  },

  result: {
    fontSize: 30,
    fontWeight: "800",
    marginBottom: 8,
  },

  text: {
    fontSize: 14,
    marginBottom: 6,
    color: "#333",
  },
});
