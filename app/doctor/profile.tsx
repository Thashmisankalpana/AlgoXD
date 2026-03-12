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

export default function DoctorProfile() {
  const {
    user,
    doctorProfile,
    fetchDoctorProfile,
    deleteDoctorProfile,
    logout,
  } = useAuth();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      if (user?.role === "Doctor") {
        setLoading(true);
        await fetchDoctorProfile(user.user_id);
        setLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#3ba8d4" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  if (!user || !doctorProfile) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>Doctor profile not found</Text>
      </SafeAreaView>
    );
  }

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
              await deleteDoctorProfile(user.user_id);

              Alert.alert("Deleted", "Doctor profile deleted successfully", [
                {
                  text: "OK",
                  onPress: () => router.replace("/login"),
                },
              ]);
            } catch (error) {
              Alert.alert("Error", "Unable to delete profile");
            }
          },
        },
      ]
    );
  };

  const onLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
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
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.container}>
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.avatarWrapper}>
            <Image
              source={require("../../assets/images/DoctorProfile.png")}
              style={styles.avatar}
            />
          </View>

          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>Doctor</Text>
          </View>

          <Text style={styles.gender}>Male</Text>
        </View>

        {/* STATS */}
        <View style={styles.stats}>
          <Stat label="Specification" value={doctorProfile.specialization} />
          <View style={styles.divider} />
          <Stat label="Experience" value={`${doctorProfile.experience} Years`} />
          <View style={styles.divider} />
          <Stat label="Doctor-ID" value={`DR-${user.user_id}`} />
        </View>

        {/* DETAILS */}
        <View style={styles.details}>
          <Detail
            label="Name"
            value={`Dr. ${user.fname} ${user.lname ?? ""}`}
          />
          <Detail label="License-No" value={doctorProfile.license_no} />
          <Detail label="Contact Number" value={doctorProfile.contact} />
        </View>

        {/* ACTIONS */}
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => router.push("/doctor/EditDoctorProfile")}
          >
            <Text style={styles.link}>Edit Profile</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onDelete}>
            <Text style={[styles.link, styles.delete]}>Delete Profile</Text>
          </TouchableOpacity>
        </View>

        {/* LOGOUT */}
        <TouchableOpacity style={styles.logout} onPress={onLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

/* COMPONENTS */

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
    marginBottom: 10,
  },

  avatar: {
    width: 70,
    height: 70,
    resizeMode: "contain",
  },

  roleBadge: {
    backgroundColor: "#3ba8d4",
    paddingHorizontal: 22,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 6,
  },

  roleText: {
    color: "#fff",
    fontWeight: "700",
  },

  gender: {
    marginTop: 6,
    color: "#777",
  },

  stats: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 30,
  },

  statItem: {
    alignItems: "center",
    flex: 1,
  },

  statLabel: {
    fontSize: 12,
    color: "#777",
  },

  statValue: {
    fontWeight: "700",
    marginTop: 4,
  },

  divider: {
    width: 1,
    height: 35,
    backgroundColor: "#ddd",
  },

  details: {
    marginBottom: 30,
  },

  detailRow: {
    marginBottom: 14,
  },

  detailLabel: {
    fontSize: 13,
    color: "#777",
  },

  detailValue: {
    fontSize: 15,
    fontWeight: "600",
  },

  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 25,
  },

  link: {
    color: "#3ba8d4",
    fontWeight: "600",
  },

  delete: {
    color: "#e53935",
  },

  logout: {
    alignItems: "center",
  },

  logoutText: {
    color: "#3ba8d4",
    fontWeight: "600",
  },
});
