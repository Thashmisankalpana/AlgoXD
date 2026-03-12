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

type EarlyDetectItem = {
  Peb_ID: number;
  Fname: string;
  Lname: string;
  Age: number;
  Status: string;
  Time_Stamp: string;
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
};

export default function EarlyDetectSubmit() {
  const { doctorProfile, user } = useAuth();

  const [data, setData] = useState<EarlyDetectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (doctorProfile?.license_no) {
      loadByLicense();
    } else if (user) {
      loadByUser();
    }
  }, [doctorProfile, user]);

  const loadByLicense = async () => {
    try {
      setLoading(true);

      const res = await apiGet(
        `/early-detect/submitted/${doctorProfile?.license_no}`
      );

      setData(res || []);
    } catch (err) {
      console.log("Submission load error:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const loadByUser = async () => {
    try {
      setLoading(true);

      const userId = (user as any).user_id;

      const res = await apiGet(`/doctor/early-detect/submitted/${userId}`);

      setData(res || []);
    } catch (err) {
      console.log("Submission load error:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return data;

    return data.filter((r) =>
      `${r.Fname} ${r.Lname}`.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, data]);

  if (!doctorProfile && !user) return null;

  return (
    <ImageBackground
      source={require("../../../assets/images/bg-image.png")}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>Early Detection Submissions</Text>

          <View style={styles.searchBox}>
            <TextInput
              placeholder="Search patient"
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>

          {loading && (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#31a6d0" />
              <Text style={styles.loadingText}>Loading...</Text>
            </View>
          )}

          {!loading && filtered.length === 0 && (
            <Text style={styles.empty}>No early detection submissions</Text>
          )}

          {!loading &&
            filtered.map((r) => (
              <View key={r.Peb_ID} style={styles.card}>
                <View style={styles.left}>
                  <Image
                    source={require("../../../assets/images/patientavatar.png")}
                    style={styles.avatar}
                  />

                  <View>
                    <Text style={styles.name}>
                      {r.Fname} {r.Lname}
                    </Text>
                    <Text style={styles.age}>Age {r.Age}</Text>
                    <Text style={styles.date}>
                      Submitted: {formatDate(r.Time_Stamp)}
                    </Text>

                    <Text
                      style={[
                        styles.status,
                        r.Status === "Pending"
                          ? { color: "#e63946" }
                          : r.Status === "Reviewed"
                          ? { color: "#f4a261" }
                          : { color: "#2ca02c" },
                      ]}
                    >
                      {r.Status}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.viewBtn}
                  onPress={() =>
                    router.push({
                      pathname: "/doctor/earlyDetect/earlyReportDetails",
                      params: { peb_id: r.Peb_ID },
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

  title: { fontSize: 22, fontWeight: "700", marginBottom: 14 },

  searchBox: {
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 18,
    elevation: 2,
  },

  searchInput: { fontSize: 14 },

  center: { alignItems: "center", marginTop: 40 },

  loadingText: { marginTop: 10, color: "#777" },

  empty: { textAlign: "center", marginTop: 30, color: "#777" },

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

  left: { flexDirection: "row", alignItems: "center", gap: 12 },

  avatar: { width: 46, height: 46, borderRadius: 23 },

  name: { fontSize: 15, fontWeight: "600" },

  age: { fontSize: 13, color: "#555", marginTop: 2 },

  date: { fontSize: 12, color: "#777", marginTop: 2 },

  status: { fontSize: 13, marginTop: 4, fontWeight: "600" },

  viewBtn: {
    backgroundColor: "#31a6d0",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
  },

  viewText: { color: "#fff", fontWeight: "600" },
});
