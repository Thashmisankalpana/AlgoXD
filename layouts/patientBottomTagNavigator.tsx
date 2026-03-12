import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePathname, useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

/* ---------------- TAB ROUTES ONLY ---------------- */
type TabRoutes =
  | "/patient/doctorNameList"
  | "/patient/infoReport"
  | "/patient/Dashboard"
  | "/patient/result"
  | "/patient/profile";

type TabItem = {
  title: string;
  route: TabRoutes;
  iconName: string;
  type: "FontAwesome5" | "Ionicons";
};

const PRIMARY = "#31a6d0";

export default function BottomTag() {
  const router = useRouter();
  const pathname = usePathname(); // <-- string (keep it that way)

  /* -------- Hide bottom tab on auth/onboarding screens -------- */
  const hideOnRoutes = [
    "/welcome",
    "/login",
    "/signup",
    "/verifyAccount",
    "/resetPassword",
    "/signup/doctorSignupDetails",
    "/signup/patientSignupDetails",
  ] as const;

  if (hideOnRoutes.includes(pathname as any)) return null;

  const tabs: TabItem[] = [
    {
      title: "Doctor List",
      route: "/patient/doctorNameList",
      iconName: "user-md",
      type: "FontAwesome5",
    },
    {
      title: "Report Details",
      route: "/patient/infoReport",
      iconName: "file-alt",
      type: "FontAwesome5",
    },
    {
      title: "Home",
      route: "/patient/Dashboard",
      iconName: "home",
      type: "Ionicons",
    },
    {
      title: "Results",
      route: "/patient/result",
      iconName: "chart-bar",
      type: "FontAwesome5",
    },
    {
      title: "Profile",
      route: "/patient/profile",
      iconName: "person",
      type: "Ionicons",
    },
  ];

  const isActive = (route: TabRoutes) => pathname === route;

  return (
    <View style={styles.container}>
      {tabs.map((tab, index) => {
        const active = isActive(tab.route);

        return (
          <TouchableOpacity
            key={index}
            style={[styles.tab, active && styles.disabledTab]}
            disabled={active}
            activeOpacity={active ? 1 : 0.7}
            onPress={() => {
              if (!active) {
                router.push({ pathname: tab.route });
              }
            }}
          >
            {tab.type === "FontAwesome5" ? (
              <FontAwesome5
                name={tab.iconName as any}
                size={active ? 28 : 24}
                color={active ? PRIMARY : "#777"}
              />
            ) : (
              <Ionicons
                name={tab.iconName as any}
                size={active ? 28 : 24}
                color={active ? PRIMARY : "#777"}
              />
            )}

            <Text style={[styles.text, active && styles.activeText]}>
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
    opacity: 0.9,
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
