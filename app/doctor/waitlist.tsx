import { useAuth } from "@/contexts/AuthContext";
import { apiGet, apiPut } from "@/utils/api";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type RequestItem = {
  Request_ID: number;
  Fname: string;
  Lname: string;
  Age: number;
};

export default function Waitlist() {
  const { user } = useAuth();

  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejecting, setRejecting] = useState<RequestItem | null>(null);
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");

  /* LOAD WAITLIST */
  const loadRequests = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const userId = (user as any).user_id;

      const res = await apiGet(`/doctor/waitlist/${userId}`);
      setRequests(res || []);
    } catch (err) {
      console.log("Waitlist error:", err);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [user]);

  /* SEARCH FILTER */
  const filteredRequests = useMemo(() => {
    if (!search.trim()) return requests;

    return requests.filter((r) =>
      `${r.Fname} ${r.Lname}`.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, requests]);

  /* REMOVE FROM UI */
  const removeFromList = (id: number) => {
    setRequests((prev) => prev.filter((r) => r.Request_ID !== id));
  };

  /* ACCEPT */
  const accept = async (id: number) => {
    Alert.alert(
      "Accept Patient",
      "Are you sure you want to accept this patient?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Accept",
          onPress: async () => {
            try {
              await apiPut(`/doctor/request/accept/${id}`, {});
              removeFromList(id);
            } catch (error) {
              console.log("Accept error:", error);
            }
          },
        },
      ]
    );
  };

  /* REJECT */
  const reject = async () => {
    if (!rejecting || reason.trim().length < 3) return;

    try {
      await apiPut(
        `/doctor/request/reject/${rejecting.Request_ID}?reason=${encodeURIComponent(
          reason
        )}`,
        {}
      );

      removeFromList(rejecting.Request_ID);
      setRejecting(null);
      setReason("");
    } catch (error) {
      console.log("Reject error:", error);
    }
  };

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Patient Waitlist</Text>

        {/* SEARCH */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#777" />
          <TextInput
            placeholder="Search patient name"
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
        </View>

        {/* LOADING */}
        {loading && (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#31a6d0" />
            <Text style={styles.loadingText}>Loading patient waitlist...</Text>
          </View>
        )}

        {/* EMPTY */}
        {!loading && filteredRequests.length === 0 && (
          <Text style={styles.empty}>No pending requests</Text>
        )}

        {/* DATA */}
        {!loading &&
          filteredRequests.map((r) => (
            <View key={String(r.Request_ID)} style={styles.card}>
              {/* LEFT */}
              <View style={styles.left}>
                <Image
                  source={require("../../assets/images/patientavatar.png")}
                  style={styles.avatar}
                />

                <View>
                  <Text style={styles.name}>
                    {r.Fname} {r.Lname}
                  </Text>
                  <Text style={styles.age}>Age {r.Age}</Text>
                </View>
              </View>

              {/* ACTIONS */}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.acceptBtn}
                  onPress={() => accept(r.Request_ID)}
                >
                  <Text style={styles.btnText}>Accept</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.rejectBtn}
                  onPress={() => setRejecting(r)}
                >
                  <Text style={styles.btnText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
      </ScrollView>

      {/* REJECT MODAL */}
      <Modal visible={!!rejecting} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modal}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => {
                setRejecting(null);
                setReason("");
              }}
            >
              <Ionicons name="close" size={22} color="#555" />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Rejection Reason</Text>

            <TextInput
              style={styles.textArea}
              multiline
              placeholder="Enter reason"
              value={reason}
              onChangeText={setReason}
            />

            <TouchableOpacity style={styles.sendBtn} onPress={reject}>
              <Text style={styles.sendText}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* STYLES */

const styles = StyleSheet.create({
  safe: { flex: 1 },

  container: { padding: 16 },

  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 16,
  },

  searchBox: {
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 18,
    elevation: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#333",
  },

  empty: {
    textAlign: "center",
    color: "#777",
    marginTop: 30,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 3,
  },

  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },

  name: {
    fontSize: 16,
    fontWeight: "600",
  },

  age: {
    color: "#555",
    marginTop: 4,
  },

  actions: {
    flexDirection: "row",
    gap: 10,
  },

  /* ROUNDED RECTANGLE BUTTONS */

  acceptBtn: {
    backgroundColor: "#31a6d0",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
  },

  rejectBtn: {
    backgroundColor: "#e11d48",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
  },

  btnText: {
    color: "#fff",
    fontWeight: "600",
  },

  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
  },

  modal: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    position: "relative",
  },

  closeBtn: {
    position: "absolute",
    right: 10,
    top: 10,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
  },

  textArea: {
    height: 100,
    backgroundColor: "#bfe4f2",
    borderRadius: 10,
    padding: 10,
    textAlignVertical: "top",
  },

  sendBtn: {
    backgroundColor: "#31a6d0",
    marginTop: 14,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },

  sendText: {
    color: "#fff",
    fontWeight: "600",
  },

  loadingBox: {
    marginTop: 40,
    alignItems: "center",
  },

  loadingText: {
    marginTop: 12,
    color: "#555",
    fontWeight: "600",
  },
});