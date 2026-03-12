import { useAuth } from "@/contexts/AuthContext";
import { apiPut } from "@/utils/api";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function EditDoctorProfile() {

  const { user, doctorProfile, fetchDoctorProfile } = useAuth();

  const [updating, setUpdating] = useState(false);

  const [form, setForm] = useState({
    specialization: doctorProfile?.specialization ?? "",
    hospital: doctorProfile?.hospital ?? "",
    experience: String(doctorProfile?.experience ?? ""),
    contact: doctorProfile?.contact ?? "",
  });

  const onSave = async () => {

    try {

      setUpdating(true);

      const res = await apiPut(`/doctors/profile/${user?.user_id}`, {
        specialization: form.specialization,
        hospital: form.hospital,
        experience: Number(form.experience),
        contact: form.contact,
      });

      await fetchDoctorProfile(user!.user_id);

      Alert.alert(
        "Success",
        res.message || "Profile updated successfully",
        [{ text: "OK", onPress: () => router.back() }]
      );

    } catch (err) {

      Alert.alert("Error", "Failed to update profile");

    } finally {

      setUpdating(false);

    }
  };

  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}
      style={{ flex: 1 }}
    >

      <SafeAreaView style={{ flex: 1 }}>

        <ScrollView contentContainerStyle={styles.container}>

          <Text style={styles.title}>Edit Profile</Text>

          {Object.keys(form).map((key) => (

            <View key={key} style={styles.inputWrapper}>

              <Ionicons name="create-outline" size={20} color="#31A6D1" />

              <TextInput
                style={styles.input}
                placeholder={key}
                value={(form as any)[key]}
                keyboardType={
                  key === "experience"
                    ? "numeric"
                    : key === "contact"
                    ? "phone-pad"
                    : "default"
                }
                onChangeText={(t) =>
                  setForm({ ...form, [key]: t })
                }
              />

            </View>

          ))}

          <TouchableOpacity
            style={styles.saveBtn}
            onPress={onSave}
            disabled={updating}
          >

            {updating ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveText}>Update Profile</Text>
            )}

          </TouchableOpacity>

        </ScrollView>

      </SafeAreaView>

    </ImageBackground>
  );
}

const styles = StyleSheet.create({

  container: { padding: 24 },

  title: {
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 20
  },

  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#31A6D1",
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    backgroundColor: "#fff",
  },

  input: {
    flex: 1,
    marginLeft: 10,
    paddingVertical: 14
  },

  saveBtn: {
    backgroundColor: "#31A6D1",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },

  saveText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16
  },

});