import { apiGet } from "@/utils/api";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function EarlyReportDetails() {
  const { peb_id } = useLocalSearchParams<{ peb_id?: string }>();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (!peb_id) return;

    apiGet(`/early-detect/submitted-report/${peb_id}`)
      .then(setData)
      .catch(() => setData(null));
  }, [peb_id]);

  if (!data) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.loading}>Loading early detection report...</Text>
      </SafeAreaView>
    );
  }

  const { patient, biomarkers } = data;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Patient Information</Text>

        <View style={styles.box}>
          <Text>Name: {patient.Fname} {patient.Lname}</Text>
          <Text>Age: {patient.Age}</Text>
          <Text>Gender: {patient.Gender}</Text>
          <Text>Contact: {patient.Contact}</Text>
          <Text>Status: {patient.Status}</Text>
        </View>

        <Text style={styles.title}>Submitted Biomarkers</Text>

        <View style={styles.box}>
          {biomarkers.map((b: any, i: number) => (
            <Text key={i} style={styles.item}>
              {b.Name}: {b.Value} {b.Unit}
            </Text>
          ))}
        </View>

        <TouchableOpacity
          style={styles.resultBtn}
          onPress={() =>
            router.push({
              pathname: "/doctor/earlyDetect/resultsSend",
              params: { peb_id },
            })
          }
        >
          <Text style={styles.resultText}>Get Early Detection Result</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },

  container: { padding: 16 },

  loading: {
    textAlign: "center",
    marginTop: 40,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
    marginTop: 14,
  },

  box: {
    backgroundColor: "#bfe4f2",
    borderRadius: 14,
    padding: 14,
  },

  item: {
    fontSize: 15,
    marginBottom: 6,
  },

  resultBtn: {
    backgroundColor: "#31a6d0",
    marginTop: 22,
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
  },

  resultText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});