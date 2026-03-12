import { useAuth } from "@/contexts/AuthContext";
import Header from "@/layouts/header";
import { apiGet } from "@/utils/api";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const PRIMARY = "#31a6d0";

export default function DoctorDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const { height } = useWindowDimensions();

  const [greeting, setGreeting] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    total_patients: 0,
    pending_requests: 0,
    reports_submitted: 0,
    high_risk_patients: 0,
  });

  /* AUTH GUARD */
  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user]);

  /* GREETING */
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good Morning!");
    else if (hour < 18) setGreeting("Good Afternoon!");
    else setGreeting("Good Evening!");
  }, []);

  /* LOAD STATS */
  useFocusEffect(
    useCallback(() => {
      if (!user?.user_id) return;

      let active = true;

      const loadStats = async () => {
        try {
          setLoading(true);
          const res = await apiGet(`/doctor/dashboard/${user.user_id}`);
          if (active) setStats(res);
        } catch (e) {
          console.log("Dashboard error:", e);
        } finally {
          if (active) setLoading(false);
        }
      };

      loadStats();
      return () => {
        active = false;
      };
    }, [user])
  );

  /* IMAGE CAROUSEL */
  const images = [
    require("../../assets/images/dcard1.png"),
    require("../../assets/images/dcard2.png"),
    require("../../assets/images/dcard3.png"),
  ];

  const imageTexts = [
    "Guide Patients with Accurate Insights",
    "Monitor Reports Efficiently",
    "Support Early CKD Detection",
  ];

  useEffect(() => {
    const i = setInterval(
      () => setCurrentImageIndex((p) => (p + 1) % images.length),
      3000
    );
    return () => clearInterval(i);
  }, []);

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Header
          leftText={`Hello Dr. ${user.fname}`}
          SubText={greeting}
          Right={
            <TouchableOpacity>
              <Ionicons name="notifications-outline" size={24} color={PRIMARY} />
            </TouchableOpacity>
          }
        />

        <Text style={styles.heading}>Welcome to Smart Kidney Care</Text>

        {/* IMAGE CAROUSEL */}
        <TouchableOpacity
          activeOpacity={0.9}
          style={[styles.imageWrapper, { height: height * 0.22 }]}
          onPress={() =>
            setCurrentImageIndex((currentImageIndex + 1) % images.length)
          }
        >
          <Image source={images[currentImageIndex]} style={styles.rotatingImage} />
          <Text style={styles.imageText}>{imageTexts[currentImageIndex]}</Text>
        </TouchableOpacity>

        {/* CAROUSEL DOTS */}
        <View style={styles.imageIndicators}>
          {images.map((_, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.indicator,
                index === currentImageIndex && styles.activeIndicator,
              ]}
              onPress={() => setCurrentImageIndex(index)}
            />
          ))}
        </View>

        {/* STATS */}
        <View style={styles.statsGrid}>
          <StatCard title="Total Patients" value={stats.total_patients} loading={loading} />
          <StatCard title="Pending Requests" value={stats.pending_requests} loading={loading} />
          <StatCard title="Reports Submitted" value={stats.reports_submitted} loading={loading} />
          <StatCard title="High Risk Patients" value={stats.high_risk_patients} loading={loading} />
        </View>

        {/* ACTION CARDS */}
        <ScrollView contentContainerStyle={styles.cardsWrapper}>
          <ActionCard
            title="Patients Waitlist"
            icon="people-outline"
            onPress={() => router.push("/doctor/waitlist")}
          />

          <ActionCard
            title="Early Detect Reports"
            icon="person-outline"
            onPress={() => router.push("/doctor/earlyDetect/earlyDetectSubmit")}
          />

          <ActionCard
            title="Submitted Reports"
            icon="document-text-outline"
            onPress={() => router.push("/doctor/reportsSubmitted")}
          />

          <ActionCard
            title="My Patients"
            icon="person-outline"
            onPress={() => router.push("/doctor/patient")}
          />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

/* COMPONENTS */

function StatCard({ title, value, loading }: { title: string; value: number; loading: boolean }) {
  return (
    <View style={styles.statCard}>
      {loading ? (
        <ActivityIndicator size="small" color={PRIMARY} />
      ) : (
        <Text style={styles.statValue}>{value}</Text>
      )}
      <Text style={styles.statTitle}>{title}</Text>
    </View>
  );
}

function ActionCard({ title, icon, onPress }: any) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <Text style={styles.cardText}>{title}</Text>
      <View style={styles.iconContainer}>
        <Ionicons name={icon} size={26} color="#fff" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },

  heading: { fontSize: 25, fontWeight: "500", marginBottom: 16 },

  imageWrapper: {
    width: "100%",
    borderRadius: 18,
    marginBottom: 8,
    overflow: "hidden",
  },

  rotatingImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  imageText: {
    position: "absolute",
    bottom: 15,
    left: 10,
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
    backgroundColor: "rgba(0,0,0,0.3)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },

  imageIndicators: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20,
    gap: 10,
  },

  indicator: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#ccc",
  },

  activeIndicator: {
    backgroundColor: PRIMARY,
  },

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  statCard: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
    elevation: 4,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 90,
  },

  statValue: {
    fontSize: 22,
    fontWeight: "700",
    color: PRIMARY,
  },

  statTitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 6,
  },

  cardsWrapper: {
    gap: 16,
    paddingBottom: 100,
  },

  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 80,
    padding: 12,
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 8,
  },

  cardText: {
    fontSize: 19,
    fontWeight: "500",
  },

  iconContainer: {
    backgroundColor: PRIMARY,
    padding: 12,
    borderRadius: 35,
  },
});