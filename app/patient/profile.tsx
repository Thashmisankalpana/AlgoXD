import { useAuth } from "@/contexts/AuthContext";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PatientProfile() {
  const {
    user,
    patientProfile,
    fetchPatientProfile,
    deletePatientProfile,
    logout,
  } = useAuth();

  const [loading, setLoading] = useState(true);

  /* LOAD PROFILE */
  useEffect(() => {
    const load = async () => {
      if (user?.user_id) {
        setLoading(true);
        await fetchPatientProfile(user.user_id);
        setLoading(false);
      }
    };
    load();
  }, [user?.user_id]);

  /* LOADING */
  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#3ba8d4" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  /* ERROR */
  if (!user || !patientProfile) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>Patient profile not found</Text>
      </SafeAreaView>
    );
  }

  /* DELETE PROFILE */
  const onDelete = () => {
    Alert.alert(
      "Delete Profile",
      "Are you sure? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deletePatientProfile(user.user_id);

              Alert.alert(
                "Deleted",
                "Patient profile deleted successfully",
                [
                  {
                    text: "OK",
                    onPress: async () => {
                      await logout();
                      router.replace("/login");
                    },
                  },
                ]
              );
            } catch (error) {
              Alert.alert("Error", "Unable to delete profile");
            }
          },
        },
      ]
    );
  };

  /* LOGOUT */
  const onLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          style: "destructive",
          onPress: async () => {
            try {
              await logout();
              router.replace("/login");
            } catch (error) {
              Alert.alert("Error", "Unable to logout");
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.container}>
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.avatarWrapper}>
            <Image
              source={require("../../assets/images/PatientProfile.png")}
              style={styles.avatar}
            />
          </View>

          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>Patient</Text>
          </View>
        </View>

        {/* STATS */}
        <View style={styles.stats}>
          <Stat label="Age" value={`${patientProfile.age} Years`} />
          <View style={styles.divider} />
          <Stat label="Height" value={`${patientProfile.height} cm`} />
          <View style={styles.divider} />
          <Stat label="Weight" value={`${patientProfile.weight} kg`} />
        </View>

        {/* DETAILS */}
        <View style={styles.details}>
          <Detail label="Name" value={`${user.fname ?? ""} ${user.lname ?? ""}`} />
          <Detail label="NIC" value={patientProfile.nic ?? ""} />
          <Detail label="Patient ID" value={`PT-${user.user_id}`} />
          <Detail label="Contact Number" value={patientProfile.contact ?? ""} />
        </View>

        {/* ACTIONS */}
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => router.push("/patient/profileEdit")}>
            <Text style={styles.link}>Edit Profile</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onDelete}>
            <Text style={[styles.link, styles.delete]}>Delete Profile</Text>
          </TouchableOpacity>
        </View>

        {/* LOGOUT */}
        <TouchableOpacity style={styles.logout} onPress={onLogout}>
          <Text style={styles.logoutText}>LogOut</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

/* REUSABLE COMPONENTS */

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

/* STYLES */

const styles = StyleSheet.create({
  container: { padding: 20 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 10, color: "#666" },
  errorText: { color: "#e53935", fontWeight: "600" },

  header: { alignItems: "center", marginBottom: 25 },
  avatarWrapper: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#2FA4D9",
    justifyContent: "center",
    alignItems: "center",
  },
  avatar: { width: 70, height: 70 },

  roleBadge: {
    backgroundColor: "#3ba8d4",
    paddingHorizontal: 22,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 10,
  },
  roleText: { color: "#fff", fontWeight: "700" },

  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  statItem: { alignItems: "center", flex: 1 },
  statLabel: { fontSize: 12, color: "#777" },
  statValue: { fontWeight: "700", marginTop: 4 },
  divider: { width: 1, height: 35, backgroundColor: "#ddd" },

  details: { marginBottom: 30 },
  detailRow: { marginBottom: 14 },
  detailLabel: { fontSize: 13, color: "#777" },
  detailValue: { fontSize: 15, fontWeight: "600" },

  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 25,
  },

  link: { color: "#3ba8d4", fontWeight: "600" },
  delete: { color: "#e53935" },

  logout: { alignItems: "center" },
  logoutText: { color: "#3ba8d4", fontWeight: "600" },
});
