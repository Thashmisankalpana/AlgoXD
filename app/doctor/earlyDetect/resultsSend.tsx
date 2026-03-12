import { apiGet, apiPost } from "@/utils/api";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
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

export default function ResultsSend() {
  const { peb_id } = useLocalSearchParams<{ peb_id?: string }>();

  const [data, setData] = useState<any>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!peb_id) return;

    const load = async () => {
      try {
        const res = await apiGet(`/early-detect/result/${peb_id}`);
        setData(res);
      } catch (err: any) {
        Alert.alert("Error", err?.detail || "Failed to load result");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [peb_id]);

  const sendToPatient = async () => {
    if (!note.trim()) {
      Alert.alert("Validation", "Please add a note");
      return;
    }

    try {
      setSending(true);

      await apiPost(`/early-detect/send-result/${peb_id}`, {
        note,
      });

      Alert.alert("Success", "Result sent successfully", [
        {
          text: "OK",
          onPress: () =>
            router.replace("/doctor/earlyDetect/earlyDetectSubmit"),
        },
      ]);
    } catch (err: any) {
      Alert.alert("Error", err?.detail || "Failed to send result");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator size="large" style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (!data) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={{ textAlign: "center", marginTop: 40 }}>
          No data found
        </Text>
      </SafeAreaView>
    );
  }

  const { patient, biomarkers, result, notes } = data;

  const isPublished = result?.Published === 1;

  const formattedDate = result?.Analysis_Date
    ? new Date(result.Analysis_Date).toLocaleString()
    : "N/A";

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

        <Text style={styles.title}>Submitted Biomarkers</Text>

        <View style={styles.card}>
          {biomarkers.map((b: any, i: number) => (
            <View key={i} style={styles.row}>
              <Text>{b.Name}</Text>
              <Text>{b.Value} {b.Unit}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.title}>AI Prediction</Text>

        <View style={styles.card}>
          <Text style={styles.resultText}>
            {result?.Result || "Pending"}
          </Text>

          <Text>Analysis Date: {formattedDate}</Text>

          <Text>
            Status: {isPublished ? "Published" : "Not Sent"}
          </Text>
        </View>

        {notes?.length > 0 && (
          <>
            <Text style={styles.title}>Doctor Notes</Text>

            <View style={styles.card}>
              {notes.map((n: any, i: number) => (
                <Text key={i}>• {n.Notes}</Text>
              ))}
            </View>
          </>
        )}

        {!isPublished && (
          <>
            <Text style={styles.title}>Add Note</Text>

            <TextInput
              style={styles.note}
              value={note}
              onChangeText={setNote}
              multiline
              placeholder="Enter note..."
            />
          </>
        )}

        <TouchableOpacity
          style={styles.sendBtn}
          disabled={sending || isPublished}
          onPress={sendToPatient}
        >
          {sending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.sendText}>
              {isPublished ? "Already Sent" : "Send to Patient"}
            </Text>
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

  resultText: {
    fontWeight: "bold",
    fontSize: 20,
    marginBottom: 6,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },

  note: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 12,
    padding: 12,
    minHeight: 80,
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