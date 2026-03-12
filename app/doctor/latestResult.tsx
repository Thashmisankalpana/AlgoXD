import { apiGet } from "@/utils/api";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LatestResult() {
  const { pb_id } = useLocalSearchParams<{ pb_id?: string }>();

  const [data, setData] = useState<any>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  const sentRef = useRef(false);

  // LOAD RESULT
  useEffect(() => {
    if (!pb_id) return;

    apiGet(`/results/doctor/prediction-result/${pb_id}`)
      .then(setData)
      .catch(() => Alert.alert("Error", "Failed to load result"));
  }, [pb_id]);

  // AUTO REVERT IF EXIT WITHOUT SENDING
  useEffect(() => {
    return () => {
      if (!sentRef.current && pb_id) {
        fetch(
          `${process.env.EXPO_PUBLIC_API_URL}/doctor/revert-report/${pb_id}`,
          { method: "POST" }
        );
      }
    };
  }, [pb_id]);

  const sendToPatient = async () => {
    if (!note.trim()) {
      Alert.alert("Validation", "Please add a note before sending");
      return;
    }

    try {
      setSending(true);

      const res = await fetch(
        `${process.env.EXPO_PUBLIC_API_URL}/doctor/send-result/${pb_id}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note }),
        }
      );

      if (!res.ok) throw new Error();

      sentRef.current = true;

      Alert.alert("Success", "Result sent to patient", [
        {
          text: "OK",
          onPress: () => router.replace("/doctor/reportsSubmitted"),
        },
      ]);
    } catch {
      Alert.alert("Error", "Failed to send result");
    } finally {
      setSending(false);
    }
  };

  if (!data) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={{ textAlign: "center", marginTop: 40 }}>
          Loading results...
        </Text>
      </SafeAreaView>
    );
  }

  const { patient, biomarkers, result } = data;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Patient Information</Text>

        <View style={styles.card}>
          <Text>Name: {patient.Fname} {patient.Lname}</Text>
          <Text>Age: {patient.Age}</Text>
          <Text>Gender: {patient.Gender}</Text>
          <Text>Contact: {patient.Contact}</Text>
        </View>

        <Text style={styles.title}>Latest Submitted Biomarkers</Text>

        <View style={styles.card}>
          {biomarkers.map((b: any, i: number) => (
            <Text key={i}>
              {b.Name}: {b.Value} {b.Unit}
            </Text>
          ))}
        </View>

        <Text style={styles.title}>Latest Results</Text>

        <View style={styles.card}>
          <Text style={styles.score}>
            Composite CKD Risk Score:
            <Text style={{ color: "red" }}>
              {" "}
              {result.Progression_Score}/100
            </Text>
          </Text>

          <Text>Risk Level: {result.Risk_Level}</Text>
          <Text>Stage: {result.Stage_1_5}</Text>

          <Text>
            Healing Progress:{" "}
            {result.Early_Detection ? "Improving" : "Worsening"}
          </Text>

          <Text>Date: {result.Analysis_Date}</Text>
        </View>

        <TextInput
          style={styles.note}
          placeholder="Add note for patient..."
          value={note}
          onChangeText={setNote}
          multiline
        />

        <TouchableOpacity
          style={styles.sendBtn}
          onPress={sendToPatient}
          disabled={sending}
        >
          {sending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.sendText}>Send to Patient</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },

  container: { padding: 16 },

  title: {
    fontSize: 18,
    fontWeight: "700",
    marginVertical: 10,
  },

  card: {
    backgroundColor: "#e8f5fb",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },

  score: {
    fontSize: 16,
    fontWeight: "700",
  },

  note: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 12,
    padding: 12,
    minHeight: 80,
    marginTop: 10,
    backgroundColor: "#fff",
  },

  sendBtn: {
    backgroundColor: "#31a6d0",
    padding: 14,
    borderRadius: 12,
    marginTop: 20,
    alignItems: "center",
  },

  sendText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
