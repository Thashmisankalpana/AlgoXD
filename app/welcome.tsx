import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function WelcomeScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();

  const [focusSubject] = useState<boolean>(true);

  return (
    <ImageBackground
      source={require("../assets/images/bg-image.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          {focusSubject && (
            <>
              {/* Image */}
              <Image
                source={require("../assets/images/welcomeimg.png")}
                resizeMode="contain"
                style={{
                  width: width * 0.9,
                  height: height * 0.35,
                  marginBottom: height * 0.03,
                }}
              />

              <View style={styles.textContainer}>
                <Text style={styles.title}>Hello!</Text>
                <Text style={[styles.subtitle, { marginBottom: height * 0.03 }]}>
                  Welcome to your smart health companion.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.loginButton}
                onPress={() => router.push("/login")}
              >
                <Text style={styles.loginText}>Login</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.signupButton}
                onPress={() => router.push("/signup")}
              >
                <Text style={styles.signupText}>Sign Up</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },

  safeArea: {
    flex: 1,
  },

  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  textContainer: {
    width: "100%",
    alignItems: "flex-start",
    marginBottom: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "left",
  },

  loginButton: {
    width: "100%",
    backgroundColor: "#31a6d1",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 14,
  },

  loginText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },

  signupButton: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#35A7D8",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },

  signupText: {
    color: "#31a6d1",
    fontSize: 16,
    fontWeight: "600",
  },
});
