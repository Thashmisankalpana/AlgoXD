import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePathname, useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

/* ---------------- ROUTES ---------------- */
type DoctorRoutes =
  | "/doctor/Dashboard"
  | "/doctor/waitlist"
  | "/doctor/patient"
  | "/doctor/reportsSubmitted"
  | "/doctor/profile";

type TabItem = {
  title: string;
  route: DoctorRoutes;
  iconName: string;
  type: "FontAwesome5" | "Ionicons";
};

const PRIMARY = "#31a6d0";

export default function DoctorBottomTab() {
  const router = useRouter();
  const pathname = usePathname();

  const tabs: TabItem[] = [
    {
      title: "Waitlist",
      route: "/doctor/waitlist",
      iconName: "user-clock",
      type: "FontAwesome5",
    },
    {
      title: "Patients",
      route: "/doctor/patient",
      iconName: "users",
      type: "FontAwesome5",
    },
    {
      title: "Home",
      route: "/doctor/Dashboard",
      iconName: "home",
      type: "Ionicons",
    },
    {
      title: "Reports",
      route: "/doctor/reportsSubmitted",
      iconName: "file-medical-alt",
      type: "FontAwesome5",
    },
    {
      title: "Profile",
      route: "/doctor/profile",
      iconName: "person",
      type: "Ionicons",
    },
  ];

  const isActive = (route: DoctorRoutes) => pathname === route;

  const iconColor = (route: DoctorRoutes) =>
    isActive(route) ? PRIMARY : "#777";

  const iconSize = (route: DoctorRoutes) =>
    isActive(route) ? 28 : 24;

  return (
    <View style={styles.container}>
      {tabs.map((tab, index) => {
        const active = isActive(tab.route);
        const size = iconSize(tab.route);
        const color = iconColor(tab.route);

        return (
          <TouchableOpacity
            key={index}
            style={[styles.tab, active && styles.disabledTab]}
            activeOpacity={active ? 1 : 0.7}
            disabled={active}
            onPress={() => {
              if (!active) {
                router.push(tab.route);
              }
            }}
          >
            {tab.type === "FontAwesome5" ? (
              <FontAwesome5
                name={tab.iconName as any}
                size={size}
                color={color}
              />
            ) : (
              <Ionicons
                name={tab.iconName as any}
                size={size}
                color={color}
              />
            )}

            <Text
              style={[
                styles.text,
                active && styles.activeText,
              ]}
            >
              {tab.title}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  container: {
    width: "100%",
    position: "absolute",
    bottom: 0,
    height: 85,
    left: 0,
    zIndex: 50,
    paddingVertical: 10,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: PRIMARY,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },

  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  disabledTab: {
    opacity: 0.9, // subtle visual cue that it's inactive
  },

  text: {
    fontSize: 12,
    marginTop: 2,
    color: "#777",
  },

  activeText: {
    color: PRIMARY,
    fontWeight: "600",
  },
});
