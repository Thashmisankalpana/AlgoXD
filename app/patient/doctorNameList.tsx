import { useAuth } from "@/contexts/AuthContext";
import Header from "@/layouts/header";
import { apiDelete, apiGet, apiPost } from "@/utils/api";
import Ionicons from "@expo/vector-icons/Ionicons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Doctor = {
  license_no: string;
  fname: string;
  lname: string;
  specialization: string;
  hospital: string;
  experience: number;
};

type RequestStatus = "Pending" | "Accepted" | "Rejected";

type RequestInfo = {
  status: RequestStatus;
  reason?: string;
};

type RequestMap = Record<string, RequestInfo>;

const DoctorList = () => {
  const { user } = useAuth();

  const [search, setSearch] = useState("");
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [requestMap, setRequestMap] = useState<RequestMap>({});
  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.nic) {
      loadAll();
    }
  }, [user]);

  const normalize = (value: string) =>
    value?.toString().trim().toUpperCase();

  const loadAll = async () => {
    try {
      setLoading(true);

      const doctorsRes = await apiGet("/requests/doctors");
      const reqRes = await apiGet(`/requests/user/${user?.nic}`);

      if (Array.isArray(doctorsRes)) {
        setDoctors(doctorsRes);
      }

      const map: RequestMap = {};

      if (Array.isArray(reqRes)) {
        reqRes.forEach((r: any) => {
          const license = normalize(r.license_no);

          map[license] = {
            status: r.status,
            reason: r.rejection_reason || "",
          };
        });
      }

      setRequestMap(map);
    } catch (err) {
      console.log("LOAD ERROR:", err);
      Alert.alert("Error", "Failed to load doctors");
    } finally {
      setLoading(false);
    }
  };

  const acceptedDoctor = Object.entries(requestMap).find(
    ([_, info]) => info.status === "Accepted"
  )?.[0];

  const toggleRequest = async (licenseNo: string) => {
    if (!user?.nic) return;

    const normalized = normalize(licenseNo);
    const request = requestMap[normalized];
    const status = request?.status;

    try {
      setLoadingId(normalized);

      if (status === "Pending") {
        await apiDelete(`/requests?nic=${user.nic}&license_no=${normalized}`);
        Alert.alert("Cancelled", "Request cancelled");
      }

      else if (!status) {
        await apiPost("/requests/", {
          nic: user.nic,
          license_no: normalized,
        });

        Alert.alert("Success", "Request sent");
      }

      else if (status === "Accepted") {
        Alert.alert("Accepted", "Doctor already accepted you");
      }

      else if (status === "Rejected") {
        Alert.alert(
          "Rejected",
          request?.reason || "Doctor rejected your request"
        );
      }

      await loadAll();

    } catch (err) {
      console.log("REQUEST ERROR:", err);
      Alert.alert("Error", "Action failed");
    } finally {
      setLoadingId(null);
    }
  };

  const filteredDoctors = doctors.filter(
    (d) =>
      `${d.fname} ${d.lname}`
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      d.specialization.toLowerCase().includes(search.toLowerCase())
  );

  const renderDoctor = ({ item }: { item: Doctor }) => {
    const license = normalize(item.license_no);
    const request = requestMap[license];
    const status = request?.status;

    const disabled =
      (acceptedDoctor && status !== "Accepted") ||
      status === "Rejected" ||
      loadingId === license;

    let buttonText = "Request";
    let buttonStyle = styles.requestBtn;

    if (status === "Pending") {
      buttonText = "Cancel";
      buttonStyle = styles.pendingBtn;
    }

    if (status === "Accepted") {
      buttonText = "Accepted";
      buttonStyle = styles.acceptedBtn;
    }

    if (status === "Rejected") {
      buttonText = "Rejected";
      buttonStyle = styles.rejectedBtn;
    }

    return (
      <View style={styles.card}>
        <Image
          source={require("../../assets/images/doctor1.jpg")}
          style={styles.avatar}
        />

        <View style={styles.info}>
          <Text style={styles.name}>
            Dr. {item.fname} {item.lname}
          </Text>

          <Text style={styles.specialty}>{item.specialization}</Text>

          <Text style={styles.meta}>🏥 {item.hospital}</Text>

          <Text style={styles.meta}>⏳ {item.experience} years</Text>

          {status === "Rejected" && (
            <Text style={styles.rejectReason}>
              Reason: {request?.reason || "Doctor rejected your request"}
            </Text>
          )}
        </View>

        <TouchableOpacity
          disabled={disabled}
          onPress={() => toggleRequest(license)}
          style={[styles.button, buttonStyle]}
        >
          {loadingId === license ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>{buttonText}</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={styles.container}>
        <Header leftText="Choose the suitable Doctor" />

        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color="#888" />

          <TextInput
            placeholder="Search doctor"
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
        </View>

        {loading ? (
          <ActivityIndicator size="large" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={filteredDoctors}
            keyExtractor={(item) => normalize(item.license_no)}
            renderItem={renderDoctor}
            showsVerticalScrollIndicator={false}
          />
        )}
      </SafeAreaView>
    </ImageBackground>
  );
};

export default DoctorList;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },

  searchBox: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 30,
    paddingHorizontal: 15,
    height: 45,
    alignItems: "center",
    marginBottom: 20,
    elevation: 2,
  },

  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
  },

  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 18,
    marginBottom: 15,
    alignItems: "center",
    elevation: 3,
  },

  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },

  info: {
    flex: 1,
    marginLeft: 12,
  },

  name: {
    fontWeight: "bold",
    fontSize: 15,
  },

  specialty: {
    color: "#666",
    fontSize: 13,
  },

  meta: {
    fontSize: 12,
    color: "#444",
  },

  rejectReason: {
    color: "#dc3545",
    fontSize: 12,
    marginTop: 4,
  },

  button: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 12,
  },

  requestBtn: {
    backgroundColor: "#31A6D0",
  },

  pendingBtn: {
    backgroundColor: "#f0ad4e",
  },

  acceptedBtn: {
    backgroundColor: "#28a745",
  },

  rejectedBtn: {
    backgroundColor: "#dc3545",
  },
});