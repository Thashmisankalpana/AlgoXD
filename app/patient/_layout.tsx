import DoctorBottomTab from "@/layouts/patientBottomTagNavigator";
import { Slot } from "expo-router";
import {
  ImageBackground,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function DoctorLayout() {
  return (
    <ImageBackground
      source={require("../../assets/images/bg-image.png")}  
      resizeMode="cover"
      style={styles.background}
    >
      <View style={styles.container}>
        {/* Screen content */}
        <View style={styles.content}>
          <Slot />
        </View>

        {/* Bottom tab */}
        <SafeAreaView edges={["bottom"]}>
          <DoctorBottomTab />
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
