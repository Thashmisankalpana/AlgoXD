import { useAuth } from "@/contexts/AuthContext";
import { apiGet } from "@/utils/api";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type PatientItem = {
  patient_user_id: number;
  Fname: string;
  Lname: string;
  Age: number;
};

export default function Patient() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<PatientItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadPatients = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const res = await apiGet(`/doctor/patients/${user.user_id}`);
      setPatients(res || []);
    } catch {
      setPatients([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
  }, [user]);

  /* SEARCH FILTER */
  const filteredPatients = useMemo(() => {
    if (!search.trim()) return patients;
    return patients.filter((p) =>
      `${p.Fname} ${p.Lname}`.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, patients]);

  if (!user) return null;

  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>Patients</Text>

          {/* SEARCH BAR */}
          <View style={styles.searchBox}>
            <TextInput
              placeholder="Search by name"
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>

          {/* LOADING */}
          {loading && (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#31a6d0" />
              <Text style={styles.loadingText}>Loading patients...</Text>
            </View>
          )}

          {/* EMPTY */}
          {!loading && filteredPatients.length === 0 && (
            <Text style={styles.empty}>No patients found</Text>
          )}

          {/* LIST */}
          {!loading &&
            filteredPatients.map((p) => (
              <View key={p.patient_user_id} style={styles.card}>
                <View style={styles.left}>
                  <Image
                    source={require("../../assets/images/patientavatar.png")}
                    style={styles.avatar}
                  />

                  <View>
                    <Text style={styles.name}>
                      {p.Fname} {p.Lname}
                    </Text>
                    <Text style={styles.age}>Age {p.Age}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.viewBtn}
                  onPress={() =>
                    router.push({
                      pathname: "/doctor/patientReportDetails",
                      params: { patientId: p.patient_user_id },
                    })
                  }
                >
                  <Text style={styles.viewText}>View</Text>
                </TouchableOpacity>
              </View>
            ))}
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: 16 },

  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 14,
  },

  searchBox: {
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 18,
    elevation: 2,
  },

  searchInput: {
    fontSize: 14,
    color: "#333",
  },

  center: {
    alignItems: "center",
    marginTop: 40,
  },

  loadingText: {
    marginTop: 12,
    color: "#777",
  },

  empty: {
    textAlign: "center",
    color: "#777",
    marginTop: 30,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 14,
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

  name: { fontSize: 15, fontWeight: "600" },
  age: { color: "#555", marginTop: 2, fontSize: 13 },

  viewBtn: {
    backgroundColor: "#31a6d0",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
  },

  viewText: { color: "#fff", fontWeight: "600" },
});
