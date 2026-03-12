import { apiGet } from "@/utils/api";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ReportDetail() {
  const { pb_id } = useLocalSearchParams<{ pb_id?: string }>();
  const [data, setData] = useState<any>(null);

  // prevent duplicate revert calls
  const revertedRef = useRef(false);

  useEffect(() => {
    if (!pb_id) return;

    // load report
    apiGet(`/results/submitted-report/${pb_id}`).then(setData);

    // cleanup when leaving screen
    return () => {
      if (!revertedRef.current) {
        revertedRef.current = true;
        apiGet(`/results/revert-if-not-published/${pb_id}`);
      }
    };
  }, [pb_id]);

  if (!data) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={{ textAlign: "center", marginTop: 40 }}>
          Loading report...
        </Text>
      </SafeAreaView>
    );
  }

  const { patient, biomarkers } = data;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Patient Info */}
        <Text style={styles.title}>Patient Information</Text>

        <View style={styles.box}>
          <Text>Name: {patient.Fname} {patient.Lname}</Text>
          <Text>Age: {patient.Age}</Text>
          <Text>Gender: {patient.Gender}</Text>
          <Text>Contact: {patient.Contact}</Text>
        </View>

        {/* Biomarkers */}
        <Text style={styles.title}>Submitted Biomarkers</Text>

        <View style={styles.box}>
          {biomarkers.map((b: any, i: number) => (
            <Text key={i} style={styles.item}>
              {b.Name}: {b.Value} {b.Unit}
            </Text>
          ))}
        </View>

        {/* Get Result Button */}
        <TouchableOpacity
          style={styles.resultBtn}
          onPress={() =>
            router.push({
              pathname: "/doctor/latestResult",
              params: { pb_id },
            })
          }
        >
          <Text style={styles.resultText}>Get Result</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },

  container: {
    padding: 16,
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
    marginTop: 20,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },

  resultText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
