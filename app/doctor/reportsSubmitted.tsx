import { useAuth } from "@/contexts/AuthContext";
import { apiGet } from "@/utils/api";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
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

type ReportItem = {
  Pb_ID: number;
  Fname: string;
  Lname: string;
  Age: number;
  Time_Stamp: string;
  Status: string;
};

/* FORMAT DATE */
const formatDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
};

export default function ReportsSubmitted() {
  const { user } = useAuth();

  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadReports = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const userId = (user as any).user_id;
      const res = await apiGet(`/doctor/submitted-reports/${userId}`);

      setReports(res || []);
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  /* Auto refresh when screen focused */
  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [user])
  );

  /* SEARCH FILTER */
  const filteredReports = useMemo(() => {
    if (!search.trim()) return reports;

    return reports.filter((r) =>
      `${r.Fname} ${r.Lname}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [search, reports]);

  if (!user) return null;

  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>Reports Submitted</Text>

          {/* SEARCH */}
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
              <Text style={styles.loadingText}>Loading reports...</Text>
            </View>
          )}

          {/* EMPTY */}
          {!loading && filteredReports.length === 0 && (
            <Text style={styles.empty}>No reports available</Text>
          )}

          {/* REPORT LIST */}
          {!loading &&
            filteredReports.map((r) => (
              <View key={r.Pb_ID} style={styles.card}>
                <View style={styles.left}>
                  <Image
                    source={require("../../assets/images/patientavatar.png")}
                    style={styles.avatar}
                  />

                  <View style={styles.textContainer}>
                    <Text style={styles.name}>
                      {r.Fname} {r.Lname}
                    </Text>

                    <Text style={styles.age}>Age {r.Age}</Text>

                    <Text style={styles.date}>
                      Submit: {formatDate(r.Time_Stamp)}
                    </Text>

                    <Text
                      style={[
                        styles.status,
                        r.Status === "Pending"
                          ? { color: "#f39c12" }
                          : { color: "#27ae60" },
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
                      pathname: "/doctor/reportDetail",
                      params: { pb_id: r.Pb_ID },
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

/* STYLES */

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
  },

  textContainer: {
    marginLeft: 12,
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },

  name: {
    fontSize: 15,
    fontWeight: "600",
  },

  age: {
    color: "#555",
    marginTop: 2,
    fontSize: 13,
  },

  date: {
    color: "#777",
    marginTop: 2,
    fontSize: 12,
  },

  status: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "700",
  },

  viewBtn: {
    backgroundColor: "#31a6d0",
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
  },

  viewText: {
    color: "#fff",
    fontWeight: "600",
  },
});
