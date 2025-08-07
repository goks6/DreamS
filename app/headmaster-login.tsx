import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ImageBackground,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getDatabase, ref, get } from "firebase/database";
import { app } from "../firebase";

export default function CombinedLogin() {
  const router = useRouter();
  const [loginType, setLoginType] = useState("headmaster"); // "headmaster" or "teacher"
  
  // Headmaster fields
  const [udiseNo, setUdiseNo] = useState("");
  const [password, setPassword] = useState("");
  
  // Teacher fields
  const [teacherId, setTeacherId] = useState("");
  const [teacherMobile, setTeacherMobile] = useState("");

  useEffect(() => {
    // Clear all login data on component mount
    AsyncStorage.multiRemove([
      "isHeadmasterLoggedIn",
      "loggedHeadmasterUdise",
      "schoolName",
      "principalMobile",
      "loggedTeacherId",
      "teacherId",
      "teacherMobile",
      "teacherName",
      "teacherClass",
      "userType"
    ]);
  }, []);

  const handleHeadmasterLogin = async () => {
    if (!udiseNo || !password) {
      Alert.alert("त्रुटी", "कृपया UDISE नंबर व पासवर्ड भरा");
      return;
    }

    try {
      const db = getDatabase(app);
      const schoolRef = ref(db, `schools/${udiseNo.trim()}`);
      const snapshot = await get(schoolRef);

      if (snapshot.exists()) {
        const school = snapshot.val();
        if (school.password === password.trim()) {
          await AsyncStorage.multiSet([
            ["isHeadmasterLoggedIn", "true"],
            ["loggedHeadmasterUdise", udiseNo.trim()],
            ["schoolName", school.schoolName || ""],
            ["principalMobile", school.principalMobile || school.password]
          ]);

          Alert.alert("✅ यशस्वी", "मुख्याध्यापक लॉगिन यशस्वी", [
            { text: "OK", onPress: () => router.replace("/dashboard") }
          ]);
        } else {
          Alert.alert("त्रुटी", "चुकीचा पासवर्ड");
        }
      } else {
        Alert.alert("त्रुटी", "UDISE क्रमांक सापडला नाही");
      }
    } catch (error) {
      console.error("Headmaster Login error:", error);
      Alert.alert("त्रुटी", "लॉगिन करताना अडचण आली");
    }
  };

  const handleTeacherLogin = async () => {
    if (!teacherId || !teacherMobile) {
      Alert.alert("त्रुटी", "कृपया Teacher ID व मोबाईल नंबर भरा");
      return;
    }

    try {
      const db = getDatabase(app);
      const teachersRef = ref(db, 'teachers');
      const snapshot = await get(teachersRef);

      console.log("Teachers Data:", snapshot.val());

      if (snapshot.exists()) {
        const teachers = snapshot.val();
        let foundTeacher = null;
        let teacherKey = null;

        // Find teacher by iterating through all teachers
        Object.keys(teachers).forEach(key => {
          const teacher = teachers[key];
          console.log("Checking teacher:", teacher);
          
          if (teacher.teacherId === teacherId.trim() && teacher.mobile === teacherMobile.trim()) {
            foundTeacher = teacher;
            teacherKey = key;
          }
        });

        if (foundTeacher) {
          // Handle teacherClass properly - convert array to string if needed
          let teacherClassString = "";
          if (foundTeacher.classTeacher) {
            if (Array.isArray(foundTeacher.classTeacher)) {
              teacherClassString = foundTeacher.classTeacher.join(",");
            } else {
              teacherClassString = foundTeacher.classTeacher.toString();
            }
          }

          // Store teacher data properly
          const teacherData = {
            name: foundTeacher.name || "",
            teacherId: teacherId.trim(),
            mobile: teacherMobile.trim(),
            classTeacher: teacherClassString,
            schoolName: foundTeacher.schoolName || ""
          };

          await AsyncStorage.multiSet([
            ["teacherId", teacherId.trim()],
            ["teacherMobile", teacherMobile.trim()],
            ["teacherName", foundTeacher.name || ""],
            ["teacherClass", teacherClassString],
            ["loggedTeacherId", teacherId.trim()],
            ["teacherData", JSON.stringify(teacherData)],
            ["teacherKey", teacherKey || ""],
            ["userType", "teacher"]
          ]);

          Alert.alert("✅ यशस्वी", "शिक्षक लॉगिन यशस्वी", [
            { text: "OK", onPress: () => router.replace("/teacher-dashboard") }
          ]);
        } else {
          Alert.alert("त्रुटी", "Teacher ID किंवा मोबाईल नंबर चुकीचा आहे");
        }
      } else {
        Alert.alert("त्रुटी", "कोणतेही शिक्षक सापडले नाहीत");
      }
    } catch (error) {
      console.error("Teacher Login error:", error);
      Alert.alert("त्रुटी", "लॉगिन करताना अडचण आली");
    }
  };

  return (
    <ImageBackground
      source={require("../assets/school-door.png")}
      style={styles.bg}
      resizeMode="cover"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.overlay}
      >
        <View style={styles.form}>
          {/* Login Type Selector */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tab,
                loginType === "headmaster" && styles.activeTab
              ]}
              onPress={() => setLoginType("headmaster")}
            >
              <Text style={[
                styles.tabText,
                loginType === "headmaster" && styles.activeTabText
              ]}>
                🎓 मुख्याध्यापक
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.tab,
                loginType === "teacher" && styles.activeTab
              ]}
              onPress={() => setLoginType("teacher")}
            >
              <Text style={[
                styles.tabText,
                loginType === "teacher" && styles.activeTabText
              ]}>
                👨‍🏫 शिक्षक
              </Text>
            </TouchableOpacity>
          </View>

          {/* Headmaster Login Form */}
          {loginType === "headmaster" && (
            <>
              <Text style={styles.title}>🎓 मुख्याध्यापक लॉगिन</Text>
              <Text style={styles.subtitle}>शाळा प्रशासनासाठी लॉगिन करा</Text>

              <TextInput
                style={styles.input}
                placeholder="UDISE क्रमांक"
                value={udiseNo}
                onChangeText={setUdiseNo}
                keyboardType="numeric"
                maxLength={11}
              />

              <TextInput
                style={styles.input}
                placeholder="पासवर्ड (मोबाईल नंबर)"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                keyboardType="numeric"
                maxLength={10}
              />

              <TouchableOpacity style={styles.button} onPress={handleHeadmasterLogin}>
                <Text style={styles.buttonText}>मुख्याध्यापक लॉगिन करा</Text>
              </TouchableOpacity>
            </>
          )}

          {/* Teacher Login Form */}
          {loginType === "teacher" && (
            <>
              <Text style={styles.title}>👨‍🏫 शिक्षक लॉगिन</Text>
              <Text style={styles.subtitle}>शिक्षकांसाठी लॉगिन करा</Text>

              <TextInput
                style={styles.input}
                placeholder="Teacher ID"
                value={teacherId}
                onChangeText={setTeacherId}
                autoCapitalize="characters"
              />

              <TextInput
                style={styles.input}
                placeholder="मोबाईल नंबर"
                value={teacherMobile}
                onChangeText={setTeacherMobile}
                keyboardType="numeric"
                maxLength={10}
              />

              <TouchableOpacity style={[styles.button, {backgroundColor: '#7c3aed'}]} onPress={handleTeacherLogin}>
                <Text style={styles.buttonText}>शिक्षक लॉगिन करा</Text>
              </TouchableOpacity>
            </>
          )}

          {/* Back to Home Button */}
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push("/")}
          >
            <Text style={styles.secondaryButtonText}>🏠 मुख्य पृष्ठावर परत या</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    justifyContent: "center",
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  form: {
    backgroundColor: "#ffffffee",
    borderRadius: 16,
    padding: 24,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#fff',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#1f2937',
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1e40af",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#6b7280",
    textAlign: "center",
    marginBottom: 24,
    fontStyle: "italic",
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    padding: 14,
    marginBottom: 16,
    fontSize: 16,
    backgroundColor: "#fff",
  },
  button: {
    backgroundColor: "#dc2626",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 16,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  secondaryButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2563eb",
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#2563eb",
    fontSize: 16,
    fontWeight: "600",
  },
});