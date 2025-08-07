import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width, height } = Dimensions.get("window");

const randomChars = ["अ", "आ", "क", "1", "2", "+", "x", "y", "A", "B", "C", "%", "÷"];

export default function Index() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkLogin = async () => {
      try {
        // Check for headmaster login
        const isHeadmasterLoggedIn = await AsyncStorage.getItem("isHeadmasterLoggedIn");
        const headmasterUdise = await AsyncStorage.getItem("loggedHeadmasterUdise");
        
        // Check for teacher login
        const teacherId = await AsyncStorage.getItem("teacherId");
        const loggedTeacherId = await AsyncStorage.getItem("loggedTeacherId");
        
        // Check for old udise login (for backward compatibility)
        const oldUdise = await AsyncStorage.getItem("loggedUdiseNo");

        console.log("Auth Check:", {
          isHeadmasterLoggedIn,
          headmasterUdise,
          teacherId,
          loggedTeacherId,
          oldUdise
        });

        if (isHeadmasterLoggedIn === "true" && headmasterUdise) {
          // Headmaster is logged in - go to main dashboard
          router.replace("/dashboard");
        } else if (teacherId && teacherId !== "null") {
          // Teacher is logged in - go to teacher dashboard
          router.replace("/teacher-dashboard");
        } else if (loggedTeacherId && loggedTeacherId !== "null") {
          // Alternative teacher login check
          router.replace("/teacher-dashboard");
        } else if (oldUdise) {
          // Old login system compatibility
          router.replace("/dashboard");
        } else {
          // No one is logged in
          setLoading(false);
        }
      } catch (error) {
        console.error("Login check error:", error);
        setLoading(false);
      }
    };
    
    checkLogin();
  }, []);

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>तपासत आहे...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Random Background Letters */}
      {Array.from({ length: 20 }).map((_, index) => {
        const char = randomChars[Math.floor(Math.random() * randomChars.length)];
        const top = Math.random() * height;
        const left = Math.random() * width;
        const size = Math.random() * 30 + 20;

        return (
          <Text
            key={index}
            style={[
              styles.bgChar,
              { top, left, fontSize: size, opacity: 0.1 + Math.random() * 0.2 },
            ]}
          >
            {char}
          </Text>
        );
      })}

      <Text style={styles.title}>🏫 आपली शाळा</Text>
      <Text style={styles.subtitle}>शैक्षणिक व्यवस्थापन प्रणाली</Text>

      {/* New User */}
      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/RegisterSchool")}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>🆕 नवीन शाळा नोंदणी</Text>
      </TouchableOpacity>

      {/* Combined Login - Both Headmaster & Teacher */}
      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push("/headmaster-login")}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>🎓 मुख्याध्यापक / 👨‍🏫 शिक्षक लॉगिन</Text>
      </TouchableOpacity>

      {/* Debug/Clear Storage Button - Remove in production */}
      <TouchableOpacity
        style={[styles.button, { backgroundColor: '#ef4444aa', marginTop: 20 }]}
        onPress={async () => {
          await AsyncStorage.clear();
          console.log("Storage cleared");
        }}
        activeOpacity={0.8}
      >
        <Text style={[styles.buttonText, { color: '#fff' }]}>🗑️ Storage साफ करा</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#4ade80",
  },
  loadingText: {
    marginTop: 10,
    color: "#fff",
    fontSize: 16,
  },
  container: {
    flex: 1,
    backgroundColor: "#4ade80", // हिरवा रंग
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  bgChar: {
    position: "absolute",
    color: "#000",
    fontWeight: "bold",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#fff",
    zIndex: 1,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 30,
    color: "#f0fdf4",
    zIndex: 1,
  },
  button: {
    backgroundColor: "#ffffffaa",
    paddingVertical: 12,
    borderRadius: 30,
    marginVertical: 10,
    width: width * 0.8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ffffff",
    zIndex: 1,
  },
  buttonText: {
    color: "#1e293b",
    fontSize: 18,
    fontWeight: "bold",
  },
});