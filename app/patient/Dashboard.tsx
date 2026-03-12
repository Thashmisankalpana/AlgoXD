import { useAuth } from "@/contexts/AuthContext";
import { useResults } from "@/contexts/ResultsContext";
import Header from "@/layouts/header";
import { apiGet } from "@/utils/api";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

type AppRoutes =
  | "/patient/doctorNameList"
  | "/patient/earlyDetect/earlyDetect"
  | "/patient/earlyDetect/earlyDetectResults"
  | "/patient/infoReport"
  | "/patient/result";

const steps: { title: string; link: AppRoutes; icon: IconName }[] = [
  { title: "Select Doctor", link: "/patient/doctorNameList", icon: "medkit-outline" },
  { title: "Early Detect", link: "/patient/earlyDetect/earlyDetect", icon: "pulse-outline" },
  {
    title: "Early Detection Result",
    link: "/patient/earlyDetect/earlyDetectResults",
    icon: "analytics-outline",
  },
  { title: "Enter Report Details", link: "/patient/infoReport", icon: "document-text-outline" },
  { title: "Results", link: "/patient/result", icon: "stats-chart-outline" },
];

export default function Index() {
  const router = useRouter();
  const { user } = useAuth();
  const { latestResult, setLatestResult } = useResults();
  const { height } = useWindowDimensions();

  const [greeting, setGreeting] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [loadingLatest, setLoadingLatest] = useState(true);

  /* AUTH GUARD */
  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user]);

  /* LOAD LATEST RESULT */
  useEffect(() => {
    if (!user) return;

    const userId = (user as any).user_id ?? (user as any).id;

    const loadLatest = async () => {
      try {
        setLoadingLatest(true);

        const res = await apiGet(`/results/latest/user/${userId}`);

        if (res) {
          setLatestResult({
            score: res.score,
            level: res.risk_level,
            ai: res.ai_output ?? "AI analysis available",
            stage: res.stage,
            healing: res.healing ?? "Follow doctor instructions",
            date: res.date,
          });
        } else {
          setLatestResult(null);
        }
      } catch {
        setLatestResult(null);
      } finally {
        setLoadingLatest(false);
      }
    };

    loadLatest();
  }, [user]);

  /* GREETING */
  useEffect(() => {
    const updateGreeting = () => {
      const hour = new Date().getHours();
      if (hour < 12) setGreeting("Good Morning!");
      else if (hour < 18) setGreeting("Good Afternoon!");
      else setGreeting("Good Evening!");
    };

    updateGreeting();
    const interval = setInterval(updateGreeting, 60000);
    return () => clearInterval(interval);
  }, []);

  /* IMAGE CAROUSEL */
  const images = [
    require("../../assets/images/card1.png"),
    require("../../assets/images/card2.jpg"),
    require("../../assets/images/card3.jpg"),
  ];

  const imageTexts = [
    "Stay Hydrated for Healthy Kidneys",
    "Monitor Your Kidney Reports Easily",
    "Connect with Expert Doctors",
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Header
          Right={
            <TouchableOpacity>
              <Ionicons name="notifications-outline" size={24} color="#31a6d0" />
            </TouchableOpacity>
          }
          leftText={`Hello ${user.fname}`}
          SubText={greeting}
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

        {/* INDICATORS */}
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

        {/* LATEST RESULT */}
        <View style={styles.latestCard}>
          <Text style={styles.sectionTitle}>Latest Result</Text>

          {loadingLatest ? (
            <Text style={styles.loadingText}>Loading latest result...</Text>
          ) : latestResult ? (
            <>
              <Text style={styles.info}>
                Score: <Text style={styles.bold}>{latestResult.score}</Text>
              </Text>
              <Text style={styles.info}>
                Level: <Text style={styles.bold}>{latestResult.level}</Text>
              </Text>
              <Text style={styles.info}>
                Stage: <Text style={styles.bold}>{latestResult.stage}</Text>
              </Text>
              <Text style={styles.info}>
                Date: <Text style={styles.bold}>{latestResult.date}</Text>
              </Text>

              <TouchableOpacity
                style={styles.viewBtn}
                onPress={() => router.push("/patient/result")}
              >
                <Text style={styles.viewText}>All Results</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={styles.emptyText}>No results available yet.</Text>
          )}
        </View>

        {/* STEPS */}
        <ScrollView
          style={styles.stepsScroll}
          contentContainerStyle={styles.cardsWrapper}
          showsVerticalScrollIndicator={false}
        >
          {steps.map((step, i) => (
            <TouchableOpacity
              key={i}
              activeOpacity={0.85}
              onPress={() => router.push(step.link)}
              style={styles.card}
            >
              <Text style={styles.cardText}>{step.title}</Text>
              <View style={styles.iconContainer}>
                <Ionicons name={step.icon} size={26} color="#fff" />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

/* STYLES */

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
    marginBottom: 30,
    gap: 10,
  },

  indicator: { width: 8, height: 8, borderRadius: 5, backgroundColor: "#ccc" },
  activeIndicator: { backgroundColor: "#31a6d0" },

  latestCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    elevation: 3,
  },

  sectionTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  info: { marginVertical: 2 },
  bold: { fontWeight: "700" },

  emptyText: { color: "#777", fontStyle: "italic" },
  loadingText: { color: "#31a6d0", fontWeight: "600" },

  viewBtn: {
    marginTop: 10,
    backgroundColor: "#31a6d0",
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
  },

  viewText: { color: "#fff", fontWeight: "600" },

  stepsScroll: { flex: 1 },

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
    backgroundColor: "#31a6d0",
    padding: 12,
    borderRadius: 35,
  },
});
